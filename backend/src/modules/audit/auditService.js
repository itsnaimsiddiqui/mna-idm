import { pool, isDbConnected, memoryStore } from '../../config/db.js';
import { logger } from '../../utils/logger.js';

export const logAuditEvent = async ({
  userId = null,
  username = 'system',
  action,
  entityType,
  entityId = null,
  details = null,
  ip = null,
  userAgent = null
}) => {
  try {
    if (isDbConnected && pool) {
      await pool.execute(
        `INSERT INTO audit_logs (user_id, username, action, entity_type, entity_id, details, ip_address, user_agent)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [userId, username, action, entityType, entityId, details ? JSON.stringify(details) : null, ip, userAgent]
      );
    } else {
      memoryStore.auditLogs.unshift({
        id: memoryStore.auditLogs.length + 1,
        user_id: userId,
        username,
        action,
        entity_type: entityType,
        entity_id: entityId,
        details,
        ip_address: ip,
        user_agent: userAgent,
        created_at: new Date().toISOString()
      });
    }
  } catch (error) {
    logger.error('Failed to write audit log:', error.message);
  }
};

export const getAuditLogs = async ({ page = 1, limit = 20, entityType, action } = {}) => {
  const offset = (page - 1) * limit;

  if (isDbConnected && pool) {
    let whereClause = 'WHERE 1=1';
    const params = [];

    if (entityType) {
      whereClause += ' AND entity_type = ?';
      params.push(entityType);
    }
    if (action) {
      whereClause += ' AND action = ?';
      params.push(action);
    }

    const [countRows] = await pool.execute(`SELECT COUNT(*) as total FROM audit_logs ${whereClause}`, params);
    const total = countRows[0].total;

    const [rows] = await pool.execute(
      `SELECT * FROM audit_logs ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, Number(limit), Number(offset)]
    );

    return { total, items: rows };
  } else {
    let filtered = [...memoryStore.auditLogs];
    if (entityType) filtered = filtered.filter(l => l.entity_type === entityType);
    if (action) filtered = filtered.filter(l => l.action === action);

    const total = filtered.length;
    const items = filtered.slice(offset, offset + limit);
    return { total, items };
  }
};
