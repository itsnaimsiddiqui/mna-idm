import { pool, isDbConnected, memoryStore } from '../../config/db.js';
import { apiResponse } from '../../utils/apiResponse.js';
import { generateTeacherId } from '../../utils/idGenerator.js';
import { logAuditEvent } from '../audit/auditService.js';

export const getTeachers = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      search = '',
      status,
      faculty
    } = req.query;

    const offset = (Number(page) - 1) * Number(limit);

    if (isDbConnected && pool) {
      let whereClause = 'WHERE 1=1';
      const params = [];

      if (search) {
        whereClause += ` AND (
          t.teacher_id LIKE ? OR 
          t.full_name_en LIKE ? OR 
          t.full_name_bn LIKE ? OR 
          t.phone LIKE ? OR
          t.subject_specialization LIKE ?
        )`;
        const searchPattern = `%${search}%`;
        params.push(searchPattern, searchPattern, searchPattern, searchPattern, searchPattern);
      }

      if (status) {
        whereClause += ' AND t.employment_status = ?';
        params.push(status);
      }

      if (faculty) {
        whereClause += ' AND t.faculty_name = ?';
        params.push(faculty);
      }

      const countSql = `SELECT COUNT(*) as total FROM teachers t ${whereClause}`;
      const [countResult] = await pool.execute(countSql, params);
      const total = countResult[0].total;

      const dataSql = `
        SELECT 
          t.*,
          (SELECT COUNT(*) FROM subjects WHERE assigned_teacher_id = t.id) as assigned_subjects_count,
          (SELECT COUNT(*) FROM classes WHERE class_teacher_id = t.id) as assigned_classes_count
        FROM teachers t
        ${whereClause}
        ORDER BY t.id DESC
        LIMIT ? OFFSET ?
      `;

      const [rows] = await pool.execute(dataSql, [...params, Number(limit), Number(offset)]);

      return apiResponse.pagination(res, {
        message: 'Teachers list retrieved successfully.',
        items: rows,
        page,
        limit,
        total
      });
    } else {
      let filtered = [...memoryStore.teachers];

      if (search) {
        const sLower = search.toLowerCase();
        filtered = filtered.filter(t =>
          t.teacher_id.toLowerCase().includes(sLower) ||
          t.full_name_en.toLowerCase().includes(sLower) ||
          t.full_name_bn.includes(search) ||
          t.phone.includes(search) ||
          t.subject_specialization.toLowerCase().includes(sLower)
        );
      }

      if (status) {
        filtered = filtered.filter(t => t.employment_status === status);
      }

      if (faculty) {
        filtered = filtered.filter(t => t.faculty_name === faculty);
      }

      const total = filtered.length;
      const paginated = filtered.slice(offset, offset + Number(limit));

      const enriched = paginated.map(t => {
        const assignedSubjects = memoryStore.subjects.filter(s => s.assigned_teacher_id === t.id);
        const assignedClasses = memoryStore.classes.filter(c => c.class_teacher_id === t.id);
        return {
          ...t,
          assigned_subjects_count: assignedSubjects.length,
          assigned_classes_count: assignedClasses.length
        };
      });

      return apiResponse.pagination(res, {
        message: 'Teachers list retrieved successfully.',
        items: enriched,
        page,
        limit,
        total
      });
    }
  } catch (error) {
    next(error);
  }
};

