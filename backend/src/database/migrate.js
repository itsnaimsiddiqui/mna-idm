import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMigration() {
  logger.info(`Starting MariaDB Migration for ${env.DB_NAME}...`);
  
  let connection;
  try {
    // Connect without database first to ensure database exists
    connection = await mysql.createConnection({
      host: env.DB_HOST,
      port: env.DB_PORT,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      multipleStatements: true
    });

    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${env.DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
    await connection.query(`USE \`${env.DB_NAME}\`;`);

    const schemaPath = path.resolve(__dirname, 'migrations/001_initial_schema.sql');
    const sql = fs.readFileSync(schemaPath, 'utf8');

    logger.info('Executing 001_initial_schema.sql...');
    await connection.query(sql);

    logger.info('MariaDB Migration completed successfully!');
  } catch (err) {
    logger.error('Migration failed:', err.message);
    process.exit(1);
  } finally {
    if (connection) await connection.end();
  }
}

runMigration();
