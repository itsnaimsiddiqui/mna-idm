import { pool, isDbConnected, memoryStore, getDbStatus } from '../../config/db.js';
import { apiResponse } from '../../utils/apiResponse.js';
import { env } from '../../config/env.js';

export const getSettings = async (req, res, next) => {
  try {
    if (isDbConnected && pool) {
      const [rows] = await pool.execute('SELECT setting_key, setting_value, category FROM system_settings');
      const settingsObj = {};
      rows.forEach(r => { settingsObj[r.setting_key] = r.setting_value; });
      return apiResponse.success(res, { data: settingsObj });
    } else {
      const settingsObj = {};
      memoryStore.systemSettings.forEach(r => { settingsObj[r.setting_key] = r.setting_value; });
      return apiResponse.success(res, { data: settingsObj });
    }
  } catch (error) {
    next(error);
  }
};

export const updateSettings = async (req, res, next) => {
  try {
    const settings = req.body; // Key-value map

    if (isDbConnected && pool) {
      for (const [key, value] of Object.entries(settings)) {
        await pool.execute(
          `INSERT INTO system_settings (setting_key, setting_value) 
           VALUES (?, ?) 
           ON DUPLICATE KEY UPDATE setting_value = ?`,
          [key, String(value), String(value)]
        );
      }
    } else {
      for (const [key, value] of Object.entries(settings)) {
        const item = memoryStore.systemSettings.find(s => s.setting_key === key);
        if (item) {
          item.setting_value = String(value);
        } else {
          memoryStore.systemSettings.push({
            id: memoryStore.systemSettings.length + 1,
            setting_key: key,
            setting_value: String(value),
            category: 'general'
          });
        }
      }
    }

    return apiResponse.success(res, { message: 'Settings saved successfully.' });
  } catch (error) {
    next(error);
  }
};

export const getSystemHealth = async (req, res, next) => {
  try {
    const dbStatus = getDbStatus();
    return apiResponse.success(res, {
      data: {
        status: 'online',
        uptime: process.uptime(),
        environment: env.NODE_ENV,
        database: dbStatus,
        institution: {
          name_en: env.INSTITUTION_NAME_EN,
          name_bn: env.INSTITUTION_NAME_BN,
          code: env.INSTITUTION_CODE
        },
        nodeVersion: process.version,
        memoryUsage: process.memoryUsage()
      }
    });
  } catch (error) {
    next(error);
  }
};
