import { pool, isDbConnected, memoryStore } from '../../config/db.js';
import { apiResponse } from '../../utils/apiResponse.js';
import { generateTeacherId } from '../../utils/idGenerator.js';
import { logAuditEvent } from '../audit/auditService.js';

// Helper to assemble unique assigned classes for a teacher in memory
const getTeacherClassesFromMemory = (teacherId) => {
  const classMap = new Map();

  // 1. Classes where this teacher is official class teacher
  memoryStore.classes
    .filter(c => c.class_teacher_id === teacherId)
    .forEach(c => {
      classMap.set(c.id, {
        id: c.id,
        class_code: c.class_code,
        name_en: c.name_en,
        name_bn: c.name_bn,
        academic_year: c.academic_year,
        classroom: c.classroom,
        role: 'class_teacher',
        is_class_teacher: true
      });
    });

  // 2. Classes from teacherClassAssignments junction
  if (memoryStore.teacherClassAssignments) {
    memoryStore.teacherClassAssignments
      .filter(tca => tca.teacher_id === teacherId)
      .forEach(tca => {
        const c = memoryStore.classes.find(cls => cls.id === tca.class_id);
        if (c && !classMap.has(c.id)) {
          classMap.set(c.id, {
            id: c.id,
            class_code: c.class_code,
            name_en: c.name_en,
            name_bn: c.name_bn,
            academic_year: c.academic_year,
            classroom: c.classroom,
            role: tca.role || 'subject_teacher',
            is_class_teacher: tca.role === 'class_teacher'
          });
        }
      });
  }

  // 3. Classes where teacher teaches at least one subject
  memoryStore.subjects
    .filter(s => s.assigned_teacher_id === teacherId && s.class_id)
    .forEach(s => {
      const c = memoryStore.classes.find(cls => cls.id === s.class_id);
      if (c && !classMap.has(c.id)) {
        classMap.set(c.id, {
          id: c.id,
          class_code: c.class_code,
          name_en: c.name_en,
          name_bn: c.name_bn,
          academic_year: c.academic_year,
          classroom: c.classroom,
          role: 'subject_teacher',
          is_class_teacher: false
        });
      }
    });

  return Array.from(classMap.values());
};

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
          (SELECT COUNT(DISTINCT s.id) FROM subjects s WHERE s.assigned_teacher_id = t.id) as assigned_subjects_count,
          (SELECT COUNT(DISTINCT c.id) FROM classes c WHERE c.class_teacher_id = t.id OR c.id IN (SELECT class_id FROM subjects WHERE assigned_teacher_id = t.id) OR c.id IN (SELECT class_id FROM teacher_class_assignments WHERE teacher_id = t.id)) as assigned_classes_count
        FROM teachers t
        ${whereClause}
        ORDER BY t.id DESC
        LIMIT ? OFFSET ?
      `;

      const [rows] = await pool.execute(dataSql, [...params, Number(limit), Number(offset)]);

      // Fetch subjects and classes for each teacher in the paginated page
      const teacherIds = rows.map(r => r.id);
      let subjectsMap = {};
      let classesMap = {};

      if (teacherIds.length > 0) {
        const placeholders = teacherIds.map(() => '?').join(',');
        
        // Fetch subjects
        const [subRows] = await pool.execute(
          `SELECT s.id, s.name_en, s.name_bn, s.subject_code, s.class_id, s.assigned_teacher_id, c.name_en as class_name_en, c.name_bn as class_name_bn
           FROM subjects s
           LEFT JOIN classes c ON s.class_id = c.id
           WHERE s.assigned_teacher_id IN (${placeholders})`,
          teacherIds
        );
        subRows.forEach(s => {
          if (!subjectsMap[s.assigned_teacher_id]) subjectsMap[s.assigned_teacher_id] = [];
          subjectsMap[s.assigned_teacher_id].push(s);
        });

        // Fetch classes (union of class_teacher and subject_teacher)
        const [clsRows] = await pool.execute(
          `SELECT DISTINCT c.id, c.name_en, c.name_bn, c.class_code, c.academic_year,
                  CASE WHEN c.class_teacher_id = t.id THEN 1 ELSE 0 END as is_class_teacher,
                  t.id as teacher_id
           FROM teachers t
           JOIN classes c ON c.class_teacher_id = t.id 
             OR c.id IN (SELECT class_id FROM subjects WHERE assigned_teacher_id = t.id)
             OR c.id IN (SELECT class_id FROM teacher_class_assignments WHERE teacher_id = t.id)
           WHERE t.id IN (${placeholders})`,
          teacherIds
        );
        clsRows.forEach(c => {
          if (!classesMap[c.teacher_id]) classesMap[c.teacher_id] = [];
          classesMap[c.teacher_id].push(c);
        });
      }

      const enrichedRows = rows.map(t => ({
        ...t,
        assigned_subjects: subjectsMap[t.id] || [],
        assigned_classes: classesMap[t.id] || []
      }));

      return apiResponse.pagination(res, {
        message: 'Teachers list retrieved successfully.',
        items: enrichedRows,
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
        const assignedSubjects = memoryStore.subjects
          .filter(s => s.assigned_teacher_id === t.id)
          .map(s => {
            const cls = memoryStore.classes.find(c => c.id === s.class_id);
            return {
              ...s,
              class_name_en: cls ? cls.name_en : 'General',
              class_name_bn: cls ? cls.name_bn : 'সাধারণ'
            };
          });

        const assignedClasses = getTeacherClassesFromMemory(t.id);

        return {
          ...t,
          assigned_subjects: assignedSubjects,
          assigned_classes: assignedClasses,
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

      // Subjects taught by this teacher with class names
      const [subjects] = await pool.execute(
        `SELECT s.*, c.name_en as class_name_en, c.name_bn as class_name_bn, c.class_code
         FROM subjects s
         LEFT JOIN classes c ON s.class_id = c.id
         WHERE s.assigned_teacher_id = ?
         ORDER BY s.class_id, s.id`,
        [teacher.id]
      );

      // All classes associated with this teacher (class teacher OR subject teacher OR explicit assignment)
      const [classes] = await pool.execute(
        `SELECT DISTINCT c.*,
                CASE WHEN c.class_teacher_id = ? THEN 1 ELSE 0 END as is_class_teacher,
                CASE WHEN c.class_teacher_id = ? THEN 'class_teacher' ELSE 'subject_teacher' END as role
         FROM classes c
         LEFT JOIN subjects s ON s.class_id = c.id
         LEFT JOIN teacher_class_assignments tca ON tca.class_id = c.id
         WHERE c.class_teacher_id = ? 
            OR s.assigned_teacher_id = ?
            OR tca.teacher_id = ?
         ORDER BY c.id`,
        [teacher.id, teacher.id, teacher.id, teacher.id, teacher.id]
      );

      // Class schedules / routine slots
      const [schedules] = await pool.execute(
        `SELECT cs.*, c.name_en as class_name_en, c.name_bn as class_name_bn, s.name_en as subject_name_en, s.name_bn as subject_name_bn, s.subject_code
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

      // Performance stats
      const [perfRows] = await pool.execute(
        `SELECT 
          COUNT(a.id) as total_evaluations,
          AVG(CASE WHEN a.assessment_type = 'quiz' THEN (a.obtained_marks / a.max_marks) * 100 END) as avg_quiz_percentage,
          AVG(CASE WHEN a.assessment_type = 'exam' THEN (a.obtained_marks / a.max_marks) * 100 END) as avg_exam_percentage
         FROM student_assessments a
         WHERE a.teacher_id = ?`,
        [teacher.id]
      );

      // All classes in institution for quick assignment modal
      const [allClasses] = await pool.execute('SELECT id, name_en, name_bn, class_code, academic_year, class_teacher_id FROM classes WHERE status = "active" ORDER BY id');
      // All subjects in institution
      const [allSubjects] = await pool.execute('SELECT id, name_en, name_bn, subject_code, class_id, assigned_teacher_id FROM subjects WHERE status = "active" ORDER BY class_id, name_en');

      return apiResponse.success(res, {
        message: 'Teacher profile details retrieved.',
        data: {
          ...teacher,
          subjects,
          classes,
          schedules,
          certificates,
          disciplinary,
          allAvailableClasses: allClasses,
          allAvailableSubjects: allSubjects,
          performanceSummary: {
            total_evaluations: perfRows[0]?.total_evaluations || 0,
            avg_quiz_percentage: perfRows[0]?.avg_quiz_percentage ? Number(perfRows[0].avg_quiz_percentage).toFixed(1) : null,
            avg_exam_percentage: perfRows[0]?.avg_exam_percentage ? Number(perfRows[0].avg_exam_percentage).toFixed(1) : null
          }
        }
      });
    } else {
      const teacher = memoryStore.teachers.find(t => t.id === Number(id) || t.teacher_id === id);
      if (!teacher) {
        return apiResponse.error(res, { message: 'Teacher record not found.', statusCode: 404 });
      }

      const subjects = memoryStore.subjects
        .filter(s => s.assigned_teacher_id === teacher.id)
        .map(s => {
          const cls = memoryStore.classes.find(c => c.id === s.class_id);
          return {
            ...s,
            class_name_en: cls ? cls.name_en : 'General',
            class_name_bn: cls ? cls.name_bn : 'সাধারণ',
            class_code: cls ? cls.class_code : ''
          };
        });

      const classes = getTeacherClassesFromMemory(teacher.id);
      const schedules = memoryStore.classSchedules
        .filter(cs => cs.teacher_id === teacher.id)
        .map(cs => {
          const cls = memoryStore.classes.find(c => c.id === cs.class_id);
          const sub = memoryStore.subjects.find(s => s.id === cs.subject_id);
          return {
            ...cs,
            class_name_en: cls ? cls.name_en : '',
            class_name_bn: cls ? cls.name_bn : '',
            subject_name_en: sub ? sub.name_en : '',
            subject_name_bn: sub ? sub.name_bn : '',
            subject_code: sub ? sub.subject_code : ''
          };
        });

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

      const allClasses = memoryStore.classes.filter(c => c.status === 'active');
      const allSubjects = memoryStore.subjects.filter(s => s.status === 'active');

      return apiResponse.success(res, {
        message: 'Teacher profile details retrieved.',
        data: {
          ...teacher,
          subjects,
          classes,
          schedules,
          certificates,
          disciplinary,
          allAvailableClasses: allClasses,
          allAvailableSubjects: allSubjects,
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
      notes,
      class_ids,
      subject_ids,
      class_teacher_class_id
    } = req.body;

    if (!full_name_en || !full_name_bn || !phone || !address || !qualifications || !subject_specialization || !designation || !joining_date) {
      return apiResponse.error(res, {
        message: 'Please fill all mandatory teacher fields.',
        statusCode: 400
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

      const newTeacherId = result.insertId;

      // Assign subjects if passed
      if (subject_ids) {
        const subList = Array.isArray(subject_ids) ? subject_ids : String(subject_ids).split(',').map(Number);
        for (const subId of subList) {
          if (subId) {
            await pool.execute('UPDATE subjects SET assigned_teacher_id = ? WHERE id = ?', [newTeacherId, subId]);
          }
        }
      }

      // Assign classes if passed
      if (class_ids) {
        const clsList = Array.isArray(class_ids) ? class_ids : String(class_ids).split(',').map(Number);
        for (const clsId of clsList) {
          if (clsId) {
            await pool.execute(
              `INSERT INTO teacher_class_assignments (teacher_id, class_id, role, academic_year)
               VALUES (?, ?, 'subject_teacher', '2026')
               ON DUPLICATE KEY UPDATE role = VALUES(role)`,
              [newTeacherId, clsId]
            );
          }
        }
      }

      // Set class teacher if chosen
      if (class_teacher_class_id) {
        await pool.execute('UPDATE classes SET class_teacher_id = ? WHERE id = ?', [newTeacherId, Number(class_teacher_class_id)]);
        await pool.execute(
          `INSERT INTO teacher_class_assignments (teacher_id, class_id, role, academic_year)
           VALUES (?, ?, 'class_teacher', '2026')
           ON DUPLICATE KEY UPDATE role = 'class_teacher'`,
          [newTeacherId, Number(class_teacher_class_id)]
        );
      }

      await logAuditEvent({
        userId: req.user ? req.user.id : null,
        username: req.user ? req.user.username : 'system',
        action: 'CREATE',
        entityType: 'TEACHER',
        entityId: teacherIdCode,
        details: { full_name_en, designation, faculty_name, class_ids, subject_ids },
        ip: req.ip,
        userAgent: req.get('user-agent')
      });

      return apiResponse.success(res, {
        message: 'Teacher profile registered successfully.',
        data: { id: newTeacherId, teacher_id: teacherIdCode },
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

      // Handle subjects
      if (subject_ids) {
        const subList = Array.isArray(subject_ids) ? subject_ids : String(subject_ids).split(',').map(Number);
        subList.forEach(subId => {
          const s = memoryStore.subjects.find(sub => sub.id === Number(subId));
          if (s) s.assigned_teacher_id = newTeacher.id;
        });
      }

      // Handle classes
      if (class_ids) {
        const clsList = Array.isArray(class_ids) ? class_ids : String(class_ids).split(',').map(Number);
        if (!memoryStore.teacherClassAssignments) memoryStore.teacherClassAssignments = [];
        clsList.forEach(clsId => {
          memoryStore.teacherClassAssignments.push({
            id: memoryStore.teacherClassAssignments.length + 1,
            teacher_id: newTeacher.id,
            class_id: Number(clsId),
            role: 'subject_teacher',
            academic_year: '2026'
          });
        });
      }

      // Handle class teacher
      if (class_teacher_class_id) {
        const cls = memoryStore.classes.find(c => c.id === Number(class_teacher_class_id));
        if (cls) cls.class_teacher_id = newTeacher.id;
        if (!memoryStore.teacherClassAssignments) memoryStore.teacherClassAssignments = [];
        memoryStore.teacherClassAssignments.push({
          id: memoryStore.teacherClassAssignments.length + 1,
          teacher_id: newTeacher.id,
          class_id: Number(class_teacher_class_id),
          role: 'class_teacher',
          academic_year: '2026'
        });
      }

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
      notes,
      class_ids,
      subject_ids,
      class_teacher_class_id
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

      // If subject_ids were explicitly passed
      if (subject_ids !== undefined) {
        const subList = Array.isArray(subject_ids) ? subject_ids : String(subject_ids).split(',').map(Number);
        // Unassign old subjects not in new list
        await pool.execute('UPDATE subjects SET assigned_teacher_id = NULL WHERE assigned_teacher_id = ?', [Number(id)]);
        for (const subId of subList) {
          if (subId) {
            await pool.execute('UPDATE subjects SET assigned_teacher_id = ? WHERE id = ?', [Number(id), subId]);
          }
        }
      }

      // If class_ids passed
      if (class_ids !== undefined) {
        const clsList = Array.isArray(class_ids) ? class_ids : String(class_ids).split(',').map(Number);
        await pool.execute('DELETE FROM teacher_class_assignments WHERE teacher_id = ?', [Number(id)]);
        for (const clsId of clsList) {
          if (clsId) {
            const isCT = Number(class_teacher_class_id) === Number(clsId);
            await pool.execute(
              `INSERT INTO teacher_class_assignments (teacher_id, class_id, role, academic_year)
               VALUES (?, ?, ?, '2026')`,
              [Number(id), clsId, isCT ? 'class_teacher' : 'subject_teacher']
            );
          }
        }
      }

      // If class_teacher_class_id passed
      if (class_teacher_class_id !== undefined) {
        if (class_teacher_class_id) {
          await pool.execute('UPDATE classes SET class_teacher_id = ? WHERE id = ?', [Number(id), Number(class_teacher_class_id)]);
        }
      }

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

      if (subject_ids !== undefined) {
        const subList = Array.isArray(subject_ids) ? subject_ids : String(subject_ids).split(',').map(Number);
        // Clear previous assignments for this teacher
        memoryStore.subjects.forEach(s => {
          if (s.assigned_teacher_id === Number(id)) s.assigned_teacher_id = null;
        });
        subList.forEach(subId => {
          const s = memoryStore.subjects.find(sub => sub.id === Number(subId));
          if (s) s.assigned_teacher_id = Number(id);
        });
      }

      if (class_ids !== undefined) {
        const clsList = Array.isArray(class_ids) ? class_ids : String(class_ids).split(',').map(Number);
        if (!memoryStore.teacherClassAssignments) memoryStore.teacherClassAssignments = [];
        memoryStore.teacherClassAssignments = memoryStore.teacherClassAssignments.filter(tca => tca.teacher_id !== Number(id));
        clsList.forEach(clsId => {
          const isCT = Number(class_teacher_class_id) === Number(clsId);
          memoryStore.teacherClassAssignments.push({
            id: memoryStore.teacherClassAssignments.length + 1,
            teacher_id: Number(id),
            class_id: Number(clsId),
            role: isCT ? 'class_teacher' : 'subject_teacher',
            academic_year: '2026'
          });
        });
      }

      if (class_teacher_class_id !== undefined) {
        if (class_teacher_class_id) {
          const c = memoryStore.classes.find(cls => cls.id === Number(class_teacher_class_id));
          if (c) c.class_teacher_id = Number(id);
        }
      }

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

// ========================================================
// DIRECT ASSIGNMENT ACTIONS (Multiple Classes & Subjects)
// ========================================================

export const assignTeacherSubject = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { subject_id } = req.body;

    if (!subject_id) {
      return apiResponse.error(res, { message: 'subject_id is required', statusCode: 400 });
    }

    if (isDbConnected && pool) {
      // Update subject's assigned teacher
      await pool.execute('UPDATE subjects SET assigned_teacher_id = ? WHERE id = ?', [Number(id), Number(subject_id)]);
      
      // Also get the subject's class_id and auto-link teacher to class
      const [subs] = await pool.execute('SELECT class_id FROM subjects WHERE id = ?', [Number(subject_id)]);
      if (subs && subs.length > 0 && subs[0].class_id) {
        await pool.execute(
          `INSERT INTO teacher_class_assignments (teacher_id, class_id, role, academic_year)
           VALUES (?, ?, 'subject_teacher', '2026')
           ON DUPLICATE KEY UPDATE role = role`,
          [Number(id), subs[0].class_id]
        );
      }
    } else {
      const s = memoryStore.subjects.find(sub => sub.id === Number(subject_id));
      if (!s) return apiResponse.error(res, { message: 'Subject not found.', statusCode: 404 });
      s.assigned_teacher_id = Number(id);

      if (s.class_id) {
        if (!memoryStore.teacherClassAssignments) memoryStore.teacherClassAssignments = [];
        const exists = memoryStore.teacherClassAssignments.find(tca => tca.teacher_id === Number(id) && tca.class_id === s.class_id);
        if (!exists) {
          memoryStore.teacherClassAssignments.push({
            id: memoryStore.teacherClassAssignments.length + 1,
            teacher_id: Number(id),
            class_id: s.class_id,
            role: 'subject_teacher',
            academic_year: '2026'
          });
        }
      }
    }

    await logAuditEvent({
      userId: req.user ? req.user.id : null,
      username: req.user ? req.user.username : 'system',
      action: 'ASSIGN_SUBJECT',
      entityType: 'TEACHER',
      entityId: String(id),
      details: { subject_id },
      ip: req.ip,
      userAgent: req.get('user-agent')
    });

    return apiResponse.success(res, { message: 'Subject successfully assigned to teacher.' });
  } catch (error) {
    next(error);
  }
};

export const unassignTeacherSubject = async (req, res, next) => {
  try {
    const { id, subjectId } = req.params;

    if (isDbConnected && pool) {
      await pool.execute('UPDATE subjects SET assigned_teacher_id = NULL WHERE id = ? AND assigned_teacher_id = ?', [Number(subjectId), Number(id)]);
    } else {
      const s = memoryStore.subjects.find(sub => sub.id === Number(subjectId) && sub.assigned_teacher_id === Number(id));
      if (s) {
        s.assigned_teacher_id = null;
      }
    }

    await logAuditEvent({
      userId: req.user ? req.user.id : null,
      username: req.user ? req.user.username : 'system',
      action: 'UNASSIGN_SUBJECT',
      entityType: 'TEACHER',
      entityId: String(id),
      details: { subjectId },
      ip: req.ip,
      userAgent: req.get('user-agent')
    });

    return apiResponse.success(res, { message: 'Subject unassigned successfully.' });
  } catch (error) {
    next(error);
  }
};

export const assignTeacherClass = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { class_id, is_class_teacher = false, role = 'subject_teacher' } = req.body;

    if (!class_id) {
      return apiResponse.error(res, { message: 'class_id is required', statusCode: 400 });
    }

    const assignedRole = is_class_teacher ? 'class_teacher' : role;

    if (isDbConnected && pool) {
      if (is_class_teacher) {
        await pool.execute('UPDATE classes SET class_teacher_id = ? WHERE id = ?', [Number(id), Number(class_id)]);
      }
      await pool.execute(
        `INSERT INTO teacher_class_assignments (teacher_id, class_id, role, academic_year)
         VALUES (?, ?, ?, '2026')
         ON DUPLICATE KEY UPDATE role = VALUES(role)`,
        [Number(id), Number(class_id), assignedRole]
      );
    } else {
      if (is_class_teacher) {
        const c = memoryStore.classes.find(cls => cls.id === Number(class_id));
        if (c) c.class_teacher_id = Number(id);
      }
      if (!memoryStore.teacherClassAssignments) memoryStore.teacherClassAssignments = [];
      const existing = memoryStore.teacherClassAssignments.find(tca => tca.teacher_id === Number(id) && tca.class_id === Number(class_id));
      if (existing) {
        existing.role = assignedRole;
      } else {
        memoryStore.teacherClassAssignments.push({
          id: memoryStore.teacherClassAssignments.length + 1,
          teacher_id: Number(id),
          class_id: Number(class_id),
          role: assignedRole,
          academic_year: '2026'
        });
      }
    }

    await logAuditEvent({
      userId: req.user ? req.user.id : null,
      username: req.user ? req.user.username : 'system',
      action: 'ASSIGN_CLASS',
      entityType: 'TEACHER',
      entityId: String(id),
      details: { class_id, role: assignedRole },
      ip: req.ip,
      userAgent: req.get('user-agent')
    });

    return apiResponse.success(res, { message: 'Class assigned to teacher successfully.' });
  } catch (error) {
    next(error);
  }
};

export const unassignTeacherClass = async (req, res, next) => {
  try {
    const { id, classId } = req.params;

    if (isDbConnected && pool) {
      await pool.execute('UPDATE classes SET class_teacher_id = NULL WHERE id = ? AND class_teacher_id = ?', [Number(classId), Number(id)]);
      await pool.execute('DELETE FROM teacher_class_assignments WHERE teacher_id = ? AND class_id = ?', [Number(id), Number(classId)]);
    } else {
      const c = memoryStore.classes.find(cls => cls.id === Number(classId) && cls.class_teacher_id === Number(id));
      if (c) c.class_teacher_id = null;

      if (memoryStore.teacherClassAssignments) {
        memoryStore.teacherClassAssignments = memoryStore.teacherClassAssignments.filter(
          tca => !(tca.teacher_id === Number(id) && tca.class_id === Number(classId))
        );
      }
    }

    await logAuditEvent({
      userId: req.user ? req.user.id : null,
      username: req.user ? req.user.username : 'system',
      action: 'UNASSIGN_CLASS',
      entityType: 'TEACHER',
      entityId: String(id),
      details: { classId },
      ip: req.ip,
      userAgent: req.get('user-agent')
    });

    return apiResponse.success(res, { message: 'Class unassigned successfully.' });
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

// Add certificate to teacher directly from teacher profile
export const addTeacherCertificateDirect = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, issuing_authority, issue_date, certificate_type, notes } = req.body;

    if (!title || !issue_date) {
      return apiResponse.error(res, { message: 'Certificate title and issue date are required.', statusCode: 400 });
    }

    const fileUrl = req.file ? `/uploads/certificates/${req.file.filename}` : null;

    if (isDbConnected && pool) {
      const [result] = await pool.execute(
        `INSERT INTO teacher_certificates (teacher_id, title, issuing_authority, issue_date, certificate_type, file_url, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [Number(id), title, issuing_authority || 'Madrasah Board', issue_date, certificate_type || 'Sanad / Ijazah', fileUrl, notes || null]
      );
      return apiResponse.success(res, {
        message: 'Certificate registered successfully.',
        data: { id: result.insertId, title, file_url: fileUrl },
        statusCode: 201
      });
    } else {
      const newCert = {
        id: memoryStore.teacherCertificates.length + 1,
        teacher_id: Number(id),
        title,
        issuing_authority: issuing_authority || 'Madrasah Board',
        issue_date,
        certificate_type: certificate_type || 'Sanad / Ijazah',
        file_url: fileUrl,
        notes: notes || null
      };
      memoryStore.teacherCertificates.unshift(newCert);
      return apiResponse.success(res, {
        message: 'Certificate registered successfully.',
        data: newCert,
        statusCode: 201
      });
    }
  } catch (error) {
    next(error);
  }
};

// Add disciplinary action to teacher directly from teacher profile
export const addTeacherDisciplinaryDirect = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { action_taken, incident_description, action_date, status = 'active', remarks } = req.body;

    if (!action_taken || !incident_description || !action_date) {
      return apiResponse.error(res, { message: 'Action taken, incident description, and date are required.', statusCode: 400 });
    }

    if (isDbConnected && pool) {
      const [result] = await pool.execute(
        `INSERT INTO teacher_disciplinary_actions (teacher_id, action_taken, incident_description, action_date, status, remarks)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [Number(id), action_taken, incident_description, action_date, status, remarks || null]
      );
      return apiResponse.success(res, {
        message: 'Disciplinary record logged successfully.',
        data: { id: result.insertId },
        statusCode: 201
      });
    } else {
      const newDisc = {
        id: memoryStore.teacherDisciplinaryActions.length + 1,
        teacher_id: Number(id),
        action_taken,
        incident_description,
        action_date,
        status,
        remarks: remarks || null
      };
      memoryStore.teacherDisciplinaryActions.unshift(newDisc);
      return apiResponse.success(res, {
        message: 'Disciplinary record logged successfully.',
        data: newDisc,
        statusCode: 201
      });
    }
  } catch (error) {
    next(error);
  }
};
