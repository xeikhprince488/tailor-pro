import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger.js';

export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});

/**
 * Initializes SQLite PRAGMAs for maximum single-PC desktop reliability:
 * 1. WAL (Write-Ahead Logging) mode for concurrent reads & crash safety
 * 2. Foreign Key enforcement on all queries
 * 3. Busy timeout (5000ms) to handle transient write locks gracefully
 * 4. Normal synchronous mode optimal for WAL
 */
export async function connectPrisma() {
  try {
    await prisma.$connect();

    // Configure SQLite PRAGMAs using $queryRawUnsafe (since PRAGMAs return values in SQLite)
    await prisma.$queryRawUnsafe('PRAGMA journal_mode = WAL;');
    await prisma.$queryRawUnsafe('PRAGMA foreign_keys = ON;');
    await prisma.$queryRawUnsafe('PRAGMA busy_timeout = 5000;');
    await prisma.$queryRawUnsafe('PRAGMA synchronous = NORMAL;');

    // Verify WAL mode
    const journalModeResult = await prisma.$queryRawUnsafe<{ journal_mode: string }[]>('PRAGMA journal_mode;');
    const mode = journalModeResult[0]?.journal_mode || 'unknown';

    logger.database(`✅ Local SQLite Database connected in [${mode.toUpperCase()}] mode with Foreign Keys enabled`);
  } catch (error) {
    logger.error('❌ Failed to initialize SQLite database connection:', error);
    throw error;
  }
}
