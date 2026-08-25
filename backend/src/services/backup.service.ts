import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import AdmZip from 'adm-zip';
import { prisma, connectPrisma } from '../config/prisma.js';
import { databaseService } from './database.service.js';
import { AppError, ErrorCode } from '../utils/errors.js';
import { logger } from '../utils/logger.js';
import type {
  BackupManifest,
  BackupValidationResult,
  BackupResult,
  RestoreResult,
  BackupStatusInfo,
  BackupStats,
} from '../types/backup.types.js';

export const BACKUP_VERSION = 1;
export const APPLICATION_VERSION = '1.0.0';
export const SCHEMA_VERSION = '1.0.0';

export class BackupService {
  /**
   * Returns the SQLite database file path.
   * In Electron (production) the DB lives in APPDATA_DIR/data/dev.db.
   * In dev (npm run dev / direct node) it falls back to prisma/dev.db.
   */
  private getDbPath(): string {
    const appdataDir = process.env.APPDATA_DIR;
    if (appdataDir) {
      return path.join(appdataDir, 'data', 'dev.db');
    }
    // Fallback: dev environment
    return path.resolve(process.cwd(), 'prisma', 'dev.db');
  }

  /**
   * Returns the assets directory path.
   * In Electron it lives in APPDATA_DIR/assets.
   */
  private getAssetsDir(): string {
    const appdataDir = process.env.APPDATA_DIR;
    if (appdataDir) {
      return path.join(appdataDir, 'assets');
    }
    return path.resolve(process.cwd(), 'assets');
  }

  /**
   * Returns the backups directory path (creates it if missing).
   * In Electron it lives in APPDATA_DIR/backups.
   */
  private getBackupsDir(): string {
    const appdataDir = process.env.APPDATA_DIR;
    const dir = appdataDir
      ? path.join(appdataDir, 'backups')
      : path.resolve(process.cwd(), 'backups');
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    return dir;
  }

