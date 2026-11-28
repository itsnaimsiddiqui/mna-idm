import http from 'http';
import app from './app.js';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';
import { checkDatabaseHealth } from './config/db.js';

let activeServer = null;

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

  const startListening = (port) => {
    const srv = http.createServer(app);

    const isSocket = typeof port === 'string' && isNaN(Number(port));

    srv.once('error', (err) => {
      if (err.code === 'EADDRINUSE' && !isSocket) {
        logger.warn(`Port ${port} is already in use. Retrying on port ${Number(port) + 1}...`);
        startListening(Number(port) + 1);
      } else {
        logger.error('Fatal Server Listen Error:', err);
        process.exit(1);
      }
    });

    if (isSocket) {
      srv.listen(port, () => {
        activeServer = srv;
        logger.info(`MNA-IDM Server successfully running on socket: ${port}`);
      });
    } else {
      srv.listen(Number(port), env.HOST, () => {
        activeServer = srv;
        logger.info(`MNA-IDM Server successfully running at http://${env.HOST}:${port}`);
        logger.info(`API Base URL: http://localhost:${port}/api`);
      });
    }
  };

  startListening(env.PORT);

  const gracefulShutdown = (signal) => {
    logger.info(`Received ${signal}. Shutting down gracefully...`);
    if (activeServer) {
      activeServer.close(() => {
        logger.info('HTTP server closed.');
        process.exit(0);
      });
    } else {
      process.exit(0);
    }
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
};

startServer().catch((err) => {
  logger.error('Failed to start server:', err);
  process.exit(1);
});
