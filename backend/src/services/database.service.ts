import fs from 'fs';
import path from 'path';
import { prisma, connectPrisma } from '../config/prisma.js';
import { logger } from '../utils/logger.js';
import { AppError, ErrorCode } from '../utils/errors.js';

export class DatabaseService {
  /**
   * Performs an SQLite PRAGMA integrity_check on the local database file.
   */
  async checkIntegrity(): Promise<{ isHealthy: boolean; result: string }> {
    try {
      const rows = await prisma.$queryRawUnsafe<{ integrity_check: string }[]>('PRAGMA integrity_check;');
      const result = rows[0]?.integrity_check || 'unknown';
      const isHealthy = result.toLowerCase() === 'ok';

      if (!isHealthy) {
        logger.error(`Database integrity check failed: ${result}`);
      } else {
        logger.database('Database integrity check passed [ok]');
      }

      return { isHealthy, result };
    } catch (error: any) {
      logger.error('Failed to run PRAGMA integrity_check:', error);
      return { isHealthy: false, result: error.message };
    }
  }

  /**
   * Performs complete startup validation:
   * 1. Ensures required application data directories exist
   * 2. Establishes SQLite connection & PRAGMAs
   * 3. Runs PRAGMA integrity check
   * 4. Verifies database tables
   */
  async performStartupCheck(): Promise<void> {
    logger.info('Starting backend database & environment initialization...');

    // 1. Ensure required local storage directories exist
    const baseDir = process.cwd();
    const requiredDirs = [
      path.join(baseDir, 'logs'),
      path.join(baseDir, 'assets', 'logo'),
      path.join(baseDir, 'assets', 'measurements'),
      path.join(baseDir, 'assets', 'orders'),
      path.join(baseDir, 'backups'),
    ];

    for (const dir of requiredDirs) {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        logger.info(`Created required directory: ${dir}`);
      }
    }

    // 2. Connect Prisma & set PRAGMAs
    await connectPrisma();

    // 3. Run Integrity Check
    const integrity = await this.checkIntegrity();
    if (!integrity.isHealthy) {
      throw new AppError(
        `Database integrity check failed (${integrity.result}). Startup aborted to protect data.`,
        ErrorCode.DATABASE_INTEGRITY_ERROR,
        500
      );
    }

    // 4. Verify Tables
    try {
      const customerCount = await prisma.customer.count();
      const orderCount = await prisma.order.count();
      const workerCount = await prisma.worker.count();
      logger.database(`Database tables verified. Found ${customerCount} customers, ${orderCount} orders, ${workerCount} workers.`);
    } catch (error) {
      throw new AppError('Database table verification failed.', ErrorCode.DATABASE_ERROR, 500, error);
    }

    logger.info('✅ Database & environment startup check completed successfully.');
  }
}

export const databaseService = new DatabaseService();
