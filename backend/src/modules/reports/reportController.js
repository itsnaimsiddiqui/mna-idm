import { pool, isDbConnected, memoryStore } from '../../config/db.js';
import { apiResponse } from '../../utils/apiResponse.js';

export const getDashboardSummary = async (req, res, next) => {
  try {
    if (isDbConnected && pool) {
      const [studentCount] = await pool.execute("SELECT COUNT(*) as total FROM students WHERE current_status = 'active'");
      const [teacherCount] = await pool.execute("SELECT COUNT(*) as total FROM teachers WHERE employment_status = 'active'");
      const [classCount] = await pool.execute("SELECT COUNT(*) as total FROM classes WHERE status = 'active'");
      const [subjectCount] = await pool.execute("SELECT COUNT(*) as total FROM subjects WHERE status = 'active'");
      const [familyCount] = await pool.execute("SELECT COUNT(*) as total FROM families");

      // Distribution by Class
      const [classDist] = await pool.execute(`
        SELECT c.id, c.name_en, c.name_bn, c.class_code, c.capacity, COUNT(s.id) as enrolled_count
        FROM classes c
        LEFT JOIN students s ON c.id = s.current_class_id AND s.current_status = 'active'
        GROUP BY c.id
        ORDER BY c.id ASC
      `);

      // Gender distribution
      const [genderDist] = await pool.execute(`
        SELECT gender, COUNT(*) as count 
        FROM students 
        WHERE current_status = 'active'
        GROUP BY gender
      `);

      // Recent students enrolled
      const [recentStudents] = await pool.execute(`
        SELECT s.id, s.student_id, s.full_name_en, s.full_name_bn, s.admission_date, c.name_en as class_name_en
        FROM students s
        LEFT JOIN classes c ON s.current_class_id = c.id
        ORDER BY s.id DESC
        LIMIT 5
      `);

      return apiResponse.success(res, {
        data: {
          metrics: {
            activeStudents: studentCount[0].total,
            activeTeachers: teacherCount[0].total,
            activeClasses: classCount[0].total,
            activeSubjects: subjectCount[0].total,
            totalFamilies: familyCount[0].total
          },
          classDistribution: classDist,
          genderDistribution: genderDist,
          recentStudents
        }
      });
    } else {
      const activeStudents = memoryStore.students.filter(s => s.current_status === 'active').length;
      const activeTeachers = memoryStore.teachers.filter(t => t.employment_status === 'active').length;
      const activeClasses = memoryStore.classes.filter(c => c.status === 'active').length;
      const activeSubjects = memoryStore.subjects.filter(s => s.status === 'active').length;
      const totalFamilies = memoryStore.families.length;

      const classDist = memoryStore.classes.map(c => {
        const enrolled = memoryStore.students.filter(s => s.current_class_id === c.id && s.current_status === 'active').length;
        return {
          id: c.id,
          name_en: c.name_en,
          name_bn: c.name_bn,
          class_code: c.class_code,
          capacity: c.capacity,
          enrolled_count: enrolled
        };
      });

      const males = memoryStore.students.filter(s => s.current_status === 'active' && s.gender === 'male').length;
      const females = memoryStore.students.filter(s => s.current_status === 'active' && s.gender === 'female').length;

      const recentStudents = memoryStore.students.slice(0, 5).map(s => {
        const c = memoryStore.classes.find(cls => cls.id === s.current_class_id);
        return {
          id: s.id,
          student_id: s.student_id,
          full_name_en: s.full_name_en,
          full_name_bn: s.full_name_bn,
          admission_date: s.admission_date,
          class_name_en: c ? c.name_en : null
        };
      });

      return apiResponse.success(res, {
        data: {
          metrics: {
            activeStudents,
            activeTeachers,
            activeClasses,
            activeSubjects,
            totalFamilies
          },
          classDistribution: classDist,
          genderDistribution: [
            { gender: 'male', count: males },
            { gender: 'female', count: females }
          ],
          recentStudents
        }
      });
    }
  } catch (error) {
    next(error);
  }
};

export const getAcademicReport = async (req, res, next) => {
  try {
    const { class_id, academic_year = '2026' } = req.query;

    if (isDbConnected && pool) {
      let where = 'WHERE 1=1';
      const params = [];

      if (class_id) {
        where += ' AND c.id = ?';
        params.push(Number(class_id));
      }

      const [classStats] = await pool.execute(`
        SELECT 
          c.id, c.name_en, c.name_bn, c.class_code, c.classroom, c.capacity,
          t.full_name_en as class_teacher_en,
          COUNT(DISTINCT s.id) as total_students,
          COUNT(DISTINCT sub.id) as total_subjects
        FROM classes c
        LEFT JOIN teachers t ON c.class_teacher_id = t.id
        LEFT JOIN students s ON c.id = s.current_class_id AND s.current_status = 'active'
        LEFT JOIN subjects sub ON c.id = sub.class_id AND sub.status = 'active'
        ${where}
        GROUP BY c.id
      `, params);

      return apiResponse.success(res, { data: classStats });
    } else {
      let filtered = [...memoryStore.classes];
      if (class_id) filtered = filtered.filter(c => c.id === Number(class_id));

      const report = filtered.map(c => {
        const t = memoryStore.teachers.find(tch => tch.id === c.class_teacher_id);
        const totalStudents = memoryStore.students.filter(s => s.current_class_id === c.id && s.current_status === 'active').length;
        const totalSubjects = memoryStore.subjects.filter(sub => sub.class_id === c.id && sub.status === 'active').length;

        return {
          id: c.id,
          name_en: c.name_en,
          name_bn: c.name_bn,
          class_code: c.class_code,
          classroom: c.classroom,
          capacity: c.capacity,
          class_teacher_en: t ? t.full_name_en : null,
          total_students: totalStudents,
          total_subjects: totalSubjects
        };
      });

      return apiResponse.success(res, { data: report });
    }
  } catch (error) {
    next(error);
  }
};
