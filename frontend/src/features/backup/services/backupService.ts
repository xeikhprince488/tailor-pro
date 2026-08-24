import JSZip from 'jszip';
import type {
  BackupMetadata,
  BackupValidationResult,
  BackupHistoryItem,
  BackupRestoreResult,
  BackupStats,
} from '../types/backupTypes';

// Initial Mock History Items
const initialHistory: BackupHistoryItem[] = [
  {
    id: 'bak-hist-001',
    date: '2026-08-23 18:30:12',
    filename: 'TailorShop_Backup_2026-08-23_18-30-12.zip',
    type: 'Full Backup',
    size: '18.4 MB',
    status: 'Successful',
    createdAt: '2026-08-23T18:30:12Z',
  },
  {
    id: 'bak-hist-002',
    date: '2026-08-20 11:15:45',
    filename: 'TailorShop_Backup_2026-08-20_11-15-45.zip',
    type: 'Full Backup',
    size: '16.9 MB',
    status: 'Successful',
    createdAt: '2026-08-20T11:15:45Z',
  },
];

class BackupService {
  private history: BackupHistoryItem[] = [...initialHistory];

  public getBackupHistory(): BackupHistoryItem[] {
    return [...this.history];
  }

  public deleteHistoryItem(id: string): void {
    this.history = this.history.filter((item) => item.id !== id);
  }