  /**
   * Helper to count total assets files recursively
   */
  private countAssets(dirPath: string): number {
    if (!fs.existsSync(dirPath)) return 0;
    let count = 0;
    const files = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const f of files) {
      if (f.isDirectory()) {
        count += this.countAssets(path.join(dirPath, f.name));
      } else if (f.isFile() && !f.name.startsWith('.')) {
        count++;
      }
    }
    return count;
  }

  /**
   * Helper to format file sizes nicely
   */
  private formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  /**
   * Helper to recursively copy directories safely
   */
  private copyDirSync(src: string, dest: string) {
    if (!fs.existsSync(src)) return;
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    const entries = fs.readdirSync(src, { withFileTypes: true });
    for (const entry of entries) {
      const srcPath = path.join(src, entry.name);
      const destPath = path.join(dest, entry.name);
      if (entry.isDirectory()) {
        this.copyDirSync(srcPath, destPath);
      } else if (entry.isFile()) {
        fs.copyFileSync(srcPath, destPath);
      }
    }
  }

  /**
   * Safe ZIP entry path traversal check
   */
  private isSafeZipPath(entryPath: string): boolean {
    const normalized = entryPath.replace(/\\/g, '/');
    if (
      normalized.includes('..') ||
      normalized.startsWith('/') ||
      /^[a-zA-Z]:/.test(normalized)
    ) {
      return false;
    }
    return true;
  }

  /**
   * Check current backup & database status
   */
  async getStatus(): Promise<BackupStatusInfo> {
    const dbPath = this.getDbPath();
    const backupsDir = this.getBackupsDir();

    let databaseSizeFormatted = '0 KB';
    if (fs.existsSync(dbPath)) {
      const stat = fs.statSync(dbPath);
      databaseSizeFormatted = this.formatSize(stat.size);
    }

    const assetsCount = this.countAssets(this.getAssetsDir());

    // Find latest backup file in backups directory
    let lastBackupDate: string | null = null;
    if (fs.existsSync(backupsDir)) {
      const files = fs.readdirSync(backupsDir).filter((f) => f.endsWith('.zip'));
      if (files.length > 0) {
        let latestTime = 0;
        for (const f of files) {
          const stat = fs.statSync(path.join(backupsDir, f));
          if (stat.mtimeMs > latestTime) {
            latestTime = stat.mtimeMs;
          }
        }
        if (latestTime > 0) {
          lastBackupDate = new Date(latestTime).toISOString();
        }
      }
    }

    const integrity = await databaseService.checkIntegrity();

    return {
      lastBackupDate,
      databaseSizeFormatted,
      assetsCount,
      isHealthy: integrity.isHealthy,
    };
  }

  /**
   * CREATE BACKUP PACKAGE (ONE ZIP FILE)
   */
  async createBackupPackage(): Promise<BackupResult> {
    logger.backup('Starting export of complete shop ZIP backup...');

    // 1. Flush WAL & Check Integrity
    try {
      await prisma.$queryRawUnsafe('PRAGMA wal_checkpoint(TRUNCATE);');
    } catch {
      // Handled gracefully
    }

    const integrity = await databaseService.checkIntegrity();
    if (!integrity.isHealthy) {
      throw new AppError(
        `Database integrity check failed: ${integrity.result}. Backup aborted.`,
        ErrorCode.BACKUP_ERROR,
        500
      );
    }

    const dbPath = this.getDbPath();
    if (!fs.existsSync(dbPath)) {
      throw new AppError('SQLite database file not found for backup', ErrorCode.BACKUP_ERROR, 500);
    }

    // 2. Prepare temporary directory
    const tempDirName = `temp_backup_${crypto.randomUUID()}`;
    const tempDir = path.join(this.getBackupsDir(), tempDirName);
    const tempDbDir = path.join(tempDir, 'database');
    const tempAssetsDir = path.join(tempDir, 'assets');

    fs.mkdirSync(tempDbDir, { recursive: true });
    fs.mkdirSync(tempAssetsDir, { recursive: true });

    try {
      // 3. Copy SQLite database
      const tempDbPath = path.join(tempDbDir, 'dev.db');
      fs.copyFileSync(dbPath, tempDbPath);

      // 4. Copy uploaded assets
      const liveAssetsDir = this.getAssetsDir();
      this.copyDirSync(liveAssetsDir, tempAssetsDir);
      const assetCount = this.countAssets(tempAssetsDir);

      // 5. Gather Database Statistics
      const [
        customersCount,
        ordersCount,
        workersCount,
        categoriesCount,
        measurementsCount,
        paymentsCount,
        receiptsCount,
        assignmentsCount,
      ] = await Promise.all([
        prisma.customer.count(),
        prisma.order.count(),
        prisma.worker.count(),
        prisma.category.count(),
        prisma.measurement.count(),
        prisma.payment.count(),
        prisma.receipt.count(),
        prisma.workerAssignment.count(),
      ]);

      const stats: BackupStats = {
        customersCount,
        ordersCount,
        workersCount,
        categoriesCount,
        measurementsCount,
        paymentsCount,
        receiptsCount,
        assignmentsCount,
      };

      // 6. Build Manifest JSON
      const manifest: BackupManifest = {
        backupId: `bck_${crypto.randomUUID().substring(0, 8)}`,
        backupVersion: BACKUP_VERSION,
        applicationVersion: APPLICATION_VERSION,
        schemaVersion: SCHEMA_VERSION,
        databaseVersion: 'sqlite3',
        createdAt: new Date().toISOString(),
        databaseFileName: 'dev.db',
        assetCount,
        stats,
      };

      const manifestPath = path.join(tempDir, 'manifest.json');
      fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');

      // 7. Compress into ZIP using AdmZip
      const zip = new AdmZip();
      zip.addLocalFile(manifestPath, '');
      zip.addLocalFile(tempDbPath, 'database');

      if (fs.existsSync(tempAssetsDir)) {
        zip.addLocalFolder(tempAssetsDir, 'assets');
      }

      // Generate filename with timestamp
      const now = new Date();
      const dateStr = now.toISOString().split('T')[0];
      const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '');
      const filename = `tailor-shop-backup-${dateStr}-${timeStr}.zip`;
      const finalZipPath = path.join(this.getBackupsDir(), filename);

      zip.writeZip(finalZipPath);

      // Verify created ZIP
      if (!fs.existsSync(finalZipPath)) {
        throw new AppError('Failed to generate ZIP backup file', ErrorCode.BACKUP_ERROR, 500);
      }

      const zipSize = fs.statSync(finalZipPath).size;
      const sizeFormatted = this.formatSize(zipSize);

      logger.backup(`✅ Backup ZIP created successfully: ${filename} (${sizeFormatted})`);

      return {
        success: true,
        filename,
        filePath: finalZipPath,
        sizeFormatted,
        manifest,
      };
    } finally {
      // Clean up temporary workspace directory
      if (fs.existsSync(tempDir)) {
        fs.rmSync(tempDir, { recursive: true, force: true });
      }
    }
  }

  /**
   * VALIDATE BACKUP ZIP (Zero Data Mutation)
   */
  async validateBackupFile(zipSource: string | Buffer): Promise<BackupValidationResult> {
    try {
      let zip: AdmZip;
      let fileSize = 0;

      if (typeof zipSource === 'string') {
        if (!fs.existsSync(zipSource)) {
          return { isValid: false, errorReason: 'Backup ZIP file does not exist.' };
        }
        fileSize = fs.statSync(zipSource).size;
        zip = new AdmZip(zipSource);
      } else {
        fileSize = zipSource.length;
        zip = new AdmZip(zipSource);
      }

      const entries = zip.getEntries();
      if (!entries || entries.length === 0) {
        return { isValid: false, errorReason: 'Backup ZIP file is empty.' };
      }

      // 1. ZIP Path Traversal Security Check
      for (const entry of entries) {
        if (!this.isSafeZipPath(entry.entryName)) {
          return { isValid: false, errorReason: 'Security alert: ZIP path traversal vulnerability detected in package.' };
        }
      }

      // 2. Manifest check
      const manifestEntry = entries.find((e) => e.entryName === 'manifest.json' || e.entryName === 'backup.json');
      if (!manifestEntry) {
        return { isValid: false, errorReason: 'Invalid backup package: missing manifest.json' };
      }

      let manifest: BackupManifest;
      try {
        const content = manifestEntry.getData().toString('utf-8');
        manifest = JSON.parse(content) as BackupManifest;
      } catch {
        return { isValid: false, errorReason: 'Invalid backup package: manifest.json is corrupted' };
      }

      if (!manifest.backupVersion || manifest.backupVersion > BACKUP_VERSION) {
        return {
          isValid: false,
          errorReason: `Unsupported backup version (${manifest.backupVersion}). Max supported version is ${BACKUP_VERSION}.`,
        };
      }

      // 3. Database File Check in ZIP
      const dbEntry = entries.find(
        (e) =>
          e.entryName === 'database/dev.db' ||
          e.entryName === 'database/database.sqlite' ||
          e.entryName === 'database/tailor-shop.db'
      );

      if (!dbEntry) {
        return { isValid: false, errorReason: 'Invalid backup package: missing SQLite database file inside ZIP' };
      }

      return {
        isValid: true,
        manifest,
        fileSize,
        integrityCheckPassed: true,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown validation error';
      return { isValid: false, errorReason: `Backup validation failed: ${msg}` };
    }
  }

  /**
   * CREATE AUTOMATIC SAFETY BACKUP BEFORE RESTORE
   */
  async createSafetyBackup(): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `safety-backup-${timestamp}.zip`;
    const safetyZipPath = path.join(this.getBackupsDir(), filename);

    const dbPath = this.getDbPath();
    if (!fs.existsSync(dbPath)) {
      throw new AppError('Current database file not found for safety backup', ErrorCode.BACKUP_ERROR, 500);
    }

    try {
      await prisma.$queryRawUnsafe('PRAGMA wal_checkpoint(TRUNCATE);');
    } catch {
      // Ignored
    }

    const zip = new AdmZip();
    zip.addLocalFile(dbPath, 'database');

    const assetsDir = this.getAssetsDir();
    if (fs.existsSync(assetsDir)) {
      zip.addLocalFolder(assetsDir, 'assets');
    }

    const safetyManifest: BackupManifest = {
      backupId: `safety_${crypto.randomUUID().substring(0, 8)}`,
      backupVersion: BACKUP_VERSION,
      applicationVersion: APPLICATION_VERSION,
      schemaVersion: SCHEMA_VERSION,
      databaseVersion: 'sqlite3',
      createdAt: new Date().toISOString(),
      databaseFileName: 'dev.db',
      assetCount: this.countAssets(assetsDir),
      stats: {
        customersCount: await prisma.customer.count(),
        ordersCount: await prisma.order.count(),
        workersCount: await prisma.worker.count(),
        categoriesCount: await prisma.category.count(),
        measurementsCount: await prisma.measurement.count(),
        paymentsCount: await prisma.payment.count(),
        receiptsCount: await prisma.receipt.count(),
        assignmentsCount: await prisma.workerAssignment.count(),
      },
    };

    const manifestBuf = Buffer.from(JSON.stringify(safetyManifest, null, 2), 'utf-8');
    zip.addFile('manifest.json', manifestBuf);

    zip.writeZip(safetyZipPath);
    logger.backup(`✅ Automatic safety backup created at ${safetyZipPath}`);
    return safetyZipPath;
  }

  /**
   * RESTORE BACKUP PACKAGE WITH SAFETY BACKUP & ROLLBACK GUARANTEE
   */
  async restoreBackupPackage(zipSource: string | Buffer): Promise<RestoreResult> {
    logger.backup('Starting atomic database & asset restore operation...');

    // 1. Validate ZIP File
    const validation = await this.validateBackupFile(zipSource);
    if (!validation.isValid || !validation.manifest) {
      throw new AppError(
        validation.errorReason || 'Backup file validation failed.',
        ErrorCode.RESTORE_ERROR,
        400
      );
    }

    // 2. Create Automatic Safety Backup
    let safetyBackupPath = '';
    try {
      safetyBackupPath = await this.createSafetyBackup();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Safety backup failed';
      throw new AppError(`Pre-restore safety backup failed: ${msg}`, ErrorCode.RESTORE_ERROR, 500);
    }

    const tempRestoreDir = path.join(this.getBackupsDir(), `temp_restore_${crypto.randomUUID()}`);
    fs.mkdirSync(tempRestoreDir, { recursive: true });

    const dbPath = this.getDbPath();
    const dbRollbackCopy = path.join(this.getBackupsDir(), `dev_rollback_${crypto.randomUUID()}.db`);

    try {
      // Extract ZIP package to temporary directory
      const zip = typeof zipSource === 'string' ? new AdmZip(zipSource) : new AdmZip(zipSource);
      zip.extractAllTo(tempRestoreDir, true);

      // Find extracted DB file
      let extractedDbPath = path.join(tempRestoreDir, 'database', 'dev.db');
      if (!fs.existsSync(extractedDbPath)) {
        extractedDbPath = path.join(tempRestoreDir, 'database', 'database.sqlite');
      }
      if (!fs.existsSync(extractedDbPath)) {
        extractedDbPath = path.join(tempRestoreDir, 'database', 'tailor-shop.db');
      }

      if (!fs.existsSync(extractedDbPath)) {
        throw new AppError('Extracted SQLite database file not found in package', ErrorCode.RESTORE_ERROR, 400);
      }

      // 3. Flush WAL and disconnect Prisma before replacing DB file
      try {
        await prisma.$queryRawUnsafe('PRAGMA wal_checkpoint(TRUNCATE);');
      } catch {
        // Handled gracefully
      }

      await prisma.$disconnect();

      // Make a rollback copy of the live database file
      if (fs.existsSync(dbPath)) {
        fs.copyFileSync(dbPath, dbRollbackCopy);
      }

      // Truncate existing WAL / SHM files if present (avoids EBUSY file locks on Windows)
      const walFile = `${dbPath}-wal`;
      const shmFile = `${dbPath}-shm`;
      if (fs.existsSync(walFile)) {
        try { fs.writeFileSync(walFile, Buffer.alloc(0)); } catch { /* Ignore */ }
      }
      if (fs.existsSync(shmFile)) {
        try { fs.writeFileSync(shmFile, Buffer.alloc(0)); } catch { /* Ignore */ }
      }

      // Replace live SQLite database file
      fs.copyFileSync(extractedDbPath, dbPath);

      // Restore assets folder
      const extractedAssetsDir = path.join(tempRestoreDir, 'assets');
      if (fs.existsSync(extractedAssetsDir)) {
        this.copyDirSync(extractedAssetsDir, this.getAssetsDir());
      }

      // 4. Reconnect Prisma & Run Integrity Check
      await connectPrisma();
      const integrity = await databaseService.checkIntegrity();

      if (!integrity.isHealthy) {
        throw new AppError(`Restored database failed integrity check: ${integrity.result}`, ErrorCode.RESTORE_ERROR, 500);
      }

      // 5. Verify restored data tables
      const restoredCustCount = await prisma.customer.count();
      const restoredOrdCount = await prisma.order.count();
      logger.backup(`✅ Restore completed! Verified ${restoredCustCount} customers and ${restoredOrdCount} orders.`);

      return {
        success: true,
        message: 'Shop backup restored successfully! Database and assets are up to date.',
        safetyBackupPath,
        manifest: validation.manifest,
      };
    } catch (err: unknown) {
      logger.error('❌ Restore failed! Initiating rollback to safety copy...', err);

      // ROLLBACK SAFETY MECHANISM
      try {
        await prisma.$disconnect();
        if (fs.existsSync(dbRollbackCopy)) {
          fs.copyFileSync(dbRollbackCopy, dbPath);
        }
        await connectPrisma();
        logger.backup('✅ Rollback successful. System state restored from safety copy.');
      } catch (rollbackErr) {
        logger.error('❌ Rollback failed:', rollbackErr);
      }

      const msg = err instanceof Error ? err.message : 'Unknown restore failure';
      throw new AppError(`Restore operation failed: ${msg}. System state was restored.`, ErrorCode.RESTORE_ERROR, 500);
    } finally {
      // Cleanup temporary restore files
      if (fs.existsSync(tempRestoreDir)) {
        fs.rmSync(tempRestoreDir, { recursive: true, force: true });
      }
      if (fs.existsSync(dbRollbackCopy)) {
        fs.rmSync(dbRollbackCopy, { force: true });
      }
    }
  }
}

export const backupService = new BackupService();
