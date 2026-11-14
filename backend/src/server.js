import app from './app.js';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';
import { checkDatabaseHealth } from './config/db.js';

const startServer = async () => {
  logger.info('=====================================================');
  logger.info(`Starting MNA-IDM Backend Server (Phase 1)...`);
  logger.info(`Institution: ${env.INSTITUTION_NAME_EN}`);
  logger.info(`Node Environment: ${env.NODE_ENV} | Node Version: ${process.version}`);
  logger.info('=====================================================');

  const dbConnected = await checkDatabaseHealth();
  if (dbConnected) {
    logger.info(`Connected to MariaDB database '${env.DB_NAME}' successfully.`);
  } else {
    logger.warn(`MariaDB connection not active at ${env.DB_HOST}:${env.DB_PORT}. Active Standby In-Memory Data Store is enabled for rapid local testing.`);
    logger.info(`Production Tip: To run MariaDB migrations on hosting server, execute: npm run db:setup`);
  }

  const server = app.listen(env.PORT, env.HOST, () => {
    logger.info(`MNA-IDM Server running at http://${env.HOST}:${env.PORT}`);
    logger.info(`API Base URL: http://localhost:${env.PORT}/api`);
  });

  const gracefulShutdown = (signal) => {
    logger.info(`Received ${signal}. Shutting down gracefully...`);
    server.close(() => {
      logger.info('HTTP server closed.');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
};

startServer().catch((err) => {
  logger.error('Failed to start server:', err);
  process.exit(1);
});