export const getTeacherById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (isDbConnected && pool) {
      const [rows] = await pool.execute(
        'SELECT * FROM teachers WHERE id = ? OR teacher_id = ?',
        [id, id]
      );

      if (!rows || rows.length === 0) {
        return apiResponse.error(res, { message: 'Teacher record not found.', statusCode: 404 });
      }

      const teacher = rows[0];

      // Subjects taught
      const [subjects] = await pool.execute(
        `SELECT s.*, c.name_en as class_name_en, c.name_bn as class_name_bn
         FROM subjects s
         LEFT JOIN classes c ON s.class_id = c.id
         WHERE s.assigned_teacher_id = ?`,
        [teacher.id]
      );

      // Classes assigned as class teacher
      const [classes] = await pool.execute(
        'SELECT * FROM classes WHERE class_teacher_id = ?',
        [teacher.id]
      );

      // Class schedules / routine slots
      const [schedules] = await pool.execute(
        `SELECT cs.*, c.name_en as class_name_en, s.name_en as subject_name_en
         FROM class_schedules cs
         JOIN classes c ON cs.class_id = c.id
         JOIN subjects s ON cs.subject_id = s.id
         WHERE cs.teacher_id = ?
         ORDER BY FIELD(cs.day_of_week, 'saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday'), cs.start_time`,
        [teacher.id]
      );

      // Teacher certificates
      const [certificates] = await pool.execute(
        'SELECT * FROM teacher_certificates WHERE teacher_id = ? ORDER BY id DESC',
        [teacher.id]
      );

      // Disciplinary actions
      const [disciplinary] = await pool.execute(
        'SELECT * FROM teacher_disciplinary_actions WHERE teacher_id = ? ORDER BY action_date DESC',
        [teacher.id]
      );

      // Teacher performance: average quiz and exam score of students taught
      const [perfRows] = await pool.execute(
        `SELECT 
          COUNT(a.id) as total_evaluations,
          AVG(CASE WHEN a.assessment_type = 'quiz' THEN (a.obtained_marks / a.max_marks) * 100 END) as avg_quiz_percentage,
          AVG(CASE WHEN a.assessment_type = 'exam' THEN (a.obtained_marks / a.max_marks) * 100 END) as avg_exam_percentage
         FROM student_assessments a
         WHERE a.teacher_id = ?`,
        [teacher.id]
      );

      return apiResponse.success(res, {
        message: 'Teacher profile details retrieved.',
        data: {
          ...teacher,
          subjects,
          classes,
          schedules,
          certificates,
          disciplinary,
          performanceSummary: perfRows[0] || {}
        }
      });
    } else {
      const teacher = memoryStore.teachers.find(t => t.id === Number(id) || t.teacher_id === id);
      if (!teacher) {
        return apiResponse.error(res, { message: 'Teacher record not found.', statusCode: 404 });
      }

      const subjects = memoryStore.subjects.filter(s => s.assigned_teacher_id === teacher.id);
      const classes = memoryStore.classes.filter(c => c.class_teacher_id === teacher.id);
      const schedules = memoryStore.classSchedules.filter(cs => cs.teacher_id === teacher.id);
      const certificates = memoryStore.teacherCertificates.filter(cert => cert.teacher_id === teacher.id);
      const disciplinary = memoryStore.teacherDisciplinaryActions.filter(d => d.teacher_id === teacher.id);

      const teacherAssessments = memoryStore.studentAssessments.filter(a => a.teacher_id === teacher.id);
      const quizzes = teacherAssessments.filter(a => a.assessment_type === 'quiz');
      const exams = teacherAssessments.filter(a => a.assessment_type === 'exam');

      const avgQuiz = quizzes.length > 0
        ? (quizzes.reduce((acc, curr) => acc + (curr.obtained_marks / curr.max_marks) * 100, 0) / quizzes.length).toFixed(1)
        : null;

      const avgExam = exams.length > 0
        ? (exams.reduce((acc, curr) => acc + (curr.obtained_marks / curr.max_marks) * 100, 0) / exams.length).toFixed(1)
        : null;

      return apiResponse.success(res, {
        message: 'Teacher profile details retrieved.',
        data: {
          ...teacher,
          subjects,
          classes,
          schedules,
          certificates,
          disciplinary,
          performanceSummary: {
            total_evaluations: teacherAssessments.length,
            avg_quiz_percentage: avgQuiz,
            avg_exam_percentage: avgExam
          }
        }
      });
    }
  } catch (error) {
    next(error);
  }
};

