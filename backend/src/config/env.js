import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: process.env.PORT ? (isNaN(Number(process.env.PORT)) ? process.env.PORT : parseInt(process.env.PORT, 10)) : 5001,
  HOST: process.env.HOST || '0.0.0.0',
  
  // MariaDB Database configuration
  DB_HOST: process.env.DB_HOST || '127.0.0.1',
  DB_PORT: parseInt(process.env.DB_PORT, 10) || 3306,
  DB_USER: process.env.DB_USER || 'root',
  DB_PASSWORD: process.env.DB_PASSWORD || '',
  DB_NAME: process.env.DB_NAME || 'mna_idm_db',
  DB_CONNECTION_LIMIT: parseInt(process.env.DB_CONNECTION_LIMIT, 10) || 20,
  
  // JWT Security
  JWT_SECRET: process.env.JWT_SECRET || 'mna_idm_super_secret_jwt_key_2026_production_grade_random_hash',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  
  // CORS
  CORS_ORIGIN: (process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:5001').split(','),
  
  // Uploads
  MAX_FILE_SIZE_MB: parseInt(process.env.MAX_FILE_SIZE_MB, 10) || 10,
  UPLOAD_DIR: process.env.UPLOAD_DIR || 'uploads',
  
  // Madrasah Details
  INSTITUTION_NAME_EN: process.env.INSTITUTION_NAME_EN || 'Mowlavi Nazir Ahmed Ideal Dakhil Madrasha',
  INSTITUTION_NAME_BN: process.env.INSTITUTION_NAME_BN || 'মৌলভী নাজির আহমেদ আইডিয়াল দাখিল মাদ্রাসা',
  INSTITUTION_CODE: process.env.INSTITUTION_CODE || 'MNA-IDM',
};
