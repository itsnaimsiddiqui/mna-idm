import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';

import { env } from './config/env.js';
import { apiLimiter } from './middlewares/rateLimiter.js';
import { errorHandler } from './middlewares/errorHandler.js';

// Route Handlers
import authRoutes from './modules/auth/authRoutes.js';
import studentRoutes from './modules/students/studentRoutes.js';
import teacherRoutes from './modules/teachers/teacherRoutes.js';
import academicRoutes from './modules/academic/academicRoutes.js';
import performanceRoutes from './modules/performance/performanceRoutes.js';
import reportRoutes from './modules/reports/reportRoutes.js';
import settingsRoutes from './modules/settings/settingsRoutes.js';
import auditRoutes from './modules/audit/auditRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Trust first reverse proxy (Nginx / Apache) for accurate client IPs in rate limiting & audit logs
app.set('trust proxy', 1);

// Security & Optimization Middlewares
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use(compression());
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (e.g. mobile apps, curl, or same-origin)
    if (!origin) return callback(null, true);
    if (env.CORS_ORIGIN.indexOf(origin) !== -1 || env.NODE_ENV !== 'production') {
      return callback(null, true);
    }
    return callback(new Error('CORS access blocked by policy.'));
  },
  credentials: true
}));

if (env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Serve uploaded static assets (photos, documents) with cache controls
const uploadsPath = path.resolve(__dirname, '../uploads');
app.use('/uploads', express.static(uploadsPath, { maxAge: '7d' }));

// Apply rate limiting to all standard API routes
app.use('/api', apiLimiter);

// API Modules
app.use('/api/auth', authRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/teachers', teacherRoutes);
app.use('/api/academic', academicRoutes);
app.use('/api/performance', performanceRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/audit', auditRoutes);

// Root welcoming endpoint
app.get('/', (req, res) => {
  res.json({
    status: 'online',
    message: 'MNA-IDM Backend API Server is running successfully',
    institution: env.INSTITUTION_NAME_EN,
    institution_bn: env.INSTITUTION_NAME_BN,
    code: env.INSTITUTION_CODE,
    healthCheck: '/api/health'
  });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'MNA-IDM Academic & Student Management API',
    institution: env.INSTITUTION_NAME_EN
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Resource not found at route: ${req.originalUrl}`,
    timestamp: new Date().toISOString()
  });
});

// Global Error Handler
app.use(errorHandler);

export default app;
