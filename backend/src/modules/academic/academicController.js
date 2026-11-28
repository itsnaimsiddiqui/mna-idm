import { pool, isDbConnected, memoryStore } from '../../config/db.js';
import { apiResponse } from '../../utils/apiResponse.js';
import { generateClassId, generateSubjectId, generateScheduleId } from '../../utils/idGenerator.js';
import { logAuditEvent } from '../audit/auditService.js';

// =======================
// ACADEMIC LEVELS
// =======================
export const getAcademicLevels = async (req, res, next) => {
  try {
    if (isDbConnected && pool) {
      const [rows] = await pool.execute('SELECT * FROM academic_levels ORDER BY id ASC');
      return apiResponse.success(res, { data: rows });
    } else {
      return apiResponse.success(res, { data: memoryStore.academicLevels });
    }
  } catch (error) {
    next(error);
  }
};

// =======================
// CLASSES
// =======================
export const getClasses = async (req, res, next) => {
  try {
    const { search = '', academic_year = '2026', status } = req.query;

    if (isDbConnected && pool) {
      let where = 'WHERE 1=1';
      const params = [];

      if (search) {
        where += ' AND (c.name_en LIKE ? OR c.name_bn LIKE ? OR c.class_code LIKE ?)';
        const pattern = `%${search}%`;
        params.push(pattern, pattern, pattern);
      }
      if (academic_year) {
        where += ' AND c.academic_year = ?';
        params.push(academic_year);
      }
      if (status) {
        where += ' AND c.status = ?';
        params.push(status);
      }

      const sql = `
        SELECT 
          c.*,
          al.name_en as level_name_en,
          al.name_bn as level_name_bn,
          t.full_name_en as teacher_name_en,
          t.full_name_bn as teacher_name_bn,
          (SELECT COUNT(*) FROM students s WHERE s.current_class_id = c.id AND s.current_status = 'active') as active_students_count,
          (SELECT COUNT(*) FROM subjects sub WHERE sub.class_id = c.id) as subjects_count
        FROM classes c
        LEFT JOIN academic_levels al ON c.academic_level_id = al.id
        LEFT JOIN teachers t ON c.class_teacher_id = t.id
        ${where}
        ORDER BY c.id ASC
      `;

      const [rows] = await pool.execute(sql, params);

      // Attach subject teachers teaching in each class
      const classIds = rows.map(r => r.id);
      let classTeachersMap = {};
      if (classIds.length > 0) {
        const [ctRows] = await pool.execute(
          `SELECT DISTINCT s.class_id, t.id as teacher_id, t.full_name_en, t.full_name_bn, t.designation
           FROM subjects s
           JOIN teachers t ON s.assigned_teacher_id = t.id
           WHERE s.class_id IN (${classIds.map(() => '?').join(',')})`,
          classIds
        );
        ctRows.forEach(r => {
          if (!classTeachersMap[r.class_id]) classTeachersMap[r.class_id] = [];
          classTeachersMap[r.class_id].push(r);
        });
      }

      const enrichedRows = rows.map(c => ({
        ...c,
        assigned_teachers: classTeachersMap[c.id] || []
      }));

      return apiResponse.success(res, { data: enrichedRows });
    } else {
      let filtered = [...memoryStore.classes];
      if (search) {
        const sLower = search.toLowerCase();
        filtered = filtered.filter(c =>
          c.name_en.toLowerCase().includes(sLower) ||
          c.name_bn.includes(search) ||
          c.class_code.toLowerCase().includes(sLower)
        );
      }
      if (academic_year) {
        filtered = filtered.filter(c => c.academic_year === academic_year);
      }
      if (status) {
        filtered = filtered.filter(c => c.status === status);
      }

      const enriched = filtered.map(c => {
        const al = memoryStore.academicLevels.find(l => l.id === c.academic_level_id);
        const t = memoryStore.teachers.find(tch => tch.id === c.class_teacher_id);
        const activeCount = memoryStore.students.filter(
          s => s.current_class_id === c.id && s.current_status === 'active'
        ).length;
        const subCount = memoryStore.subjects.filter(sub => sub.class_id === c.id).length;

        // Find all teachers teaching subjects in this class
        const subjectTeachers = memoryStore.subjects
          .filter(s => s.class_id === c.id && s.assigned_teacher_id)
          .map(s => {
            const tch = memoryStore.teachers.find(tc => tc.id === s.assigned_teacher_id);
            return tch ? { teacher_id: tch.id, full_name_en: tch.full_name_en, full_name_bn: tch.full_name_bn, designation: tch.designation } : null;
          })
          .filter(Boolean);

        const uniqueSubjectTeachers = Array.from(
          new Map(subjectTeachers.map(item => [item.teacher_id, item])).values()
        );

        return {
          ...c,
          level_name_en: al ? al.name_en : null,
          level_name_bn: al ? al.name_bn : null,
          teacher_name_en: t ? t.full_name_en : null,
          teacher_name_bn: t ? t.full_name_bn : null,
          active_students_count: activeCount,
          subjects_count: subCount,
          assigned_teachers: uniqueSubjectTeachers
        };
      });

      return apiResponse.success(res, { data: enriched });
    }
  } catch (error) {
    next(error);
  }
};

