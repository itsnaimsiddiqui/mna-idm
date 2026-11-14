import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';
import { PageHeader } from '../components/common/PageHeader';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { Modal } from '../components/common/Modal';
import { formatDate } from '../utils/formatters';
import {
  Award,
  PlusCircle,
  FileText,
  AlertTriangle,
  Upload,
  Search,
  Filter,
  CheckCircle2,
  GraduationCap
} from 'lucide-react';

export const Performance = () => {
  const { t, language } = useLanguage();
  const [searchParams] = useSearchParams();

  const [activeTab, setActiveTab] = useState('scores'); // 'scores', 'certificates', 'disciplinary'
  const [assessments, setAssessments] = useState([]);
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedTerm, setSelectedTerm] = useState('');
  const [selectedType, setSelectedType] = useState('');

  // Modals
  const [isScoreModalOpen, setIsScoreModalOpen] = useState(false);
  const [isCertModalOpen, setIsCertModalOpen] = useState(false);
  const [isDiscModalOpen, setIsDiscModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Forms
  const [scoreForm, setScoreForm] = useState({
    student_id: '',
    class_id: '',
    subject_id: '',
    teacher_id: '',
    term: 'midterm',
    assessment_type: 'exam',
    academic_year: '2026',
    assessment_name: '',
    max_marks: 100,
    obtained_marks: '',
    assessment_date: new Date().toISOString().slice(0, 10),
    remarks: ''
  });

  const [certForm, setCertForm] = useState({
    targetType: 'student', // 'student' or 'teacher'
    entityId: '',
    title: '',
    certificate_type: 'Academic Excellence',
    issue_date: new Date().toISOString().slice(0, 10),
    issuing_authority: 'Madrasah Education Board',
    notes: '',
    file: null
  });

  const [discForm, setDiscForm] = useState({
    targetType: 'student',
    entityId: '',
    action_date: new Date().toISOString().slice(0, 10),
    incident_description: '',
    action_taken: 'Verbal Warning & Counseling',
    action_taken_by: 'Mowlana Abdul Halim',
    notes: ''
  });

  const fetchAssessments = async () => {
    try {
      setLoading(true);
      const res = await api.getAssessments({ term: selectedTerm, assessment_type: selectedType });
      if (res.success) {
        setAssessments(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssessments();
  }, [selectedTerm, selectedType]);

  useEffect(() => {
    api.getStudents({ limit: 100 }).then(res => { if (res.success) setStudents(res.data); });
    api.getClasses().then(res => { if (res.success) setClasses(res.data); });
    api.getSubjects().then(res => { if (res.success) setSubjects(res.data); });
    api.getTeachers({ limit: 50 }).then(res => { if (res.success) setTeachers(res.data); });

    if (searchParams.get('action') === 'score') {
      setIsScoreModalOpen(true);
    } else if (searchParams.get('action') === 'cert') {
      setIsCertModalOpen(true);
    }
  }, []);

  const handleScoreSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!scoreForm.student_id || !scoreForm.class_id || !scoreForm.subject_id || !scoreForm.assessment_name || scoreForm.obtained_marks === '') {
      setErrorMsg('Please select student, class, subject and enter assessment title and marks.');
      return;
    }

    try {
      setSubmitting(true);
      await api.addAssessment(scoreForm);
      setIsScoreModalOpen(false);
      setScoreForm({
        ...scoreForm,
        assessment_name: '',
        obtained_marks: '',
        remarks: ''
      });
      fetchAssessments();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save assessment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCertSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!certForm.entityId || !certForm.title || !certForm.file) {
      setErrorMsg('Please select beneficiary, title, and upload file.');
      return;
    }

    try {
      setSubmitting(true);
      const data = new FormData();
      data.append('title', certForm.title);
      data.append('certificate_type', certForm.certificate_type);
      data.append('issue_date', certForm.issue_date);
      data.append('issuing_authority', certForm.issuing_authority);
      data.append('notes', certForm.notes);
      data.append('file', certForm.file);

      if (certForm.targetType === 'student') {
        data.append('student_id', certForm.entityId);
        await api.addStudentCertificate(data);
      } else {
        data.append('teacher_id', certForm.entityId);
        await api.addTeacherCertificate(data);
      }

      setIsCertModalOpen(false);
      alert('Certificate uploaded successfully!');
    } catch (err) {
      setErrorMsg(err.message || 'Certificate upload failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDiscSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!discForm.entityId || !discForm.incident_description || !discForm.action_taken) {
      setErrorMsg('Please select individual, incident description and action taken.');
      return;
    }

    try {
      setSubmitting(true);
      if (discForm.targetType === 'student') {
        await api.addStudentDisciplinary({
          student_id: discForm.entityId,
          action_date: discForm.action_date,
          incident_description: discForm.incident_description,
          action_taken: discForm.action_taken,
          action_taken_by: discForm.action_taken_by,
          notes: discForm.notes
        });
      } else {
        await api.addTeacherDisciplinary({
          teacher_id: discForm.entityId,
          action_date: discForm.action_date,
          incident_description: discForm.incident_description,
          action_taken: discForm.action_taken,
          action_taken_by: discForm.action_taken_by,
          notes: discForm.notes
        });
      }

      setIsDiscModalOpen(false);
      alert('Disciplinary log entry recorded.');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to record action');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('performance.title')}
        subtitle={t('performance.subtitle')}
      >
        <Button
          variant="secondary"
          size="sm"
          icon={Upload}
          onClick={() => setIsCertModalOpen(true)}
        >
          {t('performance.uploadCert')}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          icon={AlertTriangle}
          onClick={() => setIsDiscModalOpen(true)}
        >
          {t('performance.recordDisciplinary')}
        </Button>
        <Button
          variant="primary"
          size="sm"
          icon={PlusCircle}
          onClick={() => setIsScoreModalOpen(true)}
        >
          {t('performance.recordScore')}
        </Button>
      </PageHeader>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('scores')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${
            activeTab === 'scores' 
              ? 'bg-emerald-50 text-emerald-800 font-bold border border-emerald-200 shadow-2xs' 
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <Award className="w-4 h-4 text-emerald-600" />
          <span>Quiz & Examination Scores</span>
        </button>

        <button
          onClick={() => setActiveTab('certificates')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${
            activeTab === 'certificates' 
              ? 'bg-emerald-50 text-emerald-800 font-bold border border-emerald-200 shadow-2xs' 
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <FileText className="w-4 h-4 text-emerald-600" />
          <span>Certificates & Sanad Ledger</span>
        </button>
      </div>

      {/* Tab: Scores */}
      {activeTab === 'scores' && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center gap-3">
            <select
              value={selectedTerm}
              onChange={(e) => setSelectedTerm(e.target.value)}
              className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700"
            >
              <option value="">All Academic Terms</option>
              <option value="first_term">First Term</option>
              <option value="midterm">Midterm Examination</option>
              <option value="final_exam">Final Examination</option>
              <option value="monthly_quiz">Monthly Quiz</option>
            </select>

            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700"
            >
              <option value="">All Types (Quiz & Exam)</option>
              <option value="quiz">Class Quiz</option>
              <option value="exam">Written Exam</option>
              <option value="oral_hifz">Oral Hifz Recitation</option>
            </select>
          </div>

          {/* Scores Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 uppercase text-[11px] font-semibold">
                  <tr>
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-5 py-3.5">Class & Subject</th>
                    <th className="px-5 py-3.5">Assessment Name & Term</th>
                    <th className="px-5 py-3.5">Score / Max</th>
                    <th className="px-5 py-3.5">Grade</th>
                    <th className="px-5 py-3.5">Date</th>
                    <th className="px-5 py-3.5">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan="7" className="text-center py-8 text-slate-400">
                        {t('common.loading')}
                      </td>
                    </tr>
                  ) : assessments.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="text-center py-8 text-slate-400">
                        {t('common.noRecords')}
                      </td>
                    </tr>
                  ) : (
                    assessments.map(a => (
                      <tr key={a.id} className="hover:bg-slate-50/80">
                        <td className="px-5 py-3.5">
                          <p className="font-bold text-slate-900 font-bangla">{a.student_name_bn}</p>
                          <p className="text-[11px] text-slate-500">{a.student_name_en} ({a.student_code})</p>
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge variant="info">{a.class_name_en}</Badge>
                          <span className="block font-semibold text-slate-800 mt-1">{a.subject_name_en}</span>
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-bold text-slate-900">{a.assessment_name}</p>
                          <span className="text-[10px] uppercase font-semibold text-slate-400">{a.term} • {a.assessment_type}</span>
                        </td>
                        <td className="px-5 py-3.5 font-mono">
                          <span className="font-bold text-emerald-800 text-sm">{a.obtained_marks}</span>
                          <span className="text-slate-400"> / {a.max_marks}</span>
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge variant="active">{a.grade || 'A+'}</Badge>
                        </td>
                        <td className="px-5 py-3.5 text-slate-500">
                          {formatDate(a.assessment_date)}
                        </td>
                        <td className="px-5 py-3.5 text-slate-500 italic max-w-xs truncate">
                          {a.remarks || '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Certificates */}
      {activeTab === 'certificates' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-6 text-center space-y-4">
          <Award className="w-12 h-12 text-emerald-600 mx-auto" />
          <h3 className="text-base font-bold text-slate-900">Certificate Repository & Verification</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Upload and view academic achievements, National Qirat competition certificates, and faculty Ijazah/Sanad credentials.
          </p>
          <Button
            variant="primary"
            size="sm"
            icon={Upload}
            onClick={() => setIsCertModalOpen(true)}
          >
            Upload Certificate Attachment
          </Button>
        </div>
      )}

      {/* Modal 1: Record Assessment Score */}
      <Modal
        isOpen={isScoreModalOpen}
        onClose={() => setIsScoreModalOpen(false)}
        title={t('performance.recordScore')}
        subtitle="MNA-IDM Term Examination & Quiz Entry (Section 7)"
        maxWidth="max-w-xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsScoreModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" loading={submitting} onClick={handleScoreSubmit}>
              {t('common.save')}
            </Button>
          </>
        }
      >
        <form onSubmit={handleScoreSubmit} className="space-y-4">
          {errorMsg && (
            <div className="p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
              {errorMsg}
            </div>
          )}

          <Select
            label="Student"
            value={scoreForm.student_id}
            onChange={(e) => {
              const sId = e.target.value;
              const found = students.find(s => s.id === Number(sId));
              setScoreForm({
                ...scoreForm,
                student_id: sId,
                class_id: found ? String(found.current_class_id) : scoreForm.class_id
              });
            }}
            required
          >
            <option value="">-- Select Student --</option>
            {students.map(s => (
              <option key={s.id} value={s.id}>{s.student_id} - {s.full_name_en} ({s.full_name_bn})</option>
            ))}
          </Select>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label={t('students.class')}
              value={scoreForm.class_id}
              onChange={(e) => setScoreForm({ ...scoreForm, class_id: e.target.value })}
              required
            >
              <option value="">-- Select Class --</option>
              {classes.map(c => (
                <option key={c.id} value={c.id}>{c.name_en} ({c.name_bn})</option>
              ))}
            </Select>

            <Select
              label="Subject"
              value={scoreForm.subject_id}
              onChange={(e) => setScoreForm({ ...scoreForm, subject_id: e.target.value })}
              required
            >
              <option value="">-- Select Subject --</option>
              {subjects.map(s => (
                <option key={s.id} value={s.id}>{s.name_en} ({s.subject_code})</option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label={t('performance.term')}
              value={scoreForm.term}
              onChange={(e) => setScoreForm({ ...scoreForm, term: e.target.value })}
            >
              <option value="first_term">First Term</option>
              <option value="second_term">Second Term</option>
              <option value="midterm">Midterm Examination</option>
              <option value="final_exam">Annual / Final Examination</option>
              <option value="monthly_quiz">Monthly Class Quiz</option>
            </Select>

            <Select
              label={t('performance.assessmentType')}
              value={scoreForm.assessment_type}
              onChange={(e) => setScoreForm({ ...scoreForm, assessment_type: e.target.value })}
            >
              <option value="quiz">Class Quiz Score</option>
              <option value="exam">Written Term Examination</option>
              <option value="oral_hifz">Oral Hifz Recitation</option>
              <option value="practical">Practical / Tajweed</option>
            </Select>
          </div>

          <Input
            label={t('performance.assessmentName')}
            placeholder="e.g. Midterm Examination 2026 - Paper 1"
            value={scoreForm.assessment_name}
            onChange={(e) => setScoreForm({ ...scoreForm, assessment_name: e.target.value })}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label={t('performance.obtainedMarks')}
              type="number"
              placeholder="e.g. 95"
              value={scoreForm.obtained_marks}
              onChange={(e) => setScoreForm({ ...scoreForm, obtained_marks: e.target.value })}
              required
            />
            <Input
              label={t('performance.maxMarks')}
              type="number"
              value={scoreForm.max_marks}
              onChange={(e) => setScoreForm({ ...scoreForm, max_marks: e.target.value })}
              required
            />
            <Input
              label={t('performance.date')}
              type="date"
              value={scoreForm.assessment_date}
              onChange={(e) => setScoreForm({ ...scoreForm, assessment_date: e.target.value })}
              required
            />
          </div>

          <Input
            label={t('performance.remarks')}
            placeholder="e.g. Excellent Makhraj articulation and accuracy"
            value={scoreForm.remarks}
            onChange={(e) => setScoreForm({ ...scoreForm, remarks: e.target.value })}
          />
        </form>
      </Modal>

      {/* Modal 2: Upload Certificate */}
      <Modal
        isOpen={isCertModalOpen}
        onClose={() => setIsCertModalOpen(false)}
        title={t('performance.uploadCert')}
        subtitle="Upload student awards or teacher sanad credentials"
        maxWidth="max-w-lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsCertModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" loading={submitting} onClick={handleCertSubmit}>
              Upload
            </Button>
          </>
        }
      >
        <form onSubmit={handleCertSubmit} className="space-y-4">
          {errorMsg && (
            <div className="p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center gap-4 text-xs font-semibold">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="target"
                checked={certForm.targetType === 'student'}
                onChange={() => setCertForm({ ...certForm, targetType: 'student', entityId: '' })}
              />
              Student Certificate
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="target"
                checked={certForm.targetType === 'teacher'}
                onChange={() => setCertForm({ ...certForm, targetType: 'teacher', entityId: '' })}
              />
              Teacher / Faculty Sanad
            </label>
          </div>

          {certForm.targetType === 'student' ? (
            <Select
              label="Select Student"
              value={certForm.entityId}
              onChange={(e) => setCertForm({ ...certForm, entityId: e.target.value })}
              required
            >
              <option value="">-- Select Student --</option>
              {students.map(s => (
                <option key={s.id} value={s.id}>{s.student_id} - {s.full_name_en}</option>
              ))}
            </Select>
          ) : (
            <Select
              label="Select Teacher"
              value={certForm.entityId}
              onChange={(e) => setCertForm({ ...certForm, entityId: e.target.value })}
              required
            >
              <option value="">-- Select Teacher --</option>
              {teachers.map(t => (
                <option key={t.id} value={t.id}>{t.full_name_en} ({t.designation})</option>
              ))}
            </Select>
          )}

          <Input
            label="Certificate Title"
            placeholder="e.g. National Madrasah Qirat Competition Silver Award"
            value={certForm.title}
            onChange={(e) => setCertForm({ ...certForm, title: e.target.value })}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Issuing Authority"
              placeholder="e.g. Bangladesh Madrasah Education Board"
              value={certForm.issuing_authority}
              onChange={(e) => setCertForm({ ...certForm, issuing_authority: e.target.value })}
            />
            <Input
              label="Issue Date"
              type="date"
              value={certForm.issue_date}
              onChange={(e) => setCertForm({ ...certForm, issue_date: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Certificate Document (PDF or Image) <span className="text-rose-500">*</span>
            </label>
            <input
              type="file"
              accept=".pdf,image/*"
              onChange={(e) => setCertForm({ ...certForm, file: e.target.files[0] })}
              className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100"
              required
            />
          </div>
        </form>
      </Modal>

      {/* Modal 3: Record Disciplinary Action */}
      <Modal
        isOpen={isDiscModalOpen}
        onClose={() => setIsDiscModalOpen(false)}
        title={t('performance.recordDisciplinary')}
        subtitle="Institutional Disciplinary Action Log"
        maxWidth="max-w-lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsDiscModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" loading={submitting} onClick={handleDiscSubmit}>
              {t('common.save')}
            </Button>
          </>
        }
      >
        <form onSubmit={handleDiscSubmit} className="space-y-4">
          {errorMsg && (
            <div className="p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center gap-4 text-xs font-semibold">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="targetDisc"
                checked={discForm.targetType === 'student'}
                onChange={() => setDiscForm({ ...discForm, targetType: 'student', entityId: '' })}
              />
              Against Student
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="targetDisc"
                checked={discForm.targetType === 'teacher'}
                onChange={() => setDiscForm({ ...discForm, targetType: 'teacher', entityId: '' })}
              />
              Against Teacher
            </label>
          </div>

          {discForm.targetType === 'student' ? (
            <Select
              label="Select Student"
              value={discForm.entityId}
              onChange={(e) => setDiscForm({ ...discForm, entityId: e.target.value })}
              required
            >
              <option value="">-- Select Student --</option>
              {students.map(s => (
                <option key={s.id} value={s.id}>{s.student_id} - {s.full_name_en}</option>
              ))}
            </Select>
          ) : (
            <Select
              label="Select Teacher"
              value={discForm.entityId}
              onChange={(e) => setDiscForm({ ...discForm, entityId: e.target.value })}
              required
            >
              <option value="">-- Select Teacher --</option>
              {teachers.map(t => (
                <option key={t.id} value={t.id}>{t.full_name_en} ({t.designation})</option>
              ))}
            </Select>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Action Date"
              type="date"
              value={discForm.action_date}
              onChange={(e) => setDiscForm({ ...discForm, action_date: e.target.value })}
              required
            />
            <Input
              label={t('performance.actionTakenBy')}
              placeholder="e.g. Principal / Discipline Committee"
              value={discForm.action_taken_by}
              onChange={(e) => setDiscForm({ ...discForm, action_taken_by: e.target.value })}
              required
            />
          </div>

          <Input
            label={t('performance.actionTaken')}
            placeholder="e.g. Written Warning, Guardian Call, 3-day Suspension"
            value={discForm.action_taken}
            onChange={(e) => setDiscForm({ ...discForm, action_taken: e.target.value })}
            required
          />

          <Input
            label={t('performance.incident')}
            placeholder="Detailed description of violation or infraction"
            value={discForm.incident_description}
            onChange={(e) => setDiscForm({ ...discForm, incident_description: e.target.value })}
            required
          />
        </form>
      </Modal>
    </div>
  );
};
