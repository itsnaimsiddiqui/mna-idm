import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { memoryStore } from './memoryStore.js';

async function seedDatabase() {
  logger.info(`Starting MariaDB Seeding for ${env.DB_NAME}...`);
  let connection;

  try {
    connection = await mysql.createConnection({
      host: env.DB_HOST,
      port: env.DB_PORT,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      database: env.DB_NAME
    });

    const [existingUsers] = await connection.query('SELECT COUNT(*) as count FROM users');
    if (existingUsers[0].count > 0) {
      logger.info('Database already contains data. Skipping default seeding.');
      process.exit(0);
    }

    logger.info('Inserting Academic Levels...');
    for (const item of memoryStore.academicLevels) {
      await connection.query(
        'INSERT INTO academic_levels (id, name_en, name_bn, code, description, is_active) VALUES (?, ?, ?, ?, ?, ?)',
        [item.id, item.name_en, item.name_bn, item.code, item.description, item.is_active]
      );
    }

    logger.info('Inserting Teachers...');
    for (const t of memoryStore.teachers) {
      await connection.query(
        `INSERT INTO teachers (id, teacher_id, full_name_en, full_name_bn, phone, email, address, qualifications, subject_specialization, designation, faculty_name, joining_date, employment_status, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [t.id, t.teacher_id, t.full_name_en, t.full_name_bn, t.phone, t.email, t.address, t.qualifications, t.subject_specialization, t.designation, t.faculty_name, t.joining_date, t.employment_status, t.notes]
      );
    }

    logger.info('Inserting Classes...');
    for (const c of memoryStore.classes) {
      await connection.query(
        `INSERT INTO classes (id, class_code, name_en, name_bn, academic_level_id, academic_year, class_teacher_id, classroom, capacity, status, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [c.id, c.class_code, c.name_en, c.name_bn, c.academic_level_id, c.academic_year, c.class_teacher_id, c.classroom, c.capacity, c.status, c.notes]
      );
    }

    logger.info('Inserting Subjects...');
    for (const s of memoryStore.subjects) {
      await connection.query(
        `INSERT INTO subjects (id, subject_id_code, name_en, name_bn, subject_code, class_id, assigned_teacher_id, subject_type, status, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [s.id, s.subject_id_code, s.name_en, s.name_bn, s.subject_code, s.class_id, s.assigned_teacher_id, s.subject_type, s.status, s.notes]
      );
    }

    logger.info('Inserting Families & Guardians...');
    for (const f of memoryStore.families) {
      await connection.query(
        'INSERT INTO families (id, family_code, family_name, notes) VALUES (?, ?, ?, ?)',
        [f.id, f.family_code, f.family_name, f.notes]
      );
    }

    for (const g of memoryStore.guardians) {
      await connection.query(
        `INSERT INTO guardians (id, family_id, full_name_en, full_name_bn, relationship, phone_primary, phone_secondary, email, occupation, address, is_primary_contact, is_emergency_contact, emergency_priority)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [g.id, g.family_id, g.full_name_en, g.full_name_bn, g.relationship, g.phone_primary, g.phone_secondary, g.email, g.occupation, g.address, g.is_primary_contact, g.is_emergency_contact, g.emergency_priority]
      );
    }

    logger.info('Inserting Students...');
    for (const s of memoryStore.students) {
      await connection.query(
        `INSERT INTO students (id, student_id, family_id, full_name_en, full_name_bn, date_of_birth, gender, admission_date, current_status, current_class_id, present_address, permanent_address, blood_group, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [s.id, s.student_id, s.family_id, s.full_name_en, s.full_name_bn, s.date_of_birth, s.gender, s.admission_date, s.current_status, s.current_class_id, s.present_address, s.permanent_address, s.blood_group, s.notes]
      );
    }

    for (const sg of memoryStore.studentGuardians) {
      await connection.query(
        'INSERT INTO student_guardians (id, student_id, guardian_id, is_primary, is_emergency) VALUES (?, ?, ?, ?, ?)',
        [sg.id, sg.student_id, sg.guardian_id, sg.is_primary, sg.is_emergency]
      );
    }

    logger.info('Inserting Class Schedules...');
    for (const cs of memoryStore.classSchedules) {
      await connection.query(
        `INSERT INTO class_schedules (id, schedule_id_code, class_id, subject_id, teacher_id, day_of_week, start_time, end_time, room_location, academic_session, effective_start_date, effective_end_date, schedule_status, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [cs.id, cs.schedule_id_code, cs.class_id, cs.subject_id, cs.teacher_id, cs.day_of_week, cs.start_time, cs.end_time, cs.room_location, cs.academic_session, cs.effective_start_date, cs.effective_end_date, cs.schedule_status, cs.notes]
      );
    }

    logger.info('Inserting Users...');
    for (const u of memoryStore.users) {
      await connection.query(
        `INSERT INTO users (id, username, email, password_hash, role, teacher_id, student_id, full_name_en, full_name_bn, phone, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [u.id, u.username, u.email, u.password_hash, u.role, u.teacher_id, u.student_id, u.full_name_en, u.full_name_bn, u.phone, u.is_active]
      );
    }

    logger.info('Inserting System Settings...');
    for (const st of memoryStore.systemSettings) {
      await connection.query(
        'INSERT INTO system_settings (id, setting_key, setting_value, category) VALUES (?, ?, ?, ?)',
        [st.id, st.setting_key, st.setting_value, st.category]
      );
    }

    logger.info('MariaDB Seeding completed successfully!');
  } catch (err) {
    logger.error('Seeding failed:', err.message);
    process.exit(1);
  } finally {
    if (connection) await connection.end();
  }
}

seedDatabase();