export const createTeacher = async (req, res, next) => {
  try {
    const {
      full_name_en,
      full_name_bn,
      phone,
      email,
      address,
      qualifications,
      subject_specialization,
      designation,
      faculty_name,
      joining_date,
      notes
    } = req.body;

    if (!full_name_en || !full_name_bn || !phone || !address || !qualifications || !subject_specialization || !designation || !joining_date) {
      return apiResponse.error(res, {
        message: 'Required fields missing: Full name (English & Bangla), phone, address, qualifications, specialization, designation, and joining date are mandatory.',
        statusCode: 422
      });
    }

    const currentYear = new Date().getFullYear();
    const photoUrl = req.file ? `/uploads/photos/${req.file.filename}` : null;

    if (isDbConnected && pool) {
      const [countRows] = await pool.execute('SELECT COUNT(*) as cnt FROM teachers');
      const teacherIdCode = generateTeacherId(currentYear, countRows[0].cnt + 1);

      const [result] = await pool.execute(
        `INSERT INTO teachers (
          teacher_id, full_name_en, full_name_bn, photo_url, phone, email,
          address, qualifications, subject_specialization, designation, faculty_name,
          joining_date, employment_status, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
        [
          teacherIdCode,
          full_name_en,
          full_name_bn,
          photoUrl,
          phone,
          email || null,
          address,
          qualifications,
          subject_specialization,
          designation,
          faculty_name || 'Department of Arabic & Islamic Studies',
          joining_date,
          notes || null
        ]
      );

      await logAuditEvent({
        userId: req.user ? req.user.id : null,
        username: req.user ? req.user.username : 'system',
        action: 'CREATE',
        entityType: 'TEACHER',
        entityId: teacherIdCode,
        details: { full_name_en, designation, faculty_name },
        ip: req.ip,
        userAgent: req.get('user-agent')
      });

      return apiResponse.success(res, {
        message: 'Teacher profile registered successfully.',
        data: { id: result.insertId, teacher_id: teacherIdCode },
        statusCode: 201
      });
    } else {
      const teacherIdCode = generateTeacherId(currentYear, memoryStore.teachers.length + 1);

      const newTeacher = {
        id: memoryStore.teachers.length + 1,
        teacher_id: teacherIdCode,
        full_name_en,
        full_name_bn,
        photo_url: photoUrl,
        phone,
        email: email || null,
        address,
        qualifications,
        subject_specialization,
        designation,
        faculty_name: faculty_name || 'Department of Arabic & Islamic Studies',
        joining_date,
        employment_status: 'active',
        notes: notes || null,
        created_at: new Date().toISOString()
      };

      memoryStore.teachers.unshift(newTeacher);

      await logAuditEvent({
        userId: req.user ? req.user.id : null,
        username: req.user ? req.user.username : 'system',
        action: 'CREATE',
        entityType: 'TEACHER',
        entityId: teacherIdCode,
        details: { full_name_en, designation, faculty_name },
        ip: req.ip,
        userAgent: req.get('user-agent')
      });

      return apiResponse.success(res, {
        message: 'Teacher profile registered successfully.',
        data: newTeacher,
        statusCode: 201
      });
    }
  } catch (error) {
    next(error);
  }
};

export const updateTeacher = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      full_name_en,
      full_name_bn,
      phone,
      email,
      address,
      qualifications,
      subject_specialization,
      designation,
      faculty_name,
      joining_date,
      employment_status,
      notes
    } = req.body;

    if (isDbConnected && pool) {
      await pool.execute(
        `UPDATE teachers SET
          full_name_en = COALESCE(?, full_name_en),
          full_name_bn = COALESCE(?, full_name_bn),
          phone = COALESCE(?, phone),
          email = COALESCE(?, email),
          address = COALESCE(?, address),
          qualifications = COALESCE(?, qualifications),
          subject_specialization = COALESCE(?, subject_specialization),
          designation = COALESCE(?, designation),
          faculty_name = COALESCE(?, faculty_name),
          joining_date = COALESCE(?, joining_date),
          employment_status = COALESCE(?, employment_status),
          notes = COALESCE(?, notes)
        WHERE id = ?`,
        [
          full_name_en, full_name_bn, phone, email, address, qualifications,
          subject_specialization, designation, faculty_name, joining_date,
          employment_status, notes, Number(id)
        ]
      );

      await logAuditEvent({
        userId: req.user ? req.user.id : null,
        username: req.user ? req.user.username : 'system',
        action: 'UPDATE',
        entityType: 'TEACHER',
        entityId: String(id),
        details: req.body,
        ip: req.ip,
        userAgent: req.get('user-agent')
      });

      return apiResponse.success(res, { message: 'Teacher profile updated successfully.' });
    } else {
      const idx = memoryStore.teachers.findIndex(t => t.id === Number(id));
      if (idx === -1) {
        return apiResponse.error(res, { message: 'Teacher not found.', statusCode: 404 });
      }

      memoryStore.teachers[idx] = {
        ...memoryStore.teachers[idx],
        ...(full_name_en && { full_name_en }),
        ...(full_name_bn && { full_name_bn }),
        ...(phone && { phone }),
        ...(email !== undefined && { email }),
        ...(address && { address }),
        ...(qualifications && { qualifications }),
        ...(subject_specialization && { subject_specialization }),
        ...(designation && { designation }),
        ...(faculty_name && { faculty_name }),
        ...(joining_date && { joining_date }),
        ...(employment_status && { employment_status }),
        ...(notes !== undefined && { notes }),
        updated_at: new Date().toISOString()
      };

      await logAuditEvent({
        userId: req.user ? req.user.id : null,
        username: req.user ? req.user.username : 'system',
        action: 'UPDATE',
        entityType: 'TEACHER',
        entityId: String(id),
        details: req.body,
        ip: req.ip,
        userAgent: req.get('user-agent')
      });

      return apiResponse.success(res, {
        message: 'Teacher profile updated successfully.',
        data: memoryStore.teachers[idx]
      });
    }
  } catch (error) {
    next(error);
  }
};

export const updateTeacherStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const valid = ['active', 'inactive', 'on_leave', 'resigned'];
    if (!valid.includes(status)) {
      return apiResponse.error(res, {
        message: `Invalid status. Must be one of: ${valid.join(', ')}`,
        statusCode: 400
      });
    }

    if (isDbConnected && pool) {
      await pool.execute('UPDATE teachers SET employment_status = ? WHERE id = ?', [status, Number(id)]);
    } else {
      const t = memoryStore.teachers.find(tch => tch.id === Number(id));
      if (!t) return apiResponse.error(res, { message: 'Teacher not found.', statusCode: 404 });
      t.employment_status = status;
    }

    await logAuditEvent({
      userId: req.user ? req.user.id : null,
      username: req.user ? req.user.username : 'system',
      action: 'STATUS_CHANGE',
      entityType: 'TEACHER',
      entityId: String(id),
      details: { new_status: status },
      ip: req.ip,
      userAgent: req.get('user-agent')
    });

    return apiResponse.success(res, { message: `Teacher employment status set to ${status}.` });
  } catch (error) {
    next(error);
  }
};

export const uploadTeacherPhoto = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!req.file) {
      return apiResponse.error(res, { message: 'No photo uploaded.', statusCode: 400 });
    }

    const photoUrl = `/uploads/photos/${req.file.filename}`;

    if (isDbConnected && pool) {
      await pool.execute('UPDATE teachers SET photo_url = ? WHERE id = ?', [photoUrl, Number(id)]);
    } else {
      const t = memoryStore.teachers.find(tch => tch.id === Number(id));
      if (!t) return apiResponse.error(res, { message: 'Teacher not found.', statusCode: 404 });
      t.photo_url = photoUrl;
    }

    return apiResponse.success(res, {
      message: 'Teacher photo uploaded successfully.',
      data: { photo_url: photoUrl }
    });
  } catch (error) {
    next(error);
  }
};
