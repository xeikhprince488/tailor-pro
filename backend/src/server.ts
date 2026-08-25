import { app } from './app.js';
import { config } from './config/index.js';
import { databaseService } from './services/database.service.js';
import { prisma } from './config/prisma.js';
import { logger } from './utils/logger.js';

// Uncaught Exception & Rejection Handlers
process.on('uncaughtException', (error: Error) => {
  logger.error('CRASH: Uncaught Exception:', error);
  // Do not crash server process silently, exit with error code
  process.exit(1);
});

process.on('unhandledRejection', (reason: any) => {
  logger.error('CRASH: Unhandled Promise Rejection:', reason);
});

async function startServer() {
  // 1. Execute complete environment, SQLite PRAGMA & integrity check
  await databaseService.performStartupCheck();

  // 2. Start Express HTTP Server — bind to 127.0.0.1 only (blocks LAN access, local desktop only)
  const server = app.listen(config.port, '127.0.0.1', () => {
    logger.info(`🚀 Tailor Shop API Server running in [${config.nodeEnv}] mode on http://localhost:${config.port}`);
    logger.info(`📡 Health Check Endpoint: http://localhost:${config.port}/api/health`);
  });


  // Graceful shutdown
  const shutdown = async (signal: string) => {
    logger.info(`Received ${signal}. Starting graceful shutdown sequence...`);
    server.close(async () => {
      try {
        await prisma.$disconnect();
        logger.info('✅ Database connections disconnected cleanly. Shutdown complete.');
        process.exit(0);
      } catch (err) {
        logger.error('Error during database disconnect:', err);
        process.exit(1);
      }
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  logger.error('Fatal server startup failure:', err);
  process.exit(1);
});
