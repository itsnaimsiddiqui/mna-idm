import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { apiResponse } from '../utils/apiResponse.js';
import { memoryStore } from '../database/memoryStore.js';
import { pool, isDbConnected } from '../config/db.js';

export const authenticate = async (req, res, next) => {
  try {
    let token = null;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return apiResponse.error(res, {
        message: 'Authentication required. Please log in.',
        statusCode: 401
      });
    }

    const decoded = jwt.verify(token, env.JWT_SECRET);

    let user = null;
    if (isDbConnected && pool) {
      const [rows] = await pool.execute('SELECT id, username, email, role, teacher_id, student_id, full_name_en, full_name_bn, is_active FROM users WHERE id = ?', [decoded.id]);
      if (rows && rows.length > 0) {
        user = rows[0];
      }
    } else {
      user = memoryStore.users.find(u => u.id === decoded.id);
    }

    if (!user) {
      return apiResponse.error(res, {
        message: 'Invalid session or user account not found.',
        statusCode: 401
      });
    }

    if (!user.is_active) {
      return apiResponse.error(res, {
        message: 'User account has been deactivated. Please contact the administrator.',
        statusCode: 403
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return apiResponse.error(res, {
        message: 'Session has expired. Please log in again.',
        statusCode: 401
      });
    }
    return apiResponse.error(res, {
      message: 'Invalid authorization token.',
      statusCode: 401
    });
  }
};

export const authorize = (allowedRoles = []) => {
  return (req, res, next) => {
    if (!req.user) {
      return apiResponse.error(res, {
        message: 'Unauthorized access.',
        statusCode: 401
      });
    }

    if (allowedRoles.length && !allowedRoles.includes(req.user.role)) {
      return apiResponse.error(res, {
        message: 'Access denied: You do not possess the required permission for this resource.',
        statusCode: 403
      });
    }

    next();
  };
};