export const createClass = async (req, res, next) => {
  try {
    const {
      name_en,
      name_bn,
      academic_level_id,
      academic_year = '2026',
      class_teacher_id,
      classroom,
      capacity = 40,
      notes
    } = req.body;

    if (!name_en || !name_bn) {
      return apiResponse.error(res, {
        message: 'Class name in English and Bangla are required.',
        statusCode: 422
      });
    }

    const classCode = generateClassId(name_en.slice(0, 8));

    if (isDbConnected && pool) {
      const [result] = await pool.execute(
        `INSERT INTO classes (
          class_code, name_en, name_bn, academic_level_id, academic_year,
          class_teacher_id, classroom, capacity, status, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
        [
          classCode,
          name_en,
          name_bn,
          academic_level_id ? Number(academic_level_id) : null,
          academic_year,
          class_teacher_id ? Number(class_teacher_id) : null,
          classroom || null,
          Number(capacity),
          notes || null
        ]
      );

      await logAuditEvent({
        userId: req.user ? req.user.id : null,
        username: req.user ? req.user.username : 'system',
        action: 'CREATE',
        entityType: 'CLASS',
        entityId: classCode,
        details: { name_en, academic_year, classroom },
        ip: req.ip,
        userAgent: req.get('user-agent')
      });

      return apiResponse.success(res, {
        message: 'Class created successfully.',
        data: { id: result.insertId, class_code: classCode },
        statusCode: 201
      });
    } else {
      const newClass = {
        id: memoryStore.classes.length + 1,
        class_code: classCode,
        name_en,
        name_bn,
        academic_level_id: academic_level_id ? Number(academic_level_id) : null,
        academic_year,
        class_teacher_id: class_teacher_id ? Number(class_teacher_id) : null,
        classroom: classroom || null,
        capacity: Number(capacity),
        status: 'active',
        notes: notes || null,
        created_at: new Date().toISOString()
      };

      memoryStore.classes.push(newClass);

      await logAuditEvent({
        userId: req.user ? req.user.id : null,
        username: req.user ? req.user.username : 'system',
        action: 'CREATE',
        entityType: 'CLASS',
        entityId: classCode,
        details: { name_en, academic_year, classroom },
        ip: req.ip,
        userAgent: req.get('user-agent')
      });

      return apiResponse.success(res, {
        message: 'Class created successfully.',
        data: newClass,
        statusCode: 201
      });
    }
  } catch (error) {
    next(error);
  }
};

export const updateClass = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      name_en,
      name_bn,
      academic_level_id,
      academic_year,
      class_teacher_id,
      classroom,
      capacity,
      status,
      notes
    } = req.body;

    if (isDbConnected && pool) {
      await pool.execute(
        `UPDATE classes SET
          name_en = COALESCE(?, name_en),
          name_bn = COALESCE(?, name_bn),
          academic_level_id = COALESCE(?, academic_level_id),
          academic_year = COALESCE(?, academic_year),
          class_teacher_id = COALESCE(?, class_teacher_id),
          classroom = COALESCE(?, classroom),
          capacity = COALESCE(?, capacity),
          status = COALESCE(?, status),
          notes = COALESCE(?, notes)
        WHERE id = ?`,
        [
          name_en, name_bn, academic_level_id, academic_year,
          class_teacher_id, classroom, capacity, status, notes, Number(id)
        ]
      );

      return apiResponse.success(res, { message: 'Class updated successfully.' });
    } else {
      const idx = memoryStore.classes.findIndex(c => c.id === Number(id));
      if (idx === -1) return apiResponse.error(res, { message: 'Class not found.', statusCode: 404 });

      memoryStore.classes[idx] = {
        ...memoryStore.classes[idx],
        ...(name_en && { name_en }),
        ...(name_bn && { name_bn }),
        ...(academic_level_id !== undefined && { academic_level_id: Number(academic_level_id) }),
        ...(academic_year && { academic_year }),
        ...(class_teacher_id !== undefined && { class_teacher_id: Number(class_teacher_id) }),
        ...(classroom !== undefined && { classroom }),
        ...(capacity !== undefined && { capacity: Number(capacity) }),
        ...(status && { status }),
        ...(notes !== undefined && { notes }),
        updated_at: new Date().toISOString()
      };

      return apiResponse.success(res, {
        message: 'Class updated successfully.',
        data: memoryStore.classes[idx]
      });
    }
  } catch (error) {
    next(error);
  }
};

// =======================
// SUBJECTS
// =======================
export const getSubjects = async (req, res, next) => {
  try {
    const { class_id, teacher_id, search = '', status } = req.query;

    if (isDbConnected && pool) {
      let where = 'WHERE 1=1';
      const params = [];

      if (class_id) {
        where += ' AND s.class_id = ?';
        params.push(Number(class_id));
      }
      if (teacher_id) {
        where += ' AND s.assigned_teacher_id = ?';
        params.push(Number(teacher_id));
      }
      if (status) {
        where += ' AND s.status = ?';
        params.push(status);
      }
      if (search) {
        where += ' AND (s.name_en LIKE ? OR s.name_bn LIKE ? OR s.subject_code LIKE ?)';
        const pattern = `%${search}%`;
        params.push(pattern, pattern, pattern);
      }

      const sql = `
        SELECT 
          s.*,
          c.name_en as class_name_en,
          c.name_bn as class_name_bn,
          c.class_code,
          t.full_name_en as teacher_name_en,
          t.full_name_bn as teacher_name_bn
        FROM subjects s
        LEFT JOIN classes c ON s.class_id = c.id
        LEFT JOIN teachers t ON s.assigned_teacher_id = t.id
        ${where}
        ORDER BY s.id ASC
      `;

      const [rows] = await pool.execute(sql, params);
      return apiResponse.success(res, { data: rows });
    } else {
      let filtered = [...memoryStore.subjects];

      if (class_id) filtered = filtered.filter(s => s.class_id === Number(class_id));
      if (teacher_id) filtered = filtered.filter(s => s.assigned_teacher_id === Number(teacher_id));
      if (status) filtered = filtered.filter(s => s.status === status);
      if (search) {
        const sLower = search.toLowerCase();
        filtered = filtered.filter(s =>
          s.name_en.toLowerCase().includes(sLower) ||
          s.name_bn.includes(search) ||
          s.subject_code.toLowerCase().includes(sLower)
        );
      }

      const enriched = filtered.map(s => {
        const c = memoryStore.classes.find(cls => cls.id === s.class_id);
        const t = memoryStore.teachers.find(tch => tch.id === s.assigned_teacher_id);
        return {
          ...s,
          class_name_en: c ? c.name_en : null,
          class_name_bn: c ? c.name_bn : null,
          class_code: c ? c.class_code : null,
          teacher_name_en: t ? t.full_name_en : null,
          teacher_name_bn: t ? t.full_name_bn : null
        };
      });

      return apiResponse.success(res, { data: enriched });
    }
  } catch (error) {
    next(error);
  }
};

export const createSubject = async (req, res, next) => {
  try {
    const {
      name_en,
      name_bn,
      subject_code,
      class_id,
      assigned_teacher_id,
      subject_type = 'core',
      notes
    } = req.body;

    if (!name_en || !name_bn || !subject_code) {
      return apiResponse.error(res, {
        message: 'Subject name (English & Bangla) and subject code are required.',
        statusCode: 422
      });
    }

    const subjectIdCode = generateSubjectId(subject_code);

    if (isDbConnected && pool) {
      const [result] = await pool.execute(
        `INSERT INTO subjects (
          subject_id_code, name_en, name_bn, subject_code, class_id,
          assigned_teacher_id, subject_type, status, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
        [
          subjectIdCode,
          name_en,
          name_bn,
          subject_code.toUpperCase(),
          class_id ? Number(class_id) : null,
          assigned_teacher_id ? Number(assigned_teacher_id) : null,
          subject_type,
          notes || null
        ]
      );

      return apiResponse.success(res, {
        message: 'Subject registered successfully.',
        data: { id: result.insertId, subject_id_code: subjectIdCode },
        statusCode: 201
      });
    } else {
      const newSubject = {
        id: memoryStore.subjects.length + 1,
        subject_id_code: subjectIdCode,
        name_en,
        name_bn,
        subject_code: subject_code.toUpperCase(),
        class_id: class_id ? Number(class_id) : null,
        assigned_teacher_id: assigned_teacher_id ? Number(assigned_teacher_id) : null,
        subject_type,
        status: 'active',
        notes: notes || null,
        created_at: new Date().toISOString()
      };

      memoryStore.subjects.push(newSubject);
      return apiResponse.success(res, {
        message: 'Subject registered successfully.',
        data: newSubject,
        statusCode: 201
      });
    }
  } catch (error) {
    next(error);
  }
};

export const updateSubject = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      name_en,
      name_bn,
      subject_code,
      class_id,
      assigned_teacher_id,
      subject_type,
      status,
      notes
    } = req.body;

    if (isDbConnected && pool) {
      await pool.execute(
        `UPDATE subjects SET
          name_en = COALESCE(?, name_en),
          name_bn = COALESCE(?, name_bn),
          subject_code = COALESCE(?, subject_code),
          class_id = COALESCE(?, class_id),
          assigned_teacher_id = COALESCE(?, assigned_teacher_id),
          subject_type = COALESCE(?, subject_type),
          status = COALESCE(?, status),
          notes = COALESCE(?, notes)
        WHERE id = ?`,
        [name_en, name_bn, subject_code, class_id, assigned_teacher_id, subject_type, status, notes, Number(id)]
      );

      return apiResponse.success(res, { message: 'Subject updated successfully.' });
    } else {
      const idx = memoryStore.subjects.findIndex(s => s.id === Number(id));
      if (idx === -1) return apiResponse.error(res, { message: 'Subject not found.', statusCode: 404 });

      memoryStore.subjects[idx] = {
        ...memoryStore.subjects[idx],
        ...(name_en && { name_en }),
        ...(name_bn && { name_bn }),
        ...(subject_code && { subject_code: subject_code.toUpperCase() }),
        ...(class_id !== undefined && { class_id: Number(class_id) }),
        ...(assigned_teacher_id !== undefined && { assigned_teacher_id: Number(assigned_teacher_id) }),
        ...(subject_type && { subject_type }),
        ...(status && { status }),
        ...(notes !== undefined && { notes }),
        updated_at: new Date().toISOString()
      };

      return apiResponse.success(res, {
        message: 'Subject updated successfully.',
        data: memoryStore.subjects[idx]
      });
    }
  } catch (error) {
    next(error);
  }
};

