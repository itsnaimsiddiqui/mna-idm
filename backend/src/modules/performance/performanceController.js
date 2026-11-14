import { pool, isDbConnected, memoryStore } from '../../config/db.js';
import { apiResponse } from '../../utils/apiResponse.js';
import { logAuditEvent } from '../audit/auditService.js';

// ==========================================
// STUDENT ASSESSMENTS (QUIZZES & EXAMS)
// ==========================================
export const getStudentAssessments = async (req, res, next) => {
  try {
    const { student_id, class_id, subject_id, term, assessment_type, academic_year = '2026' } = req.query;

    if (isDbConnected && pool) {
      let where = 'WHERE 1=1';
      const params = [];

      if (student_id) {
        where += ' AND a.student_id = ?';
        params.push(Number(student_id));
      }
      if (class_id) {
        where += ' AND a.class_id = ?';
        params.push(Number(class_id));
      }
      if (subject_id) {
        where += ' AND a.subject_id = ?';
        params.push(Number(subject_id));
      }
      if (term) {
        where += ' AND a.term = ?';
        params.push(term);
      }
      if (assessment_type) {
        where += ' AND a.assessment_type = ?';
        params.push(assessment_type);
      }
      if (academic_year) {
        where += ' AND a.academic_year = ?';
        params.push(academic_year);
      }

      const sql = `
        SELECT 
          a.*,
          s.student_id as student_code,
          s.full_name_en as student_name_en,
          s.full_name_bn as student_name_bn,
          c.name_en as class_name_en,
          sub.name_en as subject_name_en,
          sub.name_bn as subject_name_bn,
          t.full_name_en as teacher_name_en
        FROM student_assessments a
        JOIN students s ON a.student_id = s.id
        JOIN classes c ON a.class_id = c.id
        JOIN subjects sub ON a.subject_id = sub.id
        LEFT JOIN teachers t ON a.teacher_id = t.id
        ${where}
        ORDER BY a.assessment_date DESC, a.id DESC
      `;

      const [rows] = await pool.execute(sql, params);
      return apiResponse.success(res, { data: rows });
    } else {
      let filtered = [...memoryStore.studentAssessments];

      if (student_id) filtered = filtered.filter(a => a.student_id === Number(student_id));
      if (class_id) filtered = filtered.filter(a => a.class_id === Number(class_id));
      if (subject_id) filtered = filtered.filter(a => a.subject_id === Number(subject_id));
      if (term) filtered = filtered.filter(a => a.term === term);
      if (assessment_type) filtered = filtered.filter(a => a.assessment_type === assessment_type);
      if (academic_year) filtered = filtered.filter(a => a.academic_year === academic_year);

      const enriched = filtered.map(a => {
        const student = memoryStore.students.find(s => s.id === a.student_id);
        const cls = memoryStore.classes.find(c => c.id === a.class_id);
        const sub = memoryStore.subjects.find(sb => sb.id === a.subject_id);
        const tch = memoryStore.teachers.find(t => t.id === a.teacher_id);
        return {
          ...a,
          student_code: student ? student.student_id : null,
          student_name_en: student ? student.full_name_en : null,
          student_name_bn: student ? student.full_name_bn : null,
          class_name_en: cls ? cls.name_en : null,
          subject_name_en: sub ? sub.name_en : null,
          subject_name_bn: sub ? sub.name_bn : null,
          teacher_name_en: tch ? tch.full_name_en : null
        };
      });

      return apiResponse.success(res, { data: enriched });
    }
  } catch (error) {
    next(error);
  }
};

