export const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

export const getAssetUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  const origin = API_BASE_URL.replace(/\/api\/?$/, '');
  return `${origin}${path.startsWith('/') ? '' : '/'}${path}`;
};

class ApiService {
  getToken() {
    return localStorage.getItem('mna_idm_token');
  }

  setToken(token) {
    if (token) {
      localStorage.setItem('mna_idm_token', token);
    } else {
      localStorage.removeItem('mna_idm_token');
    }
  }

  async request(endpoint, options = {}) {
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = `${API_BASE_URL}${cleanEndpoint}`;
    const token = this.getToken();

    const headers = {
      ...(options.headers || {})
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    if (!(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    const config = {
      ...options,
      headers
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          this.setToken(null);
          if (window.location.pathname !== '/login') {
            window.location.href = '/login';
          }
        }
        throw new Error(data.message || 'API request failed');
      }

      return data;
    } catch (error) {
      console.error(`API Error on ${endpoint}:`, error);
      throw error;
    }
  }

  // Auth
  login(usernameOrEmail, password) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ usernameOrEmail, password })
    });
  }

  getCurrentUser() {
    return this.request('/auth/me');
  }

  logout() {
    this.setToken(null);
    return this.request('/auth/logout', { method: 'POST' }).catch(() => {});
  }

  // Students
  getStudents(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/students?${query}`);
  }

  getStudentById(id) {
    return this.request(`/students/${id}`);
  }

  createStudent(formData) {
    return this.request('/students', {
      method: 'POST',
      body: formData
    });
  }

  updateStudent(id, data) {
    return this.request(`/students/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  updateStudentStatus(id, status) {
    return this.request(`/students/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
  }

  uploadStudentPhoto(id, file) {
    const formData = new FormData();
    formData.append('photo', file);
    return this.request(`/students/${id}/photo`, {
      method: 'POST',
      body: formData
    });
  }

  getFamilies() {
    return this.request('/students/families');
  }

  addGuardian(studentId, guardianData) {
    return this.request(`/students/${studentId}/guardians`, {
      method: 'POST',
      body: JSON.stringify(guardianData)
    });
  }

  // Teachers
  getTeachers(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/teachers?${query}`);
  }

  getTeacherById(id) {
    return this.request(`/teachers/${id}`);
  }

  createTeacher(formData) {
    return this.request('/teachers', {
      method: 'POST',
      body: formData
    });
  }

  updateTeacher(id, data) {
    return this.request(`/teachers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  updateTeacherStatus(id, status) {
    return this.request(`/teachers/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
  }

  assignTeacherSubject(id, subjectId) {
    return this.request(`/teachers/${id}/assign-subject`, {
      method: 'POST',
      body: JSON.stringify({ subject_id: subjectId })
    });
  }

  unassignTeacherSubject(id, subjectId) {
    return this.request(`/teachers/${id}/unassign-subject/${subjectId}`, {
      method: 'DELETE'
    });
  }

  assignTeacherClass(id, classId, isClassTeacher = false, role = 'subject_teacher') {
    return this.request(`/teachers/${id}/assign-class`, {
      method: 'POST',
      body: JSON.stringify({ class_id: classId, is_class_teacher: isClassTeacher, role })
    });
  }

  unassignTeacherClass(id, classId) {
    return this.request(`/teachers/${id}/unassign-class/${classId}`, {
      method: 'DELETE'
    });
  }

  addTeacherCertificateDirect(id, formData) {
    return this.request(`/teachers/${id}/certificates`, {
      method: 'POST',
      body: formData
    });
  }

  addTeacherDisciplinaryDirect(id, data) {
    return this.request(`/teachers/${id}/disciplinary`, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  // Academic
  getAcademicLevels() {
    return this.request('/academic/levels');
  }

  getClasses(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/academic/classes?${query}`);
  }

  createClass(data) {
    return this.request('/academic/classes', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  updateClass(id, data) {
    return this.request(`/academic/classes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  getSubjects(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/academic/subjects?${query}`);
  }

  createSubject(data) {
    return this.request('/academic/subjects', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  updateSubject(id, data) {
    return this.request(`/academic/subjects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  getSchedules(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/academic/schedules?${query}`);
  }

  createSchedule(data) {
    return this.request('/academic/schedules', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  deleteSchedule(id) {
    return this.request(`/academic/schedules/${id}`, {
      method: 'DELETE'
    });
  }

  // Performance
  getAssessments(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/performance/assessments?${query}`);
  }

  addAssessment(data) {
    return this.request('/performance/assessments', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  addStudentCertificate(formData) {
    return this.request('/performance/students/certificate', {
      method: 'POST',
      body: formData
    });
  }

  addStudentDisciplinary(data) {
    return this.request('/performance/students/disciplinary', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  addTeacherCertificate(formData) {
    return this.request('/performance/teachers/certificate', {
      method: 'POST',
      body: formData
    });
  }

  addTeacherDisciplinary(data) {
    return this.request('/performance/teachers/disciplinary', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  // Reports
  getDashboardSummary() {
    return this.request('/reports/dashboard');
  }

  getAcademicReport(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/reports/academic?${query}`);
  }

  // Audit Logs
  getAuditLogs(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/audit?${query}`);
  }

  // Settings
  getSettings() {
    return this.request('/settings');
  }

  updateSettings(data) {
    return this.request('/settings', {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  getHealth() {
    return this.request('/settings/health');
  }
}

export const api = new ApiService();
