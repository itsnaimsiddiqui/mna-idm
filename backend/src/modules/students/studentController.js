import { pool, isDbConnected, memoryStore } from '../../config/db.js';
import { apiResponse } from '../../utils/apiResponse.js';
import { generateStudentId, generateFamilyId } from '../../utils/idGenerator.js';
import { logAuditEvent } from '../audit/auditService.js';

export const getStudents = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      search = '',
      class_id,
      status,
      family_id,
      gender
    } = req.query;

    const offset = (Number(page) - 1) * Number(limit);

    if (isDbConnected && pool) {
      let whereClause = 'WHERE 1=1';
      const params = [];

      if (search) {
        whereClause += ` AND (
          s.student_id LIKE ? OR 
          s.full_name_en LIKE ? OR 
          s.full_name_bn LIKE ? OR 
          s.present_address LIKE ?
        )`;
        const searchPattern = `%${search}%`;
        params.push(searchPattern, searchPattern, searchPattern, searchPattern);
      }

      if (class_id) {
        whereClause += ' AND s.current_class_id = ?';
        params.push(Number(class_id));
      }

      if (status) {
        whereClause += ' AND s.current_status = ?';
        params.push(status);
      }

      if (family_id) {
        whereClause += ' AND s.family_id = ?';
        params.push(Number(family_id));
      }

      if (gender) {
        whereClause += ' AND s.gender = ?';
        params.push(gender);
      }

      const countSql = `
        SELECT COUNT(*) as total 
        FROM students s 
        ${whereClause}
      `;
      const [countResult] = await pool.execute(countSql, params);
      const total = countResult[0].total;

      const dataSql = `
        SELECT 
          s.*,
          c.name_en as class_name_en,
          c.name_bn as class_name_bn,
          c.class_code,
          f.family_code,
          f.family_name
        FROM students s
        LEFT JOIN classes c ON s.current_class_id = c.id
        LEFT JOIN families f ON s.family_id = f.id
        ${whereClause}
        ORDER BY s.id DESC
        LIMIT ? OFFSET ?
      `;

      const [rows] = await pool.execute(dataSql, [...params, Number(limit), Number(offset)]);

      return apiResponse.pagination(res, {
        message: 'Students list retrieved successfully.',
        items: rows,
        page,
        limit,
        total
      });
    } else {
      // In-Memory store handler
      let filtered = [...memoryStore.students];

      if (search) {
        const sLower = search.toLowerCase();
        filtered = filtered.filter(s =>
          s.student_id.toLowerCase().includes(sLower) ||
          s.full_name_en.toLowerCase().includes(sLower) ||
          s.full_name_bn.includes(search) ||
          s.present_address.toLowerCase().includes(sLower)
        );
      }

      if (class_id) {
        filtered = filtered.filter(s => s.current_class_id === Number(class_id));
      }

      if (status) {
        filtered = filtered.filter(s => s.current_status === status);
      }

      if (family_id) {
        filtered = filtered.filter(s => s.family_id === Number(family_id));
      }

      if (gender) {
        filtered = filtered.filter(s => s.gender === gender);
      }

      const total = filtered.length;
      const paginated = filtered.slice(offset, offset + Number(limit));

      // Enrich with class and family details
      const enriched = paginated.map(s => {
        const c = memoryStore.classes.find(cls => cls.id === s.current_class_id);
        const f = memoryStore.families.find(fam => fam.id === s.family_id);
        const guardians = memoryStore.studentGuardians
          .filter(sg => sg.student_id === s.id)
          .map(sg => {
            const g = memoryStore.guardians.find(grd => grd.id === sg.guardian_id);
            return g ? { ...g, is_primary: sg.is_primary, is_emergency: sg.is_emergency } : null;
          })
          .filter(Boolean);

        return {
          ...s,
          class_name_en: c ? c.name_en : null,
          class_name_bn: c ? c.name_bn : null,
          class_code: c ? c.class_code : null,
          family_code: f ? f.family_code : null,
          family_name: f ? f.family_name : null,
          guardians
        };
      });

      return apiResponse.pagination(res, {
        message: 'Students list retrieved successfully.',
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

export const getStudentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (isDbConnected && pool) {
      const [rows] = await pool.execute(
        `SELECT 
          s.*,
          c.name_en as class_name_en,
          c.name_bn as class_name_bn,
          c.class_code,
          c.classroom,
          f.family_code,
          f.family_name
        FROM students s
        LEFT JOIN classes c ON s.current_class_id = c.id
        LEFT JOIN families f ON s.family_id = f.id
        WHERE s.id = ? OR s.student_id = ?`,
        [id, id]
      );

      if (!rows || rows.length === 0) {
        return apiResponse.error(res, { message: 'Student record not found.', statusCode: 404 });
      }

      const student = rows[0];

      // Fetch linked guardians
      const [guardians] = await pool.execute(
        `SELECT g.*, sg.is_primary, sg.is_emergency
         FROM guardians g
         JOIN student_guardians sg ON g.id = sg.guardian_id
         WHERE sg.student_id = ?`,
        [student.id]
      );

      // Fetch sibling students if family_id exists
      let siblings = [];
      if (student.family_id) {
        const [sibRows] = await pool.execute(
          `SELECT id, student_id, full_name_en, full_name_bn, current_status, current_class_id
           FROM students 
           WHERE family_id = ? AND id != ?`,
          [student.family_id, student.id]
        );
        siblings = sibRows;
      }

      // Fetch assessments
      const [assessments] = await pool.execute(
        `SELECT a.*, s.name_en as subject_name_en, s.name_bn as subject_name_bn
         FROM student_assessments a
         JOIN subjects s ON a.subject_id = s.id
         WHERE a.student_id = ?
         ORDER BY a.assessment_date DESC`,
        [student.id]
      );

      // Fetch certificates
      const [certificates] = await pool.execute(
        'SELECT * FROM student_certificates WHERE student_id = ? ORDER BY id DESC',
        [student.id]
      );

      // Fetch disciplinary actions
      const [disciplinary] = await pool.execute(
        'SELECT * FROM student_disciplinary_actions WHERE student_id = ? ORDER BY action_date DESC',
        [student.id]
      );

      return apiResponse.success(res, {
        message: 'Student profile details retrieved.',
        data: {
          ...student,
          guardians,
          siblings,
          assessments,
          certificates,
          disciplinary
        }
      });
    } else {
      const student = memoryStore.students.find(s => s.id === Number(id) || s.student_id === id);
      if (!student) {
        return apiResponse.error(res, { message: 'Student record not found.', statusCode: 404 });
      }

      const c = memoryStore.classes.find(cls => cls.id === student.current_class_id);
      const f = memoryStore.families.find(fam => fam.id === student.family_id);

      const guardians = memoryStore.studentGuardians
        .filter(sg => sg.student_id === student.id)
        .map(sg => {
          const g = memoryStore.guardians.find(grd => grd.id === sg.guardian_id);
          return g ? { ...g, is_primary: sg.is_primary, is_emergency: sg.is_emergency } : null;
        })
        .filter(Boolean);

      const siblings = student.family_id
        ? memoryStore.students.filter(s => s.family_id === student.family_id && s.id !== student.id)
        : [];

      const assessments = memoryStore.studentAssessments
        .filter(a => a.student_id === student.id)
        .map(a => {
          const sub = memoryStore.subjects.find(s => s.id === a.subject_id);
          return {
            ...a,
            subject_name_en: sub ? sub.name_en : '',
            subject_name_bn: sub ? sub.name_bn : ''
          };
        });

      const certificates = memoryStore.studentCertificates.filter(cert => cert.student_id === student.id);
      const disciplinary = memoryStore.studentDisciplinaryActions.filter(d => d.student_id === student.id);

      return apiResponse.success(res, {
        message: 'Student profile details retrieved.',
        data: {
          ...student,
          class_name_en: c ? c.name_en : null,
          class_name_bn: c ? c.name_bn : null,
          class_code: c ? c.class_code : null,
          classroom: c ? c.classroom : null,
          family_code: f ? f.family_code : null,
          family_name: f ? f.family_name : null,
          guardians,
          siblings,
          assessments,
          certificates,
          disciplinary
        }
      });
    }
  } catch (error) {
    next(error);
  }
};

export const createStudent = async (req, res, next) => {
  try {
    const {
      full_name_en,
      full_name_bn,
      date_of_birth,
      gender,
      admission_date,
      current_class_id,
      present_address,
      permanent_address,
      blood_group,
      notes,
      family_id,
      new_family_name,
      guardian // Primary guardian object
    } = req.body;

    if (!full_name_en || !full_name_bn || !date_of_birth || !gender || !admission_date || !present_address) {
      return apiResponse.error(res, {
        message: 'Required fields missing: English name, Bangla name, date of birth, gender, admission date, and present address are mandatory.',
        statusCode: 422
      });
    }

    const currentYear = new Date().getFullYear();

    if (isDbConnected && pool) {
      // Determine next student ID
      const [countRows] = await pool.execute('SELECT COUNT(*) as cnt FROM students');
      const nextSeq = countRows[0].cnt + 1;
      const studentIdCode = generateStudentId(currentYear, nextSeq);

      let effectiveFamilyId = family_id ? Number(family_id) : null;

      // Create new family if requested
      if (!effectiveFamilyId && new_family_name) {
        const [fCount] = await pool.execute('SELECT COUNT(*) as cnt FROM families');
        const familyCode = generateFamilyId(fCount[0].cnt + 1);
        const [famResult] = await pool.execute(
          'INSERT INTO families (family_code, family_name, notes) VALUES (?, ?, ?)',
          [familyCode, new_family_name, `Created with student ${studentIdCode}`]
        );
        effectiveFamilyId = famResult.insertId;
      }

      const photoUrl = req.file ? `/uploads/photos/${req.file.filename}` : null;

      const [insertResult] = await pool.execute(
        `INSERT INTO students (
          student_id, family_id, full_name_en, full_name_bn, photo_url,
          date_of_birth, gender, admission_date, current_status, current_class_id,
          present_address, permanent_address, blood_group, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?)`,
        [
          studentIdCode,
          effectiveFamilyId,
          full_name_en,
          full_name_bn,
          photoUrl,
          date_of_birth,
          gender,
          admission_date,
          current_class_id ? Number(current_class_id) : null,
          present_address,
          permanent_address || present_address,
          blood_group || null,
          notes || null
        ]
      );

      const newStudentDbId = insertResult.insertId;

      // Link or create guardian if provided
      if (guardian && guardian.full_name_en && guardian.phone_primary) {
        const [grdResult] = await pool.execute(
          `INSERT INTO guardians (
            family_id, full_name_en, full_name_bn, relationship, phone_primary, phone_secondary,
            email, occupation, address, is_primary_contact, is_emergency_contact, emergency_priority
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            effectiveFamilyId,
            guardian.full_name_en,
            guardian.full_name_bn || null,
            guardian.relationship || 'Guardian',
            guardian.phone_primary,
            guardian.phone_secondary || null,
            guardian.email || null,
            guardian.occupation || null,
            guardian.address || present_address,
            guardian.is_primary_contact ? 1 : 1,
            guardian.is_emergency_contact ? 1 : 1,
            guardian.emergency_priority || 'primary'
          ]
        );

        await pool.execute(
          'INSERT INTO student_guardians (student_id, guardian_id, is_primary, is_emergency) VALUES (?, ?, 1, 1)',
          [newStudentDbId, grdResult.insertId]
        );
      }

      await logAuditEvent({
        userId: req.user ? req.user.id : null,
        username: req.user ? req.user.username : 'system',
        action: 'CREATE',
        entityType: 'STUDENT',
        entityId: studentIdCode,
        details: { full_name_en, full_name_bn, current_class_id },
        ip: req.ip,
        userAgent: req.get('user-agent')
      });

      return apiResponse.success(res, {
        message: 'Student record enrolled successfully.',
        data: { id: newStudentDbId, student_id: studentIdCode },
        statusCode: 201
      });
    } else {
      const nextSeq = memoryStore.students.length + 1;
      const studentIdCode = generateStudentId(currentYear, nextSeq);

      let effectiveFamilyId = family_id ? Number(family_id) : null;
      if (!effectiveFamilyId && new_family_name) {
        const familyCode = generateFamilyId(memoryStore.families.length + 1);
        const newFam = {
          id: memoryStore.families.length + 1,
          family_code: familyCode,
          family_name: new_family_name,
          notes: `Created with student ${studentIdCode}`
        };
        memoryStore.families.push(newFam);
        effectiveFamilyId = newFam.id;
      }

      const photoUrl = req.file ? `/uploads/photos/${req.file.filename}` : null;

      const newStudent = {
        id: memoryStore.students.length + 1,
        student_id: studentIdCode,
        family_id: effectiveFamilyId,
        full_name_en,
        full_name_bn,
        photo_url: photoUrl,
        date_of_birth,
        gender,
        admission_date,
        current_status: 'active',
        current_class_id: current_class_id ? Number(current_class_id) : null,
        present_address,
        permanent_address: permanent_address || present_address,
        blood_group: blood_group || null,
        notes: notes || null,
        created_at: new Date().toISOString()
      };

      memoryStore.students.unshift(newStudent);

      if (guardian && guardian.full_name_en && guardian.phone_primary) {
        const newGrd = {
          id: memoryStore.guardians.length + 1,
          family_id: effectiveFamilyId,
          full_name_en: guardian.full_name_en,
          full_name_bn: guardian.full_name_bn || null,
          relationship: guardian.relationship || 'Guardian',
          phone_primary: guardian.phone_primary,
          phone_secondary: guardian.phone_secondary || null,
          email: guardian.email || null,
          occupation: guardian.occupation || null,
          address: guardian.address || present_address,
          is_primary_contact: 1,
          is_emergency_contact: 1,
          emergency_priority: guardian.emergency_priority || 'primary'
        };
        memoryStore.guardians.push(newGrd);

        memoryStore.studentGuardians.push({
          id: memoryStore.studentGuardians.length + 1,
          student_id: newStudent.id,
          guardian_id: newGrd.id,
          is_primary: 1,
          is_emergency: 1
        });
      }

      await logAuditEvent({
        userId: req.user ? req.user.id : null,
        username: req.user ? req.user.username : 'system',
        action: 'CREATE',
        entityType: 'STUDENT',
        entityId: studentIdCode,
        details: { full_name_en, full_name_bn, current_class_id },
        ip: req.ip,
        userAgent: req.get('user-agent')
      });

      return apiResponse.success(res, {
        message: 'Student record enrolled successfully.',
        data: newStudent,
        statusCode: 201
      });
    }
  } catch (error) {
    next(error);
  }
};

export const updateStudent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      full_name_en,
      full_name_bn,
      date_of_birth,
      gender,
      admission_date,
      current_status,
      current_class_id,
      present_address,
      permanent_address,
      blood_group,
      notes,
      family_id
    } = req.body;

    if (isDbConnected && pool) {
      await pool.execute(
        `UPDATE students SET
          full_name_en = COALESCE(?, full_name_en),
          full_name_bn = COALESCE(?, full_name_bn),
          date_of_birth = COALESCE(?, date_of_birth),
          gender = COALESCE(?, gender),
          admission_date = COALESCE(?, admission_date),
          current_status = COALESCE(?, current_status),
          current_class_id = COALESCE(?, current_class_id),
          present_address = COALESCE(?, present_address),
          permanent_address = COALESCE(?, permanent_address),
          blood_group = COALESCE(?, blood_group),
          notes = COALESCE(?, notes),
          family_id = COALESCE(?, family_id)
        WHERE id = ?`,
        [
          full_name_en, full_name_bn, date_of_birth, gender, admission_date,
          current_status, current_class_id, present_address, permanent_address,
          blood_group, notes, family_id, Number(id)
        ]
      );

      await logAuditEvent({
        userId: req.user ? req.user.id : null,
        username: req.user ? req.user.username : 'system',
        action: 'UPDATE',
        entityType: 'STUDENT',
        entityId: String(id),
        details: req.body,
        ip: req.ip,
        userAgent: req.get('user-agent')
      });

      return apiResponse.success(res, { message: 'Student record updated successfully.' });
    } else {
      const idx = memoryStore.students.findIndex(s => s.id === Number(id));
      if (idx === -1) {
        return apiResponse.error(res, { message: 'Student not found.', statusCode: 404 });
      }

      memoryStore.students[idx] = {
        ...memoryStore.students[idx],
        ...(full_name_en && { full_name_en }),
        ...(full_name_bn && { full_name_bn }),
        ...(date_of_birth && { date_of_birth }),
        ...(gender && { gender }),
        ...(admission_date && { admission_date }),
        ...(current_status && { current_status }),
        ...(current_class_id !== undefined && { current_class_id: Number(current_class_id) }),
        ...(present_address && { present_address }),
        ...(permanent_address && { permanent_address }),
        ...(blood_group !== undefined && { blood_group }),
        ...(notes !== undefined && { notes }),
        ...(family_id !== undefined && { family_id: Number(family_id) }),
        updated_at: new Date().toISOString()
      };

      await logAuditEvent({
        userId: req.user ? req.user.id : null,
        username: req.user ? req.user.username : 'system',
        action: 'UPDATE',
        entityType: 'STUDENT',
        entityId: String(id),
        details: req.body,
        ip: req.ip,
        userAgent: req.get('user-agent')
      });

      return apiResponse.success(res, {
        message: 'Student record updated successfully.',
        data: memoryStore.students[idx]
      });
    }
  } catch (error) {
    next(error);
  }
};

export const updateStudentStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['active', 'inactive', 'graduated', 'left', 'suspended'];
    if (!validStatuses.includes(status)) {
      return apiResponse.error(res, {
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
        statusCode: 400
      });
    }

    if (isDbConnected && pool) {
      await pool.execute('UPDATE students SET current_status = ? WHERE id = ?', [status, Number(id)]);
    } else {
      const s = memoryStore.students.find(st => st.id === Number(id));
      if (!s) return apiResponse.error(res, { message: 'Student not found.', statusCode: 404 });
      s.current_status = status;
    }

    await logAuditEvent({
      userId: req.user ? req.user.id : null,
      username: req.user ? req.user.username : 'system',
      action: 'STATUS_CHANGE',
      entityType: 'STUDENT',
      entityId: String(id),
      details: { new_status: status },
      ip: req.ip,
      userAgent: req.get('user-agent')
    });

    return apiResponse.success(res, { message: `Student status set to ${status}.` });
  } catch (error) {
    next(error);
  }
};

export const uploadStudentPhoto = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!req.file) {
      return apiResponse.error(res, { message: 'No photo uploaded.', statusCode: 400 });
    }

    const photoUrl = `/uploads/photos/${req.file.filename}`;

    if (isDbConnected && pool) {
      await pool.execute('UPDATE students SET photo_url = ? WHERE id = ?', [photoUrl, Number(id)]);
    } else {
      const s = memoryStore.students.find(st => st.id === Number(id));
      if (!s) return apiResponse.error(res, { message: 'Student not found.', statusCode: 404 });
      s.photo_url = photoUrl;
    }

    return apiResponse.success(res, {
      message: 'Student photo uploaded successfully.',
      data: { photo_url: photoUrl }
    });
  } catch (error) {
    next(error);
  }
};

export const getFamilies = async (req, res, next) => {
  try {
    if (isDbConnected && pool) {
      const [rows] = await pool.execute(`
        SELECT f.*, COUNT(s.id) as student_count
        FROM families f
        LEFT JOIN students s ON f.id = s.family_id
        GROUP BY f.id
        ORDER BY f.id DESC
      `);
      return apiResponse.success(res, { data: rows });
    } else {
      const data = memoryStore.families.map(f => {
        const studentCount = memoryStore.students.filter(s => s.family_id === f.id).length;
        const guardians = memoryStore.guardians.filter(g => g.family_id === f.id);
        return { ...f, student_count: studentCount, guardians };
      });
      return apiResponse.success(res, { data });
    }
  } catch (error) {
    next(error);
  }
};

export const addGuardianToStudent = async (req, res, next) => {
  try {
    const { id } = req.params; // student_id
    const {
      full_name_en,
      full_name_bn,
      relationship,
      phone_primary,
      phone_secondary,
      email,
      occupation,
      address,
      is_primary_contact,
      is_emergency_contact,
      emergency_priority
    } = req.body;

    if (!full_name_en || !phone_primary || !relationship) {
      return apiResponse.error(res, {
        message: 'Name, relationship, and primary phone number are required.',
        statusCode: 422
      });
    }

    if (isDbConnected && pool) {
      const [sRows] = await pool.execute('SELECT family_id FROM students WHERE id = ?', [Number(id)]);
      if (!sRows || sRows.length === 0) {
        return apiResponse.error(res, { message: 'Student not found.', statusCode: 404 });
      }

      const familyId = sRows[0].family_id;

      const [gRes] = await pool.execute(
        `INSERT INTO guardians (
          family_id, full_name_en, full_name_bn, relationship, phone_primary, phone_secondary,
          email, occupation, address, is_primary_contact, is_emergency_contact, emergency_priority
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          familyId, full_name_en, full_name_bn, relationship, phone_primary,
          phone_secondary, email, occupation, address,
          is_primary_contact ? 1 : 0, is_emergency_contact ? 1 : 0, emergency_priority || 'none'
        ]
      );

      await pool.execute(
        'INSERT INTO student_guardians (student_id, guardian_id, is_primary, is_emergency) VALUES (?, ?, ?, ?)',
        [Number(id), gRes.insertId, is_primary_contact ? 1 : 0, is_emergency_contact ? 1 : 0]
      );

      return apiResponse.success(res, {
        message: 'Guardian linked successfully.',
        data: { id: gRes.insertId },
        statusCode: 201
      });
    } else {
      const student = memoryStore.students.find(s => s.id === Number(id));
      if (!student) return apiResponse.error(res, { message: 'Student not found.', statusCode: 404 });

      const newGrd = {
        id: memoryStore.guardians.length + 1,
        family_id: student.family_id,
        full_name_en,
        full_name_bn,
        relationship,
        phone_primary,
        phone_secondary,
        email,
        occupation,
        address,
        is_primary_contact: is_primary_contact ? 1 : 0,
        is_emergency_contact: is_emergency_contact ? 1 : 0,
        emergency_priority: emergency_priority || 'none'
      };

      memoryStore.guardians.push(newGrd);
      memoryStore.studentGuardians.push({
        id: memoryStore.studentGuardians.length + 1,
        student_id: student.id,
        guardian_id: newGrd.id,
        is_primary: is_primary_contact ? 1 : 0,
        is_emergency: is_emergency_contact ? 1 : 0
      });

      return apiResponse.success(res, {
        message: 'Guardian linked successfully.',
        data: newGrd,
        statusCode: 201
      });
    }
  } catch (error) {
    next(error);
  }
};