export const addStudentAssessment = async (req, res, next) => {
  try {
    const {
      student_id,
      class_id,
      subject_id,
      teacher_id,
      term,
      assessment_type,
      academic_year = '2026',
      assessment_name,
      max_marks = 100,
      obtained_marks,
      grade,
      assessment_date,
      remarks
    } = req.body;

    if (!student_id || !class_id || !subject_id || !term || !assessment_type || !assessment_name || obtained_marks === undefined || !assessment_date) {
      return apiResponse.error(res, {
        message: 'All core assessment fields (Student, Class, Subject, Term, Type, Assessment Name, Obtained Marks, Date) are required.',
        statusCode: 422
      });
    }

    // Auto-calculate grade if not explicitly supplied
    let computedGrade = grade;
    if (!computedGrade && max_marks > 0) {
      const percentage = (Number(obtained_marks) / Number(max_marks)) * 100;
      if (percentage >= 80) computedGrade = 'A+';
      else if (percentage >= 70) computedGrade = 'A';
      else if (percentage >= 60) computedGrade = 'A-';
      else if (percentage >= 50) computedGrade = 'B';
      else if (percentage >= 40) computedGrade = 'C';
      else if (percentage >= 33) computedGrade = 'D';
      else computedGrade = 'F';
    }

    if (isDbConnected && pool) {
      const [result] = await pool.execute(
        `INSERT INTO student_assessments (
          student_id, class_id, subject_id, teacher_id, term, assessment_type,
          academic_year, assessment_name, max_marks, obtained_marks, grade,
          assessment_date, remarks
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          Number(student_id),
          Number(class_id),
          Number(subject_id),
          teacher_id ? Number(teacher_id) : null,
          term,
          assessment_type,
          academic_year,
          assessment_name,
          Number(max_marks),
          Number(obtained_marks),
          computedGrade,
          assessment_date,
          remarks || null
        ]
      );

      return apiResponse.success(res, {
        message: 'Student score recorded successfully.',
        data: { id: result.insertId, grade: computedGrade },
        statusCode: 201
      });
    } else {
      const newAssessment = {
        id: memoryStore.studentAssessments.length + 1,
        student_id: Number(student_id),
        class_id: Number(class_id),
        subject_id: Number(subject_id),
        teacher_id: teacher_id ? Number(teacher_id) : null,
        term,
        assessment_type,
        academic_year,
        assessment_name,
        max_marks: Number(max_marks),
        obtained_marks: Number(obtained_marks),
        grade: computedGrade,
        assessment_date,
        remarks: remarks || null,
        created_at: new Date().toISOString()
      };

      memoryStore.studentAssessments.unshift(newAssessment);

      return apiResponse.success(res, {
        message: 'Student score recorded successfully.',
        data: newAssessment,
        statusCode: 201
      });
    }
  } catch (error) {
    next(error);
  }
};

// ==========================================
// STUDENT CERTIFICATES
// ==========================================
export const addStudentCertificate = async (req, res, next) => {
  try {
    const { student_id, title, certificate_type, issue_date, issuing_authority, notes } = req.body;

    if (!student_id || !title || !req.file) {
      return apiResponse.error(res, {
        message: 'Student ID, certificate title, and certificate document attachment are required.',
        statusCode: 422
      });
    }

    const fileUrl = `/uploads/certificates/${req.file.filename}`;
    const fileName = req.file.originalname;
    const fileSize = req.file.size;

    if (isDbConnected && pool) {
      const [result] = await pool.execute(
        `INSERT INTO student_certificates (
          student_id, title, certificate_type, issue_date, issuing_authority,
          file_url, file_name, file_size, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [Number(student_id), title, certificate_type || null, issue_date || null, issuing_authority || null, fileUrl, fileName, fileSize, notes || null]
      );

      return apiResponse.success(res, {
        message: 'Student certificate uploaded successfully.',
        data: { id: result.insertId, file_url: fileUrl },
        statusCode: 201
      });
    } else {
      const newCert = {
        id: memoryStore.studentCertificates.length + 1,
        student_id: Number(student_id),
        title,
        certificate_type: certificate_type || null,
        issue_date: issue_date || null,
        issuing_authority: issuing_authority || null,
        file_url: fileUrl,
        file_name: fileName,
        file_size: fileSize,
        notes: notes || null,
        created_at: new Date().toISOString()
      };

      memoryStore.studentCertificates.unshift(newCert);

      return apiResponse.success(res, {
        message: 'Student certificate uploaded successfully.',
        data: newCert,
        statusCode: 201
      });
    }
  } catch (error) {
    next(error);
  }
};

// ==========================================
// STUDENT DISCIPLINARY ACTIONS
// ==========================================
export const addStudentDisciplinary = async (req, res, next) => {
  try {
    const { student_id, action_date, incident_description, action_taken, action_taken_by, notes } = req.body;

    if (!student_id || !action_date || !incident_description || !action_taken || !action_taken_by) {
      return apiResponse.error(res, {
        message: 'Student ID, action date, incident description, action taken, and authorized reporter name are required.',
        statusCode: 422
      });
    }

    if (isDbConnected && pool) {
      const [result] = await pool.execute(
        `INSERT INTO student_disciplinary_actions (
          student_id, action_date, incident_description, action_taken,
          punishment_status, action_taken_by, notes
        ) VALUES (?, ?, ?, ?, 'resolved', ?, ?)`,
        [Number(student_id), action_date, incident_description, action_taken, action_taken_by, notes || null]
      );

      return apiResponse.success(res, {
        message: 'Disciplinary action recorded.',
        data: { id: result.insertId },
        statusCode: 201
      });
    } else {
      const newDisc = {
        id: memoryStore.studentDisciplinaryActions.length + 1,
        student_id: Number(student_id),
        action_date,
        incident_description,
        action_taken,
        punishment_status: 'resolved',
        action_taken_by,
        notes: notes || null,
        created_at: new Date().toISOString()
      };

      memoryStore.studentDisciplinaryActions.unshift(newDisc);

      return apiResponse.success(res, {
        message: 'Disciplinary action recorded.',
        data: newDisc,
        statusCode: 201
      });
    }
  } catch (error) {
    next(error);
  }
};

// ==========================================
// TEACHER CERTIFICATES & DISCIPLINARY
// ==========================================
export const addTeacherCertificate = async (req, res, next) => {
  try {
    const { teacher_id, title, certificate_type, issue_date, issuing_authority, notes } = req.body;

    if (!teacher_id || !title || !req.file) {
      return apiResponse.error(res, {
        message: 'Teacher ID, certificate title, and certificate document attachment are required.',
        statusCode: 422
      });
    }

    const fileUrl = `/uploads/certificates/${req.file.filename}`;
    const fileName = req.file.originalname;
    const fileSize = req.file.size;

    if (isDbConnected && pool) {
      const [result] = await pool.execute(
        `INSERT INTO teacher_certificates (
          teacher_id, title, certificate_type, issue_date, issuing_authority,
          file_url, file_name, file_size, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [Number(teacher_id), title, certificate_type || null, issue_date || null, issuing_authority || null, fileUrl, fileName, fileSize, notes || null]
      );

      return apiResponse.success(res, {
        message: 'Teacher certificate recorded successfully.',
        data: { id: result.insertId, file_url: fileUrl },
        statusCode: 201
      });
    } else {
      const newCert = {
        id: memoryStore.teacherCertificates.length + 1,
        teacher_id: Number(teacher_id),
        title,
        certificate_type: certificate_type || null,
        issue_date: issue_date || null,
        issuing_authority: issuing_authority || null,
        file_url: fileUrl,
        file_name: fileName,
        file_size: fileSize,
        notes: notes || null,
        created_at: new Date().toISOString()
      };

      memoryStore.teacherCertificates.unshift(newCert);

      return apiResponse.success(res, {
        message: 'Teacher certificate recorded successfully.',
        data: newCert,
        statusCode: 201
      });
    }
  } catch (error) {
    next(error);
  }
};

export const addTeacherDisciplinary = async (req, res, next) => {
  try {
    const { teacher_id, action_date, incident_description, action_taken, action_taken_by, notes } = req.body;

    if (!teacher_id || !action_date || !incident_description || !action_taken || !action_taken_by) {
      return apiResponse.error(res, {
        message: 'Teacher ID, action date, incident description, action taken, and authorized authority are required.',
        statusCode: 422
      });
    }

    if (isDbConnected && pool) {
      const [result] = await pool.execute(
        `INSERT INTO teacher_disciplinary_actions (
          teacher_id, action_date, incident_description, action_taken,
          action_taken_by, notes
        ) VALUES (?, ?, ?, ?, ?, ?)`,
        [Number(teacher_id), action_date, incident_description, action_taken, action_taken_by, notes || null]
      );

      return apiResponse.success(res, {
        message: 'Teacher disciplinary action recorded.',
        data: { id: result.insertId },
        statusCode: 201
      });
    } else {
      const newDisc = {
        id: memoryStore.teacherDisciplinaryActions.length + 1,
        teacher_id: Number(teacher_id),
        action_date,
        incident_description,
        action_taken,
        action_taken_by,
        notes: notes || null,
        created_at: new Date().toISOString()
      };

      memoryStore.teacherDisciplinaryActions.unshift(newDisc);

      return apiResponse.success(res, {
        message: 'Teacher disciplinary action recorded.',
        data: newDisc,
        statusCode: 201
      });
    }
  } catch (error) {
    next(error);
  }
};

export const getTeacherPerformanceOverview = async (req, res, next) => {
  try {
    const { teacher_id } = req.params;

    if (isDbConnected && pool) {
      const [teacherRows] = await pool.execute('SELECT * FROM teachers WHERE id = ?', [Number(teacher_id)]);
      if (!teacherRows.length) return apiResponse.error(res, { message: 'Teacher not found.', statusCode: 404 });
      const teacher = teacherRows[0];

      const [certificates] = await pool.execute('SELECT * FROM teacher_certificates WHERE teacher_id = ?', [teacher.id]);
      const [disciplinary] = await pool.execute('SELECT * FROM teacher_disciplinary_actions WHERE teacher_id = ?', [teacher.id]);
      
      const [quizStats] = await pool.execute(
        `SELECT COUNT(*) as count, AVG((obtained_marks/max_marks)*100) as avg_score
         FROM student_assessments WHERE teacher_id = ? AND assessment_type = 'quiz'`,
        [teacher.id]
      );

      const [examStats] = await pool.execute(
        `SELECT COUNT(*) as count, AVG((obtained_marks/max_marks)*100) as avg_score
         FROM student_assessments WHERE teacher_id = ? AND assessment_type = 'exam'`,
        [teacher.id]
      );

      return apiResponse.success(res, {
        data: {
          teacher,
          certificates,
          disciplinary,
          quizPerformance: quizStats[0],
          examPerformance: examStats[0]
        }
      });
    } else {
      const teacher = memoryStore.teachers.find(t => t.id === Number(teacher_id));
      if (!teacher) return apiResponse.error(res, { message: 'Teacher not found.', statusCode: 404 });

      const certificates = memoryStore.teacherCertificates.filter(c => c.teacher_id === teacher.id);
      const disciplinary = memoryStore.teacherDisciplinaryActions.filter(d => d.teacher_id === teacher.id);

      const teacherAssessments = memoryStore.studentAssessments.filter(a => a.teacher_id === teacher.id);
      const quizzes = teacherAssessments.filter(a => a.assessment_type === 'quiz');
      const exams = teacherAssessments.filter(a => a.assessment_type === 'exam');

      const avgQuiz = quizzes.length > 0
        ? Number((quizzes.reduce((acc, curr) => acc + (curr.obtained_marks / curr.max_marks) * 100, 0) / quizzes.length).toFixed(1))
        : null;

      const avgExam = exams.length > 0
        ? Number((exams.reduce((acc, curr) => acc + (curr.obtained_marks / curr.max_marks) * 100, 0) / exams.length).toFixed(1))
        : null;

      return apiResponse.success(res, {
        data: {
          teacher,
          certificates,
          disciplinary,
          quizPerformance: { count: quizzes.length, avg_score: avgQuiz },
          examPerformance: { count: exams.length, avg_score: avgExam }
        }
      });
    }
  } catch (error) {
    next(error);
  }
};