// =======================
// CLASS SCHEDULE / TIMETABLE
// =======================
export const getSchedules = async (req, res, next) => {
  try {
    const { class_id, teacher_id, day_of_week, academic_session = '2026', status } = req.query;

    if (isDbConnected && pool) {
      let where = 'WHERE 1=1';
      const params = [];

      if (class_id) {
        where += ' AND cs.class_id = ?';
        params.push(Number(class_id));
      }
      if (teacher_id) {
        where += ' AND cs.teacher_id = ?';
        params.push(Number(teacher_id));
      }
      if (day_of_week) {
        where += ' AND cs.day_of_week = ?';
        params.push(day_of_week);
      }
      if (academic_session) {
        where += ' AND cs.academic_session = ?';
        params.push(academic_session);
      }
      if (status) {
        where += ' AND cs.schedule_status = ?';
        params.push(status);
      }

      const sql = `
        SELECT 
          cs.*,
          c.name_en as class_name_en,
          c.name_bn as class_name_bn,
          c.class_code,
          sub.name_en as subject_name_en,
          sub.name_bn as subject_name_bn,
          sub.subject_code,
          t.full_name_en as teacher_name_en,
          t.full_name_bn as teacher_name_bn
        FROM class_schedules cs
        JOIN classes c ON cs.class_id = c.id
        JOIN subjects sub ON cs.subject_id = sub.id
        JOIN teachers t ON cs.teacher_id = t.id
        ${where}
        ORDER BY FIELD(cs.day_of_week, 'saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday'), cs.start_time ASC
      `;

      const [rows] = await pool.execute(sql, params);
      return apiResponse.success(res, { data: rows });
    } else {
      let filtered = [...memoryStore.classSchedules];

      if (class_id) filtered = filtered.filter(cs => cs.class_id === Number(class_id));
      if (teacher_id) filtered = filtered.filter(cs => cs.teacher_id === Number(teacher_id));
      if (day_of_week) filtered = filtered.filter(cs => cs.day_of_week === day_of_week);
      if (academic_session) filtered = filtered.filter(cs => cs.academic_session === academic_session);
      if (status) filtered = filtered.filter(cs => cs.schedule_status === status);

      const dayOrder = ['saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
      filtered.sort((a, b) => {
        const d1 = dayOrder.indexOf(a.day_of_week);
        const d2 = dayOrder.indexOf(b.day_of_week);
        if (d1 !== d2) return d1 - d2;
        return a.start_time.localeCompare(b.start_time);
      });

      const enriched = filtered.map(cs => {
        const c = memoryStore.classes.find(cls => cls.id === cs.class_id);
        const sub = memoryStore.subjects.find(s => s.id === cs.subject_id);
        const t = memoryStore.teachers.find(tch => tch.id === cs.teacher_id);
        return {
          ...cs,
          class_name_en: c ? c.name_en : null,
          class_name_bn: c ? c.name_bn : null,
          class_code: c ? c.class_code : null,
          subject_name_en: sub ? sub.name_en : null,
          subject_name_bn: sub ? sub.name_bn : null,
          subject_code: sub ? sub.subject_code : null,
          teacher_name_en: t ? t.full_name_en : null,
          teacher_name_bn: t ? t.full_name_bn : null
        };
      });

      return apiResponse.success(res, { data: enriched });
    }
  } catch (error) {
    next(error);
  }
};

export const createSchedule = async (req, res, next) => {
  try {
    const {
      class_id,
      subject_id,
      teacher_id,
      day_of_week,
      start_time,
      end_time,
      room_location,
      academic_session = '2026',
      effective_start_date,
      effective_end_date,
      notes
    } = req.body;

    if (!class_id || !subject_id || !teacher_id || !day_of_week || !start_time || !end_time) {
      return apiResponse.error(res, {
        message: 'Class, Subject, Teacher, Day of Week, Start Time, and End Time are required.',
        statusCode: 422
      });
    }

    const currentYear = new Date().getFullYear();

    if (isDbConnected && pool) {
      const [countRows] = await pool.execute('SELECT COUNT(*) as cnt FROM class_schedules');
      const scheduleIdCode = generateScheduleId(currentYear, countRows[0].cnt + 1);

      const [result] = await pool.execute(
        `INSERT INTO class_schedules (
          schedule_id_code, class_id, subject_id, teacher_id, day_of_week,
          start_time, end_time, room_location, academic_session,
          effective_start_date, effective_end_date, schedule_status, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
        [
          scheduleIdCode,
          Number(class_id),
          Number(subject_id),
          Number(teacher_id),
          day_of_week,
          start_time,
          end_time,
          room_location || null,
          academic_session,
          effective_start_date || null,
          effective_end_date || null,
          notes || null
        ]
      );

      return apiResponse.success(res, {
        message: 'Routine slot created successfully.',
        data: { id: result.insertId, schedule_id_code: scheduleIdCode },
        statusCode: 201
      });
    } else {
      const scheduleIdCode = generateScheduleId(currentYear, memoryStore.classSchedules.length + 1);

      const newSlot = {
        id: memoryStore.classSchedules.length + 1,
        schedule_id_code: scheduleIdCode,
        class_id: Number(class_id),
        subject_id: Number(subject_id),
        teacher_id: Number(teacher_id),
        day_of_week,
        start_time,
        end_time,
        room_location: room_location || null,
        academic_session,
        effective_start_date: effective_start_date || null,
        effective_end_date: effective_end_date || null,
        schedule_status: 'active',
        notes: notes || null,
        created_at: new Date().toISOString()
      };

      memoryStore.classSchedules.push(newSlot);
      return apiResponse.success(res, {
        message: 'Routine slot created successfully.',
        data: newSlot,
        statusCode: 201
      });
    }
  } catch (error) {
    next(error);
  }
};

export const updateSchedule = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      class_id,
      subject_id,
      teacher_id,
      day_of_week,
      start_time,
      end_time,
      room_location,
      academic_session,
      schedule_status,
      notes
    } = req.body;

    if (isDbConnected && pool) {
      await pool.execute(
        `UPDATE class_schedules SET
          class_id = COALESCE(?, class_id),
          subject_id = COALESCE(?, subject_id),
          teacher_id = COALESCE(?, teacher_id),
          day_of_week = COALESCE(?, day_of_week),
          start_time = COALESCE(?, start_time),
          end_time = COALESCE(?, end_time),
          room_location = COALESCE(?, room_location),
          academic_session = COALESCE(?, academic_session),
          schedule_status = COALESCE(?, schedule_status),
          notes = COALESCE(?, notes)
        WHERE id = ?`,
        [class_id, subject_id, teacher_id, day_of_week, start_time, end_time, room_location, academic_session, schedule_status, notes, Number(id)]
      );

      return apiResponse.success(res, { message: 'Schedule updated successfully.' });
    } else {
      const idx = memoryStore.classSchedules.findIndex(s => s.id === Number(id));
      if (idx === -1) return apiResponse.error(res, { message: 'Schedule not found.', statusCode: 404 });

      memoryStore.classSchedules[idx] = {
        ...memoryStore.classSchedules[idx],
        ...(class_id !== undefined && { class_id: Number(class_id) }),
        ...(subject_id !== undefined && { subject_id: Number(subject_id) }),
        ...(teacher_id !== undefined && { teacher_id: Number(teacher_id) }),
        ...(day_of_week && { day_of_week }),
        ...(start_time && { start_time }),
        ...(end_time && { end_time }),
        ...(room_location !== undefined && { room_location }),
        ...(academic_session && { academic_session }),
        ...(schedule_status && { schedule_status }),
        ...(notes !== undefined && { notes }),
        updated_at: new Date().toISOString()
      };

      return apiResponse.success(res, {
        message: 'Schedule updated successfully.',
        data: memoryStore.classSchedules[idx]
      });
    }
  } catch (error) {
    next(error);
  }
};

export const deleteSchedule = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (isDbConnected && pool) {
      await pool.execute('DELETE FROM class_schedules WHERE id = ?', [Number(id)]);
    } else {
      const idx = memoryStore.classSchedules.findIndex(s => s.id === Number(id));
      if (idx !== -1) memoryStore.classSchedules.splice(idx, 1);
    }

    return apiResponse.success(res, { message: 'Schedule removed.' });
  } catch (error) {
    next(error);
  }
};
