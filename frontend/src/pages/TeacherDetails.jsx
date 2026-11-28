import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { api, getAssetUrl } from '../services/api';
import { PageHeader } from '../components/common/PageHeader';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { Modal } from '../components/common/Modal';
import { TeacherIDCardModal } from '../components/teachers/TeacherIDCardModal';
import { formatDate, formatTime } from '../utils/formatters';
import {
  GraduationCap,
  ArrowLeft,
  Phone,
  Mail,
  MapPin,
  Calendar,
  BookOpen,
  Award,
  AlertTriangle,
  Download,
  Clock,
  Layers,
  Edit,
  Plus,
  Trash2,
  CheckCircle2,
  CreditCard
} from 'lucide-react';

export const TeacherDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, language } = useLanguage();

  const [teacher, setTeacher] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [isIdCardOpen, setIsIdCardOpen] = useState(false);

  // Modals state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [isAddCertModalOpen, setIsAddCertModalOpen] = useState(false);
  const [isAddDiscModalOpen, setIsAddDiscModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  // Form states
  const [editForm, setEditForm] = useState({});
  const [assignForm, setAssignForm] = useState({
    assignmentType: 'subject', // 'subject' or 'class'
    class_id: '',
    subject_id: '',
    is_class_teacher: false
  });
  const [certForm, setCertForm] = useState({
    title: '',
    issuing_authority: '',
    issue_date: new Date().toISOString().slice(0, 10),
    certificate_type: 'Sanad / Ijazah',
    notes: '',
    file: null
  });
  const [discForm, setDiscForm] = useState({
    action_taken: 'Verbal Warning',
    incident_description: '',
    action_date: new Date().toISOString().slice(0, 10),
    status: 'active',
    remarks: ''
  });

  const fetchTeacher = async () => {
    try {
      setLoading(true);
      const res = await api.getTeacherById(id);
      if (res.success && res.data) {
        setTeacher(res.data);
        setEditForm({
          full_name_en: res.data.full_name_en || '',
          full_name_bn: res.data.full_name_bn || '',
          phone: res.data.phone || '',
          email: res.data.email || '',
          address: res.data.address || '',
          qualifications: res.data.qualifications || '',
          subject_specialization: res.data.subject_specialization || '',
          designation: res.data.designation || '',
          faculty_name: res.data.faculty_name || '',
          joining_date: res.data.joining_date ? res.data.joining_date.slice(0, 10) : '',
          employment_status: res.data.employment_status || 'active',
          notes: res.data.notes || ''
        });
      }
    } catch (err) {
      console.error('Failed to load teacher:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeacher();
  }, [id]);

  // Handler: Update Teacher
  const handleUpdateTeacher = async (e) => {
    e.preventDefault();
    setModalError('');
    try {
      setSubmitting(true);
      await api.updateTeacher(id, editForm);
      setIsEditModalOpen(false);
      fetchTeacher();
    } catch (err) {
      setModalError(err.message || 'Update failed');
    } finally {
      setSubmitting(false);
    }
  };

  // Handler: Assign Class or Subject
  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    setModalError('');
    try {
      setSubmitting(true);
      if (assignForm.assignmentType === 'subject') {
        if (!assignForm.subject_id) {
          setModalError('Please select a subject');
          return;
        }
        await api.assignTeacherSubject(id, assignForm.subject_id);
      } else {
        if (!assignForm.class_id) {
          setModalError('Please select a class');
          return;
        }
        await api.assignTeacherClass(id, assignForm.class_id, assignForm.is_class_teacher);
      }
      setIsAssignModalOpen(false);
      setAssignForm({ assignmentType: 'subject', class_id: '', subject_id: '', is_class_teacher: false });
      fetchTeacher();
    } catch (err) {
      setModalError(err.message || 'Assignment failed');
    } finally {
      setSubmitting(false);
    }
  };

  // Handler: Unassign Subject
  const handleUnassignSubject = async (subjectId) => {
    if (!window.confirm(language === 'bn' ? 'আপনি কি নিশ্চিতভাবে এই বিষয়টি শিক্ষক থেকে বাতিল করতে চান?' : 'Are you sure you want to unassign this subject?')) return;
    try {
      await api.unassignTeacherSubject(id, subjectId);
      fetchTeacher();
    } catch (err) {
      alert('Could not unassign subject: ' + err.message);
    }
  };

  // Handler: Unassign Class
  const handleUnassignClass = async (classId) => {
    if (!window.confirm(language === 'bn' ? 'আপনি কি নিশ্চিতভাবে এই শ্রেণিটি শিক্ষক থেকে বাতিল করতে চান?' : 'Are you sure you want to unassign this class?')) return;
    try {
      await api.unassignTeacherClass(id, classId);
      fetchTeacher();
    } catch (err) {
      alert('Could not unassign class: ' + err.message);
    }
  };

  // Handler: Add Certificate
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
      Object.entries(certForm).forEach(([k, v]) => {
        if (k === 'file' && v) data.append('file', v);
        else if (v !== null && v !== undefined) data.append(k, v);
      });
      await api.addTeacherCertificateDirect(id, data);
      setIsAddCertModalOpen(false);
      setCertForm({
        title: '',
        issuing_authority: '',
        issue_date: new Date().toISOString().slice(0, 10),
        certificate_type: 'Sanad / Ijazah',
        notes: '',
        file: null
      });
      fetchTeacher();
    } catch (err) {
      setModalError(err.message || 'Failed to add certificate');
    } finally {
      setSubmitting(false);
    }
  };

  // Handler: Add Disciplinary Action
  const handleAddDiscSubmit = async (e) => {
    e.preventDefault();
    setModalError('');
    if (!discForm.action_taken || !discForm.incident_description || !discForm.action_date) {
      setModalError('Please fill all mandatory fields');
      return;
    }
    try {
      setSubmitting(true);
      await api.addTeacherDisciplinaryDirect(id, discForm);
      setIsAddDiscModalOpen(false);
      setDiscForm({
        action_taken: 'Verbal Warning',
        incident_description: '',
        action_date: new Date().toISOString().slice(0, 10),
        status: 'active',
        remarks: ''
      });
      fetchTeacher();
    } catch (err) {
      setModalError(err.message || 'Failed to log disciplinary record');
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

  if (!teacher) {
    return (
      <div className="py-20 text-center space-y-3">
        <p className="text-slate-600 font-medium">Teacher profile not found.</p>
        <Button variant="secondary" size="sm" onClick={() => navigate('/teachers')}>
          {t('common.back')}
        </Button>
      </div>
    );
  }

  const facultyOptions = [
    'Department of Arabic & Islamic Studies',
    'Faculty of Tahfizul Quran',
    'Department of General Education',
    'Department of Quran & Hadith'
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Button
          variant="secondary"
          size="sm"
          icon={ArrowLeft}
          onClick={() => navigate('/teachers')}
        >
          {t('common.back')}
        </Button>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={CreditCard}
            onClick={() => setIsIdCardOpen(true)}
          >
            {language === 'bn' ? 'পরিচয়পত্র (ID Card)' : 'Faculty ID Card'}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={Edit}
            onClick={() => setIsEditModalOpen(true)}
          >
            {t('teachers.editTeacher')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={Plus}
            onClick={() => setIsAssignModalOpen(true)}
          >
            {t('teachers.assignClassAndSubject')}
          </Button>
        </div>
      </div>

      {/* Teacher Profile Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-2xl bg-emerald-50 border-2 border-emerald-500/20 overflow-hidden flex items-center justify-center text-emerald-700 shadow-xs shrink-0">
              {teacher.photo_url ? (
                <img src={getAssetUrl(teacher.photo_url)} alt="" className="w-full h-full object-cover" />
              ) : (
                <GraduationCap className="w-10 h-10 text-emerald-700" />
              )}
            </div>

            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl font-bold text-slate-900 font-bangla">
                  {teacher.full_name_bn}
                </h1>
                <Badge variant={`status-${teacher.employment_status}`}>
                  {t(`common.${teacher.employment_status}`)}
                </Badge>
              </div>

              <p className="text-sm font-semibold text-emerald-800 tracking-tight">
                {teacher.full_name_en}
              </p>

              <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-500">
                <span className="font-mono bg-slate-100 px-2.5 py-0.5 rounded-md font-semibold text-slate-700">
                  ID: {teacher.teacher_id}
                </span>
                <span className="font-semibold text-slate-800">
                  {teacher.designation}
                </span>
                <span className="text-emerald-700 font-medium">
                  {teacher.faculty_name}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="flex items-center gap-3 border-t sm:border-t-0 sm:border-l border-slate-100 pt-3 sm:pt-0 sm:pl-6 w-full sm:w-auto">
            <div className="text-center px-3">
              <span className="text-xl font-bold text-slate-900 font-mono block">
                {teacher.classes?.length || 0}
              </span>
              <span className="text-[11px] text-slate-500 font-medium">
                {language === 'bn' ? 'শ্রেণি' : 'Classes'}
              </span>
            </div>
            <div className="text-center px-3 border-l border-slate-100">
              <span className="text-xl font-bold text-emerald-700 font-mono block">
                {teacher.subjects?.length || 0}
              </span>
              <span className="text-[11px] text-slate-500 font-medium">
                {language === 'bn' ? 'বিষয়' : 'Subjects'}
              </span>
            </div>
            <div className="text-center px-3 border-l border-slate-100">
              <span className="text-xl font-bold text-blue-700 font-mono block">
                {teacher.schedules?.length || 0}
              </span>
              <span className="text-[11px] text-slate-500 font-medium">
                {language === 'bn' ? 'পিরিয়ড/সপ্তাহ' : 'Periods/Wk'}
              </span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 mt-8 border-b border-slate-100 pb-1 text-xs font-semibold overflow-x-auto">
          {[
            { key: 'overview', label: t('common.details'), icon: GraduationCap },
            { key: 'assignments', label: t('teachers.assignedClassesAndSubjects'), icon: Layers },
            { key: 'routine', label: t('academic.scheduleTitle'), icon: Calendar },
            { key: 'performance', label: 'Student Performance', icon: Award },
            { key: 'certificates', label: 'Credentials & Sanad', icon: Award },
            { key: 'disciplinary', label: 'Disciplinary Actions', icon: AlertTriangle }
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

      {/* ======================================================== */}
      {/* TAB 1: OVERVIEW */}
      {/* ======================================================== */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Academic Qualifications & Specialization
            </h3>
            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60">
                <span className="text-[11px] font-bold text-slate-500 block mb-1">
                  Qualifications & Degrees:
                </span>
                <p className="text-slate-800 font-semibold">{teacher.qualifications}</p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60">
                <span className="text-[11px] font-bold text-slate-500 block mb-1">
                  Subject Specialization:
                </span>
                <p className="text-emerald-800 font-bold text-sm">{teacher.subject_specialization}</p>
              </div>

              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Joining Date:</span>
                <span className="font-semibold text-slate-800">{formatDate(teacher.joining_date)}</span>
              </div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Contact & Address
            </h3>
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2 py-1.5 border-b border-slate-100">
                <Phone className="w-4 h-4 text-emerald-600" />
                <span className="font-mono font-bold text-slate-800">{teacher.phone}</span>
              </div>

              {teacher.email && (
                <div className="flex items-center gap-2 py-1.5 border-b border-slate-100">
                  <Mail className="w-4 h-4 text-slate-400" />
                  <span className="text-slate-700">{teacher.email}</span>
                </div>
              )}

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 mt-2">
                <span className="text-[11px] font-bold text-slate-500 block mb-1">Current Address:</span>
                <p className="text-slate-800 font-medium">{teacher.address}</p>
              </div>

              {teacher.notes && (
                <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200/60 text-amber-900 mt-2">
                  <span className="font-bold block mb-0.5">Notes:</span>
                  <p>{teacher.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: ASSIGNMENTS (Multiple Classes & Subjects) */}
      {/* ======================================================== */}
      {activeTab === 'assignments' && (
        <div className="space-y-6">
          {/* Top Bar for Assignments */}
          <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {language === 'bn' ? 'শিক্ষকের শ্রেণি ও বিষয় বণ্টন' : 'Teacher Classes & Subjects Distribution'}
              </h3>
              <p className="text-xs text-slate-500">
                {language === 'bn' ? 'এই শিক্ষক যেসব শ্রেণিতে এবং যেসব বিষয়ে দায়িত্ব পালন করছেন' : 'All classes and curriculum subjects assigned to this faculty member'}
              </p>
            </div>
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={() => setIsAssignModalOpen(true)}
            >
              {t('teachers.assignClassAndSubject')}
            </Button>
          </div>

          {/* Assigned Classes */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-600" />
              {t('teachers.assignedClasses')} ({teacher.classes?.length || 0})
            </h4>

            {(!teacher.classes || teacher.classes.length === 0) ? (
              <p className="text-xs text-slate-400 py-6 text-center italic">
                {t('teachers.noClassesAssigned')}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {teacher.classes.map(cls => (
                  <div
                    key={cls.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs flex items-center justify-between group hover:border-emerald-300 transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="font-bold text-slate-900 font-bangla text-xs">
                          {cls.name_bn || cls.name_en}
                        </span>
                        {cls.is_class_teacher ? (
                          <span className="text-[10px] bg-amber-100 text-amber-900 border border-amber-300 px-1.5 py-0.5 rounded-md font-bold">
                            {t('teachers.classTeacher')}
                          </span>
                        ) : (
                          <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-md font-medium">
                            {t('teachers.subjectTeacher')}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 font-mono">
                        Code: {cls.class_code} {cls.classroom ? `• Room: ${cls.classroom}` : ''}
                      </p>
                    </div>

                    <button
                      onClick={() => handleUnassignClass(cls.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                      title={t('teachers.unassignClass')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Assigned Subjects */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-600" />
              {t('teachers.assignedSubjects')} ({teacher.subjects?.length || 0})
            </h4>

            {(!teacher.subjects || teacher.subjects.length === 0) ? (
              <p className="text-xs text-slate-400 py-6 text-center italic">
                {t('teachers.noSubjectsAssigned')}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {teacher.subjects.map(s => (
                  <div
                    key={s.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs flex items-center justify-between group hover:border-emerald-300 transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="font-bold text-slate-900 font-bangla text-xs">
                          {s.name_bn}
                        </span>
                        <span className="text-[10px] bg-emerald-100/80 text-emerald-800 font-mono px-1.5 py-0.5 rounded">
                          {s.subject_code}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {s.name_en}
                      </p>
                      <span className="text-[10px] text-emerald-700 font-semibold block mt-1">
                        Class: {s.class_name_bn || s.class_name_en}
                      </span>
                    </div>

                    <button
                      onClick={() => handleUnassignSubject(s.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                      title={t('teachers.unassignSubject')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 3: ROUTINE TIMETABLE */}
      {/* ======================================================== */}
      {activeTab === 'routine' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Weekly Lecture Schedule</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {!teacher.schedules || teacher.schedules.length === 0 ? (
              <p className="text-xs text-slate-400 col-span-3 text-center py-6 italic">
                No scheduled routine slots assigned yet.
              </p>
            ) : (
              teacher.schedules.map(sch => (
                <div key={sch.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold uppercase text-emerald-800 text-[11px]">{sch.day_of_week}</span>
                    <span className="font-mono text-slate-500">{formatTime(sch.start_time)} - {formatTime(sch.end_time)}</span>
                  </div>
                  <p className="font-bold text-slate-900">{sch.subject_name_bn || sch.subject_name_en}</p>
                  <p className="text-slate-500 text-[11px]">Class: {sch.class_name_en} • Room: {sch.room_location || 'Main Hall'}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 4: PERFORMANCE (Section 8 of PDF) */}
      {/* ======================================================== */}
      {activeTab === 'performance' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs text-center">
              <span className="text-xs font-semibold text-slate-500 block">Total Student Evaluations</span>
              <span className="text-2xl font-bold text-slate-900 mt-1 block font-mono">
                {teacher.performanceSummary?.total_evaluations || 0}
              </span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs text-center">
              <span className="text-xs font-semibold text-emerald-700 block">Average Quiz Score (Taught Students)</span>
              <span className="text-2xl font-bold text-emerald-800 mt-1 block font-mono">
                {teacher.performanceSummary?.avg_quiz_percentage ? `${teacher.performanceSummary.avg_quiz_percentage}%` : 'N/A'}
              </span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs text-center">
              <span className="text-xs font-semibold text-blue-700 block">Average Exam Score (Taught Students)</span>
              <span className="text-2xl font-bold text-blue-800 mt-1 block font-mono">
                {teacher.performanceSummary?.avg_exam_percentage ? `${teacher.performanceSummary.avg_exam_percentage}%` : 'N/A'}
              </span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5">
            <h3 className="text-sm font-bold text-slate-900 mb-2">Assigned Curriculum Subjects</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {teacher.subjects?.map(s => (
                <div key={s.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-slate-900 font-bangla block">{s.name_bn}</span>
                    <span className="text-slate-600 block">{s.name_en} ({s.subject_code})</span>
                  </div>
                  <Badge variant="active">{s.class_name_en}</Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 5: CERTIFICATES & SANAD */}
      {/* ======================================================== */}
      {activeTab === 'certificates' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Credentials, Ijazah & Sanad Documents</h3>
              <p className="text-xs text-slate-500">Official certificates and qualification documents</p>
            </div>
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={() => setIsAddCertModalOpen(true)}
            >
              {t('teachers.addCertificate')}
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {!teacher.certificates || teacher.certificates.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 col-span-2 text-center italic">No certificates uploaded yet.</p>
            ) : (
              teacher.certificates.map(cert => (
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

      {/* ======================================================== */}
      {/* TAB 6: DISCIPLINARY */}
      {/* ======================================================== */}
      {activeTab === 'disciplinary' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Faculty Disciplinary Record</h3>
              <p className="text-xs text-slate-500">Official reprimands, administrative notes and status</p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              icon={Plus}
              onClick={() => setIsAddDiscModalOpen(true)}
            >
              {t('teachers.addDisciplinary')}
            </Button>
          </div>

          <div className="space-y-3">
            {!teacher.disciplinary || teacher.disciplinary.length === 0 ? (
              <p className="text-xs text-emerald-700 bg-emerald-50 p-4 rounded-xl text-center font-medium">
                Excellent Standing: No disciplinary actions recorded against this faculty member.
              </p>
            ) : (
              teacher.disciplinary.map(disc => (
                <div key={disc.id} className="p-4 rounded-xl border border-rose-200 bg-rose-50/40 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-rose-900">Action: {disc.action_taken}</span>
                    <span className="text-slate-500">{formatDate(disc.action_date)}</span>
                  </div>
                  <p className="text-slate-700">{disc.incident_description}</p>
                  {disc.remarks && (
                    <p className="text-[11px] text-slate-500 italic">Remarks: {disc.remarks}</p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 1: EDIT TEACHER PROFILE */}
      {/* ======================================================== */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title={t('teachers.editTeacher')}
        subtitle={`${teacher.full_name_bn} (${teacher.teacher_id})`}
        maxWidth="max-w-2xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsEditModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" loading={submitting} onClick={handleUpdateTeacher}>
              {t('common.save')}
            </Button>
          </>
        }
      >
        <form onSubmit={handleUpdateTeacher} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
          {modalError && (
            <div className="p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
              {modalError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('teachers.nameEn')}
              value={editForm.full_name_en}
              onChange={(e) => setEditForm({ ...editForm, full_name_en: e.target.value })}
              required
            />
            <Input
              label={t('teachers.nameBn')}
              value={editForm.full_name_bn}
              onChange={(e) => setEditForm({ ...editForm, full_name_bn: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('teachers.phone')}
              value={editForm.phone}
              onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
              required
            />
            <Input
              label={t('teachers.email')}
              type="email"
              value={editForm.email}
              onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('teachers.designation')}
              value={editForm.designation}
              onChange={(e) => setEditForm({ ...editForm, designation: e.target.value })}
              required
            />
            <Select
              label={t('teachers.faculty')}
              value={editForm.faculty_name}
              onChange={(e) => setEditForm({ ...editForm, faculty_name: e.target.value })}
              required
            >
              {facultyOptions.map(f => (
                <option key={f} value={f}>{f}</option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('teachers.specialization')}
              value={editForm.subject_specialization}
              onChange={(e) => setEditForm({ ...editForm, subject_specialization: e.target.value })}
              required
            />
            <Input
              label={t('teachers.joiningDate')}
              type="date"
              value={editForm.joining_date}
              onChange={(e) => setEditForm({ ...editForm, joining_date: e.target.value })}
              required
            />
          </div>

          <Input
            label={t('teachers.qualifications')}
            value={editForm.qualifications}
            onChange={(e) => setEditForm({ ...editForm, qualifications: e.target.value })}
            required
          />

          <Input
            label={t('teachers.address')}
            value={editForm.address}
            onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
            required
          />
        </form>
      </Modal>

      {/* ======================================================== */}
      {/* MODAL 2: ASSIGN CLASS & SUBJECT */}
      {/* ======================================================== */}
      <Modal
        isOpen={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        title={t('teachers.assignClassAndSubject')}
        subtitle={teacher.full_name_bn}
        maxWidth="max-w-md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsAssignModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" loading={submitting} onClick={handleAssignSubmit}>
              {t('common.save')}
            </Button>
          </>
        }
      >
        <form onSubmit={handleAssignSubmit} className="space-y-4">
          {modalError && (
            <div className="p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
              {modalError}
            </div>
          )}

          {/* Type of assignment toggle */}
          <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setAssignForm({ ...assignForm, assignmentType: 'subject' })}
              className={`flex-1 py-1.5 rounded-lg transition-colors ${
                assignForm.assignmentType === 'subject'
                  ? 'bg-white text-emerald-800 shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {language === 'bn' ? 'পাঠদানের বিষয় নির্ধারণ' : 'Assign Subject'}
            </button>
            <button
              type="button"
              onClick={() => setAssignForm({ ...assignForm, assignmentType: 'class' })}
              className={`flex-1 py-1.5 rounded-lg transition-colors ${
                assignForm.assignmentType === 'class'
                  ? 'bg-white text-emerald-800 shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {language === 'bn' ? 'পাঠদানের শ্রেণি নির্ধারণ' : 'Assign Class'}
            </button>
          </div>

          {assignForm.assignmentType === 'subject' ? (
            <div>
              <Select
                label={language === 'bn' ? 'বিষয় নির্বাচন করুন' : 'Select Subject'}
                value={assignForm.subject_id}
                onChange={(e) => setAssignForm({ ...assignForm, subject_id: e.target.value })}
                required
              >
                <option value="">{language === 'bn' ? '-- বিষয় নির্বাচন করুন --' : '-- Choose Subject --'}</option>
                {(teacher.allAvailableSubjects || []).map(s => {
                  const cls = (teacher.allAvailableClasses || []).find(c => c.id === s.class_id);
                  return (
                    <option key={s.id} value={s.id}>
                      {s.name_bn} ({s.subject_code}) — {cls ? (cls.name_bn || cls.name_en) : 'All'}
                    </option>
                  );
                })}
              </Select>
            </div>
          ) : (
            <div className="space-y-3">
              <Select
                label={language === 'bn' ? 'শ্রেণি নির্বাচন করুন' : 'Select Class'}
                value={assignForm.class_id}
                onChange={(e) => setAssignForm({ ...assignForm, class_id: e.target.value })}
                required
              >
                <option value="">{language === 'bn' ? '-- শ্রেণি নির্বাচন করুন --' : '-- Choose Class --'}</option>
                {(teacher.allAvailableClasses || []).map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name_bn || c.name_en} ({c.class_code})
                  </option>
                ))}
              </Select>

              <label className="flex items-center gap-2 p-3 bg-amber-50/60 border border-amber-200/80 rounded-xl cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={assignForm.is_class_teacher}
                  onChange={(e) => setAssignForm({ ...assignForm, is_class_teacher: e.target.checked })}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <div>
                  <span className="font-bold text-amber-950 block">
                    {language === 'bn' ? 'প্রধান শ্রেণি শিক্ষক হিসেবে নির্ধারণ করুন' : 'Assign as Official Class Teacher'}
                  </span>
                  <span className="text-[11px] text-amber-800">
                    {language === 'bn' ? 'এই শিক্ষক উক্ত শ্রেণির প্রধান তত্ত্বাবধায়ক হবেন' : 'Teacher will be the primary class coordinator'}
                  </span>
                </div>
              </label>
            </div>
          )}
        </form>
      </Modal>

      {/* ======================================================== */}
      {/* MODAL 3: ADD CERTIFICATE / SANAD */}
      {/* ======================================================== */}
      <Modal
        isOpen={isAddCertModalOpen}
        onClose={() => setIsAddCertModalOpen(false)}
        title={t('teachers.addCertificate')}
        subtitle={teacher.full_name_bn}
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
            label={t('teachers.certificateTitle')}
            placeholder="e.g. Sanad in 10 Qira'at, Dawra-e-Hadith Mumtaz"
            value={certForm.title}
            onChange={(e) => setCertForm({ ...certForm, title: e.target.value })}
            required
          />

          <Input
            label={t('teachers.issuingAuthority')}
            placeholder="e.g. Befaqul Madarisil Arabia Bangladesh, Islamic University"
            value={certForm.issuing_authority}
            onChange={(e) => setCertForm({ ...certForm, issuing_authority: e.target.value })}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label={t('teachers.issueDate')}
              type="date"
              value={certForm.issue_date}
              onChange={(e) => setCertForm({ ...certForm, issue_date: e.target.value })}
              required
            />
            <Input
              label="Type / Category"
              placeholder="e.g. Sanad, Ijazah, Degree"
              value={certForm.certificate_type}
              onChange={(e) => setCertForm({ ...certForm, certificate_type: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Certificate Document / Attachment (PDF or Image)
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
      {/* MODAL 4: LOG DISCIPLINARY ACTION */}
      {/* ======================================================== */}
      <Modal
        isOpen={isAddDiscModalOpen}
        onClose={() => setIsAddDiscModalOpen(false)}
        title={t('teachers.addDisciplinary')}
        subtitle={teacher.full_name_bn}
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
            label={t('teachers.actionTaken')}
            value={discForm.action_taken}
            onChange={(e) => setDiscForm({ ...discForm, action_taken: e.target.value })}
            required
          >
            <option value="Verbal Warning">Verbal Warning (মৌখিক সতর্কবার্তা)</option>
            <option value="Written Notice">Written Notice (লিখিত নোটিশ)</option>
            <option value="Show-Cause Notice">Show-Cause Notice (কারণ দর্শানোর নোটিশ)</option>
            <option value="Administrative Review">Administrative Review (প্রশাসনিক পর্যালোচনা)</option>
            <option value="Temporary Suspension">Temporary Suspension (সাময়িক বরখাস্ত)</option>
          </Select>

          <Input
            label={t('teachers.actionDate')}
            type="date"
            value={discForm.action_date}
            onChange={(e) => setDiscForm({ ...discForm, action_date: e.target.value })}
            required
          />

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t('teachers.incidentDescription')}
            </label>
            <textarea
              rows={3}
              value={discForm.incident_description}
              onChange={(e) => setDiscForm({ ...discForm, incident_description: e.target.value })}
              placeholder="Describe incident or administrative reason..."
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
              required
            />
          </div>

          <Input
            label="Remarks / Resolution"
            placeholder="Resolution or additional remarks"
            value={discForm.remarks}
            onChange={(e) => setDiscForm({ ...discForm, remarks: e.target.value })}
          />
        </form>
      </Modal>

      {/* Teacher ID Card Modal */}
      <TeacherIDCardModal
        isOpen={isIdCardOpen}
        onClose={() => setIsIdCardOpen(false)}
        teacher={teacher}
        t={t}
      />
    </div>
  );
};
