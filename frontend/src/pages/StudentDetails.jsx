import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { api, getAssetUrl } from '../services/api';
import { PageHeader } from '../components/common/PageHeader';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { IDCardModal } from '../components/students/IDCardModal';
import { formatDate } from '../utils/formatters';
import {
  User,
  ArrowLeft,
  CreditCard,
  Phone,
  Mail,
  Home,
  Users,
  Award,
  AlertTriangle,
  FileText,
  Calendar,
  CheckCircle2,
  Download,
  Edit,
  Plus
} from 'lucide-react';

export const StudentDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, language } = useLanguage();

  const [student, setStudent] = useState(null);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [isIdCardOpen, setIsIdCardOpen] = useState(false);

  // Modals state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isAddCertModalOpen, setIsAddCertModalOpen] = useState(false);
  const [isAddDiscModalOpen, setIsAddDiscModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  // Form states
  const [editForm, setEditForm] = useState({});
  const [certForm, setCertForm] = useState({
    title: '',
    issuing_authority: '',
    issue_date: new Date().toISOString().slice(0, 10),
    file: null
  });
  const [discForm, setDiscForm] = useState({
    action_taken: 'Verbal Warning',
    incident_description: '',
    action_date: new Date().toISOString().slice(0, 10),
    action_taken_by: 'Madrasah Discipline Committee'
  });

  const fetchStudent = async () => {
    try {
      setLoading(true);
      const [res, clsRes] = await Promise.all([
        api.getStudentById(id),
        api.getClasses()
      ]);
      if (res.success && res.data) {
        setStudent(res.data);
        setEditForm({
          full_name_en: res.data.full_name_en || '',
          full_name_bn: res.data.full_name_bn || '',
          gender: res.data.gender || 'male',
          date_of_birth: res.data.date_of_birth ? res.data.date_of_birth.slice(0, 10) : '',
          admission_date: res.data.admission_date ? res.data.admission_date.slice(0, 10) : '',
          current_class_id: res.data.current_class_id || '',
          blood_group: res.data.blood_group || '',
          present_address: res.data.present_address || '',
          permanent_address: res.data.permanent_address || '',
          current_status: res.data.current_status || 'active',
          notes: res.data.notes || ''
        });
      }
      if (clsRes.success) {
        setClasses(clsRes.data || []);
      }
    } catch (err) {
      console.error('Failed to load student:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudent();
  }, [id]);

  const handleUpdateStudent = async (e) => {
    e.preventDefault();
    setModalError('');
    try {
      setSubmitting(true);
      await api.updateStudent(id, editForm);
      setIsEditModalOpen(false);
      fetchStudent();
    } catch (err) {
      setModalError(err.message || 'Update failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddCertSubmit = async (e) => {
    e.preventDefault();
    setModalError('');
    if (!certForm.title || !certForm.issue_date) {
      setModalError('Title and Issue Date are required');
      return;
    }
    try {
      setSubmitting(true);
      const data = new FormData();
      data.append('student_id', id);
      data.append('title', certForm.title);
      data.append('issuing_authority', certForm.issuing_authority || 'Madrasah Board');
      data.append('issue_date', certForm.issue_date);
      if (certForm.file) data.append('file', certForm.file);

      await api.addStudentCertificate(data);
      setIsAddCertModalOpen(false);
      setCertForm({
        title: '',
        issuing_authority: '',
        issue_date: new Date().toISOString().slice(0, 10),
        file: null
      });
      fetchStudent();
    } catch (err) {
      setModalError(err.message || 'Failed to upload certificate');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddDiscSubmit = async (e) => {
    e.preventDefault();
    setModalError('');
    if (!discForm.action_taken || !discForm.incident_description || !discForm.action_date) {
      setModalError('Please fill all mandatory fields');
      return;
    }
    try {
      setSubmitting(true);
      await api.addStudentDisciplinary({
        student_id: Number(id),
        ...discForm
      });
      setIsAddDiscModalOpen(false);
      setDiscForm({
        action_taken: 'Verbal Warning',
        incident_description: '',
        action_date: new Date().toISOString().slice(0, 10),
        action_taken_by: 'Madrasah Discipline Committee'
      });
      fetchStudent();
    } catch (err) {
      setModalError(err.message || 'Failed to log disciplinary action');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-slate-400">
        <p>{t('common.loading')}</p>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="py-20 text-center space-y-3">
        <p className="text-slate-600 font-medium">Student record not found.</p>
        <Button variant="secondary" size="sm" onClick={() => navigate('/students')}>
          {t('common.back')}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top action bar */}
      <div className="flex items-center justify-between">
        <Button
          variant="secondary"
          size="sm"
          icon={ArrowLeft}
          onClick={() => navigate('/students')}
        >
          {t('common.back')}
        </Button>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={Edit}
            onClick={() => setIsEditModalOpen(true)}
          >
            {language === 'bn' ? 'শিক্ষার্থীর তথ্য সম্পাদনা' : 'Edit Profile'}
          </Button>

          <Button
            variant="primary"
            size="sm"
            icon={CreditCard}
            onClick={() => setIsIdCardOpen(true)}
          >
            {t('students.idCard')}
          </Button>
        </div>
      </div>

      {/* Profile Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-2xl bg-slate-100 border-2 border-emerald-500/20 overflow-hidden flex items-center justify-center text-slate-300 shadow-xs">
              {student.photo_url ? (
                <img src={getAssetUrl(student.photo_url)} alt="" className="w-full h-full object-cover" />
              ) : (
                <User className="w-10 h-10 text-slate-300" />
              )}
            </div>

            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl font-bold text-slate-900 font-bangla">
                  {student.full_name_bn}
                </h1>
                <Badge variant={`status-${student.current_status}`}>
                  {t(`common.${student.current_status}`)}
                </Badge>
              </div>

              <p className="text-sm font-semibold text-emerald-800 tracking-tight">
                {student.full_name_en}
              </p>

              <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-500">
                <span className="font-mono bg-slate-100 px-2.5 py-0.5 rounded-md font-semibold text-slate-700">
                  ID: {student.student_id}
                </span>
                {student.family_code && (
                  <span className="font-mono bg-purple-50 text-purple-700 px-2 py-0.5 rounded-md font-medium">
                    Family: {student.family_code}
                  </span>
                )}
                <span>Class: <strong className="text-slate-800">{student.class_name_en || '—'}</strong></span>
                <span>Blood: <strong className="text-rose-600">{student.blood_group || 'N/A'}</strong></span>
              </div>
            </div>
          </div>
        </div>

        {/* Tab switcher */}
        <div className="flex items-center gap-2 mt-8 border-b border-slate-100 pb-1 text-xs font-semibold overflow-x-auto">
          {[
            { key: 'overview', label: t('common.details'), icon: FileText },
            { key: 'family', label: t('students.familyDetails'), icon: Users },
            { key: 'performance', label: t('students.assessments'), icon: Award },
            { key: 'certificates', label: t('students.certificates'), icon: Award },
            { key: 'disciplinary', label: t('students.disciplinary'), icon: AlertTriangle }
          ].map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${
                  active 
                    ? 'bg-emerald-50 text-emerald-800 font-bold border border-emerald-200/80 shadow-2xs' 
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-emerald-700' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: Overview */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Academic & Admission Data
            </h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Student ID:</span>
                <span className="font-mono font-bold text-slate-800">{student.student_id}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Class & Section:</span>
                <span className="font-semibold text-slate-800">{student.class_name_en} ({student.class_name_bn})</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Classroom:</span>
                <span className="text-slate-800 font-medium">{student.classroom || 'Main Hall'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Admission Date:</span>
                <span className="text-slate-800 font-medium">{formatDate(student.admission_date)}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Gender / DOB:</span>
                <span className="text-slate-800 font-medium capitalize">{student.gender} • {formatDate(student.date_of_birth)}</span>
              </div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Residential Addresses
            </h3>
            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60">
                <span className="text-[11px] font-bold text-slate-500 block mb-1">
                  {t('students.presentAddress')}:
                </span>
                <p className="text-slate-800 leading-relaxed font-medium">
                  {student.present_address}
                </p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60">
                <span className="text-[11px] font-bold text-slate-500 block mb-1">
                  {t('students.permanentAddress')}:
                </span>
                <p className="text-slate-800 leading-relaxed font-medium">
                  {student.permanent_address || student.present_address}
                </p>
              </div>

              {student.notes && (
                <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200/60 text-amber-900">
                  <span className="font-bold block mb-0.5">{t('common.notes')}:</span>
                  <p>{student.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Family & Guardians */}
      {activeTab === 'family' && (
        <div className="space-y-6">
          {/* Family Banner */}
          {student.family_code && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-emerald-900">
                  {student.family_name || 'Linked Madrasah Family'}
                </h3>
                <p className="text-xs text-emerald-700 font-mono mt-0.5">
                  Code: {student.family_code}
                </p>
              </div>
              <Badge variant="purple">Family Account</Badge>
            </div>
          )}

          {/* Linked Guardians */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {student.guardians?.map((guardian) => (
              <div key={guardian.id} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 font-bangla">
                      {guardian.full_name_bn || guardian.full_name_en}
                    </h4>
                    <p className="text-xs text-slate-500 font-medium">
                      {guardian.full_name_en} • <span className="text-emerald-700 font-bold">{guardian.relationship}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {guardian.is_primary && (
                      <Badge variant="active">Primary Contact</Badge>
                    )}
                    {guardian.is_emergency && (
                      <Badge variant="warning">Emergency ({guardian.emergency_priority || 'primary'})</Badge>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
                  <p className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="font-mono font-bold text-slate-800">{guardian.phone_primary}</span>
                    {guardian.phone_secondary && (
                      <span className="text-slate-400">/ {guardian.phone_secondary}</span>
                    )}
                  </p>
                  {guardian.email && (
                    <p className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span>{guardian.email}</span>
                    </p>
                  )}
                  {guardian.occupation && (
                    <p className="text-slate-500">
                      Occupation: <span className="font-medium text-slate-700">{guardian.occupation}</span>
                    </p>
                  )}
                  {guardian.address && (
                    <p className="text-slate-500">
                      Address: <span className="font-medium text-slate-700">{guardian.address}</span>
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Siblings */}
          {student.siblings && student.siblings.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                {t('students.siblings')} ({student.siblings.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {student.siblings.map(sib => (
                  <div
                    key={sib.id}
                    onClick={() => navigate(`/students/${sib.id}`)}
                    className="p-3 rounded-xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 cursor-pointer transition-all"
                  >
                    <p className="text-xs font-bold text-slate-900 font-bangla">{sib.full_name_bn}</p>
                    <p className="text-[11px] text-slate-500">{sib.full_name_en}</p>
                    <span className="text-[10px] font-mono text-emerald-700 block mt-1">ID: {sib.student_id}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Performance (Quizzes & Exams) */}
      {activeTab === 'performance' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">{t('students.assessments')}</h3>
              <p className="text-xs text-slate-500">Scores, grades and term examinations</p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              icon={Award}
              onClick={() => navigate('/performance?action=score')}
            >
              {t('performance.recordScore')}
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 uppercase text-[11px] font-semibold">
                <tr>
                  <th className="px-5 py-3">Term & Assessment</th>
                  <th className="px-5 py-3">Subject</th>
                  <th className="px-5 py-3">Score / Max</th>
                  <th className="px-5 py-3">Grade</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!student.assessments || student.assessments.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center py-8 text-slate-400">
                      No assessment scores recorded yet.
                    </td>
                  </tr>
                ) : (
                  student.assessments.map(a => (
                    <tr key={a.id} className="hover:bg-slate-50/80">
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-slate-900">{a.assessment_name}</p>
                        <span className="text-[10px] uppercase font-semibold text-slate-400">
                          {a.assessment_type} • {a.term}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-medium text-slate-800">
                        {a.subject_name_en}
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
                      <td className="px-5 py-3.5 text-slate-500 italic">
                        {a.remarks || '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Certificates */}
      {activeTab === 'certificates' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">{t('students.certificates')}</h3>
              <p className="text-xs text-slate-500">Official sanad, awards and attachments</p>
            </div>
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={() => setIsAddCertModalOpen(true)}
            >
              Upload Certificate
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {!student.certificates || student.certificates.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 col-span-2 text-center italic">No certificates uploaded yet.</p>
            ) : (
              student.certificates.map(cert => (
                <div key={cert.id} className="p-4 rounded-xl border border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700">
                      <Award className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">{cert.title}</h4>
                      <p className="text-[11px] text-slate-500">{cert.issuing_authority || 'Madrasah Board'}</p>
                      <span className="text-[10px] text-slate-400">{formatDate(cert.issue_date)}</span>
                    </div>
                  </div>
                  {cert.file_url && (
                    <a
                      href={getAssetUrl(cert.file_url)}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-600 transition-colors"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tab 5: Disciplinary Actions */}
      {activeTab === 'disciplinary' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">{t('students.disciplinary')}</h3>
              <p className="text-xs text-slate-500">Discipline records and institutional resolutions</p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              icon={Plus}
              onClick={() => setIsAddDiscModalOpen(true)}
            >
              Log Disciplinary Action
            </Button>
          </div>

          <div className="space-y-3">
            {!student.disciplinary || student.disciplinary.length === 0 ? (
              <p className="text-xs text-emerald-700 bg-emerald-50 p-4 rounded-xl text-center font-medium">
                Clean Record: No disciplinary actions on record for this student.
              </p>
            ) : (
              student.disciplinary.map(disc => (
                <div key={disc.id} className="p-4 rounded-xl border border-rose-200 bg-rose-50/40 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-rose-900 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                      Action: {disc.action_taken}
                    </span>
                    <span className="text-slate-500">{formatDate(disc.action_date)}</span>
                  </div>
                  <p className="text-slate-700">{disc.incident_description}</p>
                  <p className="text-[11px] text-slate-500">Authorized Reporter: <strong>{disc.action_taken_by}</strong></p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ID Card Modal */}
      <IDCardModal
        isOpen={isIdCardOpen}
        onClose={() => setIsIdCardOpen(false)}
        student={student}
        t={t}
      />

      {/* ======================================================== */}
      {/* MODAL 1: EDIT STUDENT PROFILE */}
      {/* ======================================================== */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title={language === 'bn' ? 'শিক্ষার্থীর তথ্য সম্পাদনা' : 'Edit Student Profile'}
        subtitle={`${student.full_name_bn} (${student.student_id})`}
        maxWidth="max-w-2xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsEditModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" loading={submitting} onClick={handleUpdateStudent}>
              {t('common.save')}
            </Button>
          </>
        }
      >
        <form onSubmit={handleUpdateStudent} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
          {modalError && (
            <div className="p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
              {modalError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('students.nameEn')}
              value={editForm.full_name_en}
              onChange={(e) => setEditForm({ ...editForm, full_name_en: e.target.value })}
              required
            />
            <Input
              label={t('students.nameBn')}
              value={editForm.full_name_bn}
              onChange={(e) => setEditForm({ ...editForm, full_name_bn: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Select
              label={t('students.gender')}
              value={editForm.gender}
              onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}
              required
            >
              <option value="male">{t('common.male')}</option>
              <option value="female">{t('common.female')}</option>
            </Select>

            <Input
              label={t('students.dob')}
              type="date"
              value={editForm.date_of_birth}
              onChange={(e) => setEditForm({ ...editForm, date_of_birth: e.target.value })}
              required
            />

            <Input
              label={t('students.admissionDate')}
              type="date"
              value={editForm.admission_date}
              onChange={(e) => setEditForm({ ...editForm, admission_date: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Select
              label={t('students.currentClass')}
              value={editForm.current_class_id}
              onChange={(e) => setEditForm({ ...editForm, current_class_id: e.target.value })}
              required
            >
              <option value="">-- {t('students.selectClass')} --</option>
              {classes.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name_bn || c.name_en} ({c.class_code})
                </option>
              ))}
            </Select>

            <Select
              label="Blood Group"
              value={editForm.blood_group}
              onChange={(e) => setEditForm({ ...editForm, blood_group: e.target.value })}
            >
              <option value="">Unknown</option>
              {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map(bg => (
                <option key={bg} value={bg}>{bg}</option>
              ))}
            </Select>

            <Select
              label={t('common.status')}
              value={editForm.current_status}
              onChange={(e) => setEditForm({ ...editForm, current_status: e.target.value })}
              required
            >
              <option value="active">{t('common.active')}</option>
              <option value="inactive">{t('common.inactive')}</option>
              <option value="graduated">{t('common.graduated')}</option>
              <option value="left">{t('common.left')}</option>
              <option value="suspended">{t('common.suspended')}</option>
            </Select>
          </div>

          <Input
            label={t('students.presentAddress')}
            value={editForm.present_address}
            onChange={(e) => setEditForm({ ...editForm, present_address: e.target.value })}
            required
          />

          <Input
            label={t('students.permanentAddress')}
            value={editForm.permanent_address}
            onChange={(e) => setEditForm({ ...editForm, permanent_address: e.target.value })}
          />

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t('common.notes')}
            </label>
            <textarea
              rows={2}
              value={editForm.notes}
              onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
            />
          </div>
        </form>
      </Modal>

      {/* ======================================================== */}
      {/* MODAL 2: ADD CERTIFICATE / SANAD */}
      {/* ======================================================== */}
      <Modal
        isOpen={isAddCertModalOpen}
        onClose={() => setIsAddCertModalOpen(false)}
        title="Upload Student Certificate / Sanad"
        subtitle={student.full_name_bn}
        maxWidth="max-w-md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsAddCertModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" loading={submitting} onClick={handleAddCertSubmit}>
              {t('common.save')}
            </Button>
          </>
        }
      >
        <form onSubmit={handleAddCertSubmit} className="space-y-3">
          {modalError && (
            <div className="p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
              {modalError}
            </div>
          )}

          <Input
            label="Certificate / Sanad Title"
            placeholder="e.g. Hifz Completion Sanad, Qirat Competition 1st Prize"
            value={certForm.title}
            onChange={(e) => setCertForm({ ...certForm, title: e.target.value })}
            required
          />

          <Input
            label="Issuing Authority / Board"
            placeholder="e.g. Bangladesh Tahfizul Quran Board, Madrasah Committee"
            value={certForm.issuing_authority}
            onChange={(e) => setCertForm({ ...certForm, issuing_authority: e.target.value })}
          />

          <Input
            label="Issue Date"
            type="date"
            value={certForm.issue_date}
            onChange={(e) => setCertForm({ ...certForm, issue_date: e.target.value })}
            required
          />

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Certificate Document (PDF or Image)
            </label>
            <input
              type="file"
              accept=".pdf,image/*"
              onChange={(e) => setCertForm({ ...certForm, file: e.target.files[0] })}
              className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100"
            />
          </div>
        </form>
      </Modal>

      {/* ======================================================== */}
      {/* MODAL 3: LOG DISCIPLINARY ACTION */}
      {/* ======================================================== */}
      <Modal
        isOpen={isAddDiscModalOpen}
        onClose={() => setIsAddDiscModalOpen(false)}
        title="Log Disciplinary Action"
        subtitle={student.full_name_bn}
        maxWidth="max-w-md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsAddDiscModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" loading={submitting} onClick={handleAddDiscSubmit}>
              {t('common.save')}
            </Button>
          </>
        }
      >
        <form onSubmit={handleAddDiscSubmit} className="space-y-3">
          {modalError && (
            <div className="p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
              {modalError}
            </div>
          )}

          <Select
            label="Action Taken"
            value={discForm.action_taken}
            onChange={(e) => setDiscForm({ ...discForm, action_taken: e.target.value })}
            required
          >
            <option value="Verbal Warning">Verbal Warning (মৌখিক সতর্কবার্তা)</option>
            <option value="Written Warning to Guardian">Written Warning to Guardian (অভিভাবককে চিঠি)</option>
            <option value="Detention / Extra Class">Detention / Extra Class</option>
            <option value="Temporary Suspension">Temporary Suspension (সাময়িক বরখাস্ত)</option>
            <option value="Expulsion">Expulsion</option>
          </Select>

          <Input
            label="Action Date"
            type="date"
            value={discForm.action_date}
            onChange={(e) => setDiscForm({ ...discForm, action_date: e.target.value })}
            required
          />

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Incident Description & Reason
            </label>
            <textarea
              rows={3}
              value={discForm.incident_description}
              onChange={(e) => setDiscForm({ ...discForm, incident_description: e.target.value })}
              placeholder="Provide context and nature of disciplinary violation..."
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
              required
            />
          </div>

          <Input
            label="Authorized Reporter / Decided By"
            placeholder="e.g. Head Mowlana, Madrasah Discipline Committee"
            value={discForm.action_taken_by}
            onChange={(e) => setDiscForm({ ...discForm, action_taken_by: e.target.value })}
            required
          />
        </form>
      </Modal>

      {/* ID Card Modal */}
      <IDCardModal
        isOpen={isIdCardOpen}
        onClose={() => setIsIdCardOpen(false)}
        student={student}
        t={t}
      />
    </div>
  );
};
