import mysql from 'mysql2/promise';
import { env } from './env.js';
import { logger } from '../utils/logger.js';
import { memoryStore } from '../database/memoryStore.js';

let pool = null;
let isDbConnected = false;

try {
  pool = mysql.createPool({
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    waitForConnections: true,
    connectionLimit: env.DB_CONNECTION_LIMIT,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    charset: 'utf8mb4_unicode_ci',
    dateStrings: true
  });
} catch (err) {
  logger.warn('Could not initialize MariaDB pool at startup. Using memory fallback mode.', err.message);
}

export const checkDatabaseHealth = async () => {
  if (!pool) return false;
  try {
    const connection = await pool.getConnection();
    await connection.ping();
    connection.release();
    isDbConnected = true;
    return true;
  } catch (err) {
    isDbConnected = false;
    return false;
  }
};

export const getDbStatus = () => ({
  connected: isDbConnected,
  type: isDbConnected ? 'MariaDB (11.4+ InnoDB)' : 'Active High-Speed In-Memory Store (Dev/Standby)',
  host: env.DB_HOST,
  database: env.DB_NAME
});

export const query = async (sql, params = []) => {
  if (isDbConnected && pool) {
    try {
      const [results] = await pool.execute(sql, params);
      return results;
    } catch (error) {
      logger.error(`MariaDB Query Error: ${error.message} - SQL: ${sql}`);
      throw error;
    }
  }
  return null;
};

export { pool, isDbConnected, memoryStore };
