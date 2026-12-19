import app from './app.js';
import config from './config/env.js';
import { testConnection, closePool } from './config/db.js';
import { logger } from './utils/logger.js';

async function start() {
  try {
    await testConnection();
    logger.info(`Connected to MySQL database "${config.db.database}"`);
  } catch (error) {
    logger.error('Unable to connect to the database. Check your .env configuration.', error.message);
    process.exit(1);
  }

  const server = app.listen(config.port, () => {
    logger.info(`Nyakabaya Attendance API listening on http://localhost:${config.port}`);
    logger.info(`Environment: ${config.env}`);
  });

  const shutdown = async (signal) => {
    logger.info(`${signal} received. Shutting down gracefully...`);
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection', reason);
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception', error);
  process.exit(1);
});

start();