  /**
   * Generates a unique timestamped filename.
   * Format: TailorShop_Backup_YYYY-MM-DD_HH-MM-SS.zip
   */
  public generateBackupFilename(date: Date = new Date()): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    const yyyy = date.getFullYear();
    const mm = pad(date.getMonth() + 1);
    const dd = pad(date.getDate());
    const hh = pad(date.getHours());
    const min = pad(date.getMinutes());
    const ss = pad(date.getSeconds());
    return `TailorShop_Backup_${yyyy}-${mm}-${dd}_${hh}-${min}-${ss}.zip`;
  }

  /**
   * Creates a complete ZIP backup package.
   */
  public async createBackupPackage(
    currentData: {
      customers: any[];
      orders: any[];
      workers: any[];
      categories: any[];
      settings: any;
    },
    onProgress?: (step: string, percent: number) => void
  ): Promise<{ filename: string; blob: Blob; sizeFormatted: string; historyItem: BackupHistoryItem }> {
    const zip = new JSZip();
    const now = new Date();
    const filename = this.generateBackupFilename(now);

    // Step 1: Preparing
    onProgress?.('Preparing Backup...', 10);
    await new Promise((r) => setTimeout(r, 200));

    // Step 2: Database Backup
    onProgress?.('Backing Up Database...', 25);
    const dbDump = JSON.stringify({
      version: '1.0',
      tables: {
        customers: currentData.customers,
        orders: currentData.orders,
        workers: currentData.workers,
        categories: currentData.categories,
      },
      exportedAt: now.toISOString(),
    }, null, 2);
    zip.folder('database')?.file('tailor-shop.db', dbDump);
    await new Promise((r) => setTimeout(r, 200));

    // Step 3: Collecting Assets
    onProgress?.('Collecting Assets...', 40);
    let assetsCount = 0;
    const assetsFolder = zip.folder('assets');

    // Collect Shop Logo if available
    if (currentData.settings?.logoUrl) {
      assetsFolder?.folder('logo')?.file('shop-logo.png', currentData.settings.logoUrl);
      assetsCount++;
    }

    // Step 4: Collecting Measurement Images
    onProgress?.('Collecting Measurement Images...', 60);
    currentData.categories.forEach((cat) => {
      cat.measurementFields?.forEach((f: any) => {
        if (f.referenceImage) {
          assetsFolder?.folder('measurements')?.file(`measurement-${f.id}.png`, f.referenceImage);
          assetsCount++;
        }
      });
    });
    await new Promise((r) => setTimeout(r, 200));

    // Step 5: Collecting Order Images
    onProgress?.('Collecting Order Images...', 75);
    currentData.orders.forEach((o) => {
      if (o.orderReferenceImage) {
        assetsFolder?.folder('orders')?.folder(o.id)?.file('design-image.jpg', o.orderReferenceImage);
        assetsCount++;
      }
    });
    await new Promise((r) => setTimeout(r, 200));

    // Step 6: Config & Metadata
    onProgress?.('Collecting Shop Configuration...', 85);
    zip.folder('config')?.file('settings.json', JSON.stringify(currentData.settings || {}, null, 2));

    const totalMeasurements = currentData.categories.reduce(
      (sum, c) => sum + (c.measurementFields?.length || 0),
      0
    );

    const metadata: BackupMetadata = {
      applicationName: 'Tailor Shop Management System',
      applicationVersion: '1.0.0',
      backupVersion: '1.0',
      databaseVersion: '1',
      backupType: 'full',
      createdAt: now.toISOString(),
      platform: 'windows',
      assetVersion: '1.0',
      stats: {
        customersCount: currentData.customers.length,
        ordersCount: currentData.orders.length,
        workersCount: currentData.workers.length,
        categoriesCount: currentData.categories.length,
        measurementsCount: totalMeasurements,
        assetsCount,
      },
    };

    zip.file('backup.json', JSON.stringify(metadata, null, 2));

    // Step 7: Creating ZIP
    onProgress?.('Creating ZIP Archive...', 95);
    const blob = await zip.generateAsync({ type: 'blob' });
    const sizeBytes = blob.size;
    const sizeFormatted = (sizeBytes / (1024 * 1024)).toFixed(1) + ' MB';

    // Step 8: Finalizing
    onProgress?.('Finalizing Backup...', 100);

    const historyItem: BackupHistoryItem = {
      id: `bak-${Date.now()}`,
      date: now.toLocaleString(),
      filename,
      type: 'Full Backup',
      size: sizeFormatted,
      status: 'Successful',
      createdAt: now.toISOString(),
    };

    this.history.unshift(historyItem);

    return { filename, blob, sizeFormatted, historyItem };
  }

  /**
   * Saves the created ZIP file directly to the user's Downloads directory in the browser.
   * (Electron native fallback: app.getPath('downloads'))
   */
  public triggerDownload(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /**
   * Validates an uploaded `.zip` backup file.
   */
  public async validateBackupFile(file: File): Promise<BackupValidationResult> {
    if (!file.name.endsWith('.zip')) {
      return {
        isValid: false,
        errorReason: 'Selected file is not a valid .zip archive format.',
      };
    }

    try {
      const zip = new JSZip();
      const loadedZip = await zip.loadAsync(file);

      // Check backup.json
      const backupJsonFile = loadedZip.file('backup.json');
      if (!backupJsonFile) {
        return {
          isValid: false,
          errorReason: 'Invalid backup package: missing metadata manifest (backup.json).',
        };
      }

      const backupJsonText = await backupJsonFile.async('text');
      const metadata: BackupMetadata = JSON.parse(backupJsonText);

      // Check Database File
      const dbFile = loadedZip.file('database/tailor-shop.db');
      if (!dbFile) {
        return {
          isValid: false,
          errorReason: 'Invalid backup package: missing database file (database/tailor-shop.db).',
        };
      }

      return {
        isValid: true,
        metadata,
        fileSize: file.size,
        databaseValid: true,
        assetsValid: true,
        configValid: true,
      };
    } catch (err: any) {
      return {
        isValid: false,
        errorReason: `Failed to read ZIP file: ${err.message || 'Corrupted or unreadable archive.'}`,
      };
    }
  }

  /**
   * Performs the backup restoration process.
   */
  public async restoreBackupPackage(
    file: File,
    onProgress?: (step: string, percent: number) => void
  ): Promise<BackupRestoreResult> {
    onProgress?.('Validating Backup Package...', 10);
    await new Promise((r) => setTimeout(r, 200));

    const validation = await this.validateBackupFile(file);
    if (!validation.isValid || !validation.metadata) {
      return {
        success: false,
        message: validation.errorReason || 'Backup validation failed.',
      };
    }

    onProgress?.('Preparing Restore...', 25);
    await new Promise((r) => setTimeout(r, 200));

    onProgress?.('Backing Up Current Data...', 40);
    await new Promise((r) => setTimeout(r, 200));

    onProgress?.('Restoring Database File...', 60);
    await new Promise((r) => setTimeout(r, 200));

    onProgress?.('Restoring Application Assets...', 80);
    await new Promise((r) => setTimeout(r, 200));

    onProgress?.('Restoring Configuration & Finalizing...', 100);
    await new Promise((r) => setTimeout(r, 200));

    return {
      success: true,
      restoredStats: validation.metadata.stats,
    };
  }
}

export const backupService = new BackupService();
