import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { pool, isDbConnected, memoryStore } from '../../config/db.js';
import { apiResponse } from '../../utils/apiResponse.js';
import { logAuditEvent } from '../audit/auditService.js';

export const login = async (req, res, next) => {
  try {
    const { usernameOrEmail, password } = req.body;

    if (!usernameOrEmail || !password) {
      return apiResponse.error(res, {
        message: 'Username/Email and password are required.',
        statusCode: 400
      });
    }

    let user = null;

    if (isDbConnected && pool) {
      const [rows] = await pool.execute(
        'SELECT * FROM users WHERE (username = ? OR email = ?)',
        [usernameOrEmail, usernameOrEmail]
      );
      if (rows && rows.length > 0) user = rows[0];
    } else {
      user = memoryStore.users.find(
        u => u.username === usernameOrEmail || u.email === usernameOrEmail
      );
    }

    if (!user) {
      return apiResponse.error(res, {
        message: 'Invalid credentials. Please verify your login information.',
        statusCode: 401
      });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return apiResponse.error(res, {
        message: 'Invalid credentials. Please verify your login information.',
        statusCode: 401
      });
    }

    if (!user.is_active) {
      return apiResponse.error(res, {
        message: 'This account has been deactivated. Please contact the administrator.',
        statusCode: 403
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role
      },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN }
    );

    const now = new Date().toISOString();
    if (isDbConnected && pool) {
      await pool.execute('UPDATE users SET last_login_at = ? WHERE id = ?', [now, user.id]);
    } else {
      user.last_login_at = now;
    }

    await logAuditEvent({
      userId: user.id,
      username: user.username,
      action: 'LOGIN',
      entityType: 'AUTH',
      entityId: String(user.id),
      details: { role: user.role, email: user.email },
      ip: req.ip,
      userAgent: req.get('user-agent')
    });

    res.cookie('token', token, {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    const safeUser = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      teacher_id: user.teacher_id,
      student_id: user.student_id,
      full_name_en: user.full_name_en,
      full_name_bn: user.full_name_bn,
      phone: user.phone,
      avatar_url: user.avatar_url,
      last_login_at: user.last_login_at
    };

    return apiResponse.success(res, {
      message: 'Login successful.',
      data: { user: safeUser, token }
    });
  } catch (error) {
    next(error);
  }
};

export const getCurrentUser = async (req, res, next) => {
  try {
    const user = req.user;
    return apiResponse.success(res, {
      message: 'User profile retrieved.',
      data: user
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    if (req.user) {
      await logAuditEvent({
        userId: req.user.id,
        username: req.user.username,
        action: 'LOGOUT',
        entityType: 'AUTH',
        entityId: String(req.user.id),
        ip: req.ip,
        userAgent: req.get('user-agent')
      });
    }

    res.clearCookie('token');
    return apiResponse.success(res, {
      message: 'Logged out successfully.'
    });
  } catch (error) {
    next(error);
  }
};
