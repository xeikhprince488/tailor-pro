import fs from 'fs';
import path from 'path';

export type LogLevel = 'INFO' | 'WARN' | 'ERROR' | 'DATABASE' | 'BACKUP' | 'RESTORE';

const logsDir = path.resolve(process.cwd(), 'logs');

// Ensure logs directory exists
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

const appLogPath = path.join(logsDir, 'app.log');
const errorLogPath = path.join(logsDir, 'error.log');
const databaseLogPath = path.join(logsDir, 'database.log');

function formatLogMessage(level: LogLevel, message: string, meta?: unknown): string {
  const timestamp = new Date().toISOString();
  const metaStr = meta ? ` | ${JSON.stringify(meta)}` : '';
  return `[${timestamp}] [${level}] ${message}${metaStr}\n`;
}

function writeToFile(filePath: string, content: string) {
  try {
    fs.appendFileSync(filePath, content, { encoding: 'utf8' });
  } catch (err) {
    console.error('Failed to write log file:', err);
  }
}

export const logger = {
  info: (message: string, meta?: unknown) => {
    const formatted = formatLogMessage('INFO', message, meta);
    console.log(`ℹ️  [INFO] ${message}`, meta || '');
    writeToFile(appLogPath, formatted);
  },

  warn: (message: string, meta?: unknown) => {
    const formatted = formatLogMessage('WARN', message, meta);
    console.warn(`⚠️  [WARN] ${message}`, meta || '');
    writeToFile(appLogPath, formatted);
  },

  error: (message: string, error?: unknown) => {
    const meta = error instanceof Error ? { name: error.name, message: error.message, stack: error.stack } : error;
    const formatted = formatLogMessage('ERROR', message, meta);
    console.error(`❌ [ERROR] ${message}`, error || '');
    writeToFile(errorLogPath, formatted);
    writeToFile(appLogPath, formatted);
  },

  database: (message: string, meta?: unknown) => {
    const formatted = formatLogMessage('DATABASE', message, meta);
    console.log(`🗄️  [DATABASE] ${message}`, meta || '');
    writeToFile(databaseLogPath, formatted);
  },

  backup: (message: string, meta?: unknown) => {
    const formatted = formatLogMessage('BACKUP', message, meta);
    console.log(`💾 [BACKUP] ${message}`, meta || '');
    writeToFile(appLogPath, formatted);
  },

  restore: (message: string, meta?: unknown) => {
    const formatted = formatLogMessage('RESTORE', message, meta);
    console.log(`🔄 [RESTORE] ${message}`, meta || '');
    writeToFile(appLogPath, formatted);
  },
};
