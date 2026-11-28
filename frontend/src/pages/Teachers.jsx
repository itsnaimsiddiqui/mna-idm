import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { api, getAssetUrl } from '../services/api';
import { PageHeader } from '../components/common/PageHeader';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { Modal } from '../components/common/Modal';
import { TeacherIDCardModal } from '../components/teachers/TeacherIDCardModal';
import { exportToCsv } from '../utils/exportUtils';
import { formatDate } from '../utils/formatters';
import {
  GraduationCap,
  Search,
  Download,
  UserPlus,
  Phone,
  Mail,
  BookOpen,
  Calendar,
  Eye,
  Edit,
  CheckCircle,
  XCircle,
  Layers,
  Award,
  CreditCard
} from 'lucide-react';

export const Teachers = () => {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [teachers, setTeachers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ totalPages: 1, total: 0 });

  // Filters
  const [search, setSearch] = useState('');
  const [selectedFaculty, setSelectedFaculty] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [idCardTeacher, setIdCardTeacher] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const initialForm = {
    full_name_en: '',
    full_name_bn: '',
    phone: '',
    email: '',
    address: '',
    qualifications: '',
    subject_specialization: '',
    designation: 'Senior Teacher',
    faculty_name: 'Department of Arabic & Islamic Studies',
    joining_date: new Date().toISOString().slice(0, 10),
    notes: '',
    photo: null,
    selectedClasses: [],
    selectedSubjects: [],
    classTeacherClassId: ''
  };

  const [formData, setFormData] = useState(initialForm);

  const fetchTeachers = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 10,
        search,
        faculty: selectedFaculty,
        status: selectedStatus
      };
      const res = await api.getTeachers(params);
      if (res.success) {
        setTeachers(res.data);
        if (res.meta) setMeta(res.meta);
      }
    } catch (err) {
      console.error('Failed to fetch teachers:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAuxiliaryData = async () => {
    try {
      const [clsRes, subRes] = await Promise.all([
        api.getClasses(),
        api.getSubjects()
      ]);
      if (clsRes.success) setClasses(clsRes.data || []);
      if (subRes.success) setSubjects(subRes.data || []);
    } catch (err) {
      console.error('Failed to fetch classes/subjects:', err);
    }
  };

  useEffect(() => {
    fetchTeachers();
  }, [page, search, selectedFaculty, selectedStatus]);

  useEffect(() => {
    fetchAuxiliaryData();
    if (searchParams.get('action') === 'new') {
      setIsAddModalOpen(true);
    }
  }, []);

  const handleStatusToggle = async (teacher) => {
    const nextStatus = teacher.employment_status === 'active' ? 'inactive' : 'active';
    try {
      await api.updateTeacherStatus(teacher.id, nextStatus);
      fetchTeachers();
    } catch (err) {
      alert('Could not update status: ' + err.message);
    }
  };

  const handleOpenEdit = (teacher) => {
    setEditingTeacher(teacher);
    const assignedClassIds = (teacher.assigned_classes || []).map(c => c.id);
    const assignedSubjectIds = (teacher.assigned_subjects || []).map(s => s.id);
    const ctClass = (teacher.assigned_classes || []).find(c => c.is_class_teacher);

    setFormData({
      full_name_en: teacher.full_name_en || '',
      full_name_bn: teacher.full_name_bn || '',
      phone: teacher.phone || '',
      email: teacher.email || '',
      address: teacher.address || '',
      qualifications: teacher.qualifications || '',
      subject_specialization: teacher.subject_specialization || '',
      designation: teacher.designation || 'Senior Teacher',
      faculty_name: teacher.faculty_name || 'Department of Arabic & Islamic Studies',
      joining_date: teacher.joining_date ? teacher.joining_date.slice(0, 10) : new Date().toISOString().slice(0, 10),
      notes: teacher.notes || '',
      photo: null,
      selectedClasses: assignedClassIds,
      selectedSubjects: assignedSubjectIds,
      classTeacherClassId: ctClass ? String(ctClass.id) : ''
    });
    setErrorMsg('');
    setIsEditModalOpen(true);
  };

  const handleExportCsv = () => {
    const headers = [
      { label: 'Teacher ID', key: 'teacher_id' },
      { label: 'Name (EN)', key: 'full_name_en' },
      { label: 'Name (BN)', key: 'full_name_bn' },
      { label: 'Designation', key: 'designation' },
      { label: 'Faculty', key: 'faculty_name' },
      { label: 'Specialization', key: 'subject_specialization' },
      { label: 'Phone', key: 'phone' },
      { label: 'Joining Date', key: 'joining_date' },
      { label: 'Status', key: 'employment_status' }
    ];
    exportToCsv('MNA_IDM_Teachers_Faculty', teachers, headers);
  };

  const handleCreateTeacher = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!formData.full_name_en || !formData.full_name_bn || !formData.phone || !formData.qualifications || !formData.subject_specialization) {
      setErrorMsg(language === 'bn' ? 'সকল আবশ্যক তথ্য পূরণ করুন।' : 'Please fill all required fields');
      return;
    }

    try {
      setSubmitting(true);
      const data = new FormData();
      Object.entries(formData).forEach(([k, v]) => {
        if (k === 'photo' && v) {
          data.append('photo', v);
        } else if (k === 'selectedClasses') {
          data.append('class_ids', v.join(','));
        } else if (k === 'selectedSubjects') {
          data.append('subject_ids', v.join(','));
        } else if (k === 'classTeacherClassId') {
          if (v) data.append('class_teacher_class_id', v);
        } else if (v !== null && v !== undefined && k !== 'selectedClasses' && k !== 'selectedSubjects') {
          data.append(k, v);
        }
      });

      await api.createTeacher(data);
      setIsAddModalOpen(false);
      setFormData(initialForm);
      fetchTeachers();
    } catch (err) {
      setErrorMsg(err.message || 'Teacher registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateTeacher = async (e) => {
    e.preventDefault();
    if (!editingTeacher) return;
    setErrorMsg('');

    try {
      setSubmitting(true);
      const payload = {
        full_name_en: formData.full_name_en,
        full_name_bn: formData.full_name_bn,
        phone: formData.phone,
        email: formData.email,
        address: formData.address,
        qualifications: formData.qualifications,
        subject_specialization: formData.subject_specialization,
        designation: formData.designation,
        faculty_name: formData.faculty_name,
        joining_date: formData.joining_date,
        notes: formData.notes,
        class_ids: formData.selectedClasses,
        subject_ids: formData.selectedSubjects,
        class_teacher_class_id: formData.classTeacherClassId || null
      };

      await api.updateTeacher(editingTeacher.id, payload);
      setIsEditModalOpen(false);
      setEditingTeacher(null);
      setFormData(initialForm);
      fetchTeachers();
    } catch (err) {
      setErrorMsg(err.message || 'Teacher update failed');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleClassSelection = (classId) => {
    setFormData(prev => {
      const exists = prev.selectedClasses.includes(classId);
      const nextClasses = exists 
        ? prev.selectedClasses.filter(id => id !== classId)
        : [...prev.selectedClasses, classId];
      
      const nextCT = nextClasses.includes(Number(prev.classTeacherClassId)) 
        ? prev.classTeacherClassId 
        : '';

      return {
        ...prev,
        selectedClasses: nextClasses,
        classTeacherClassId: nextCT
      };
    });
  };

  const toggleSubjectSelection = (subjectId) => {
    setFormData(prev => {
      const exists = prev.selectedSubjects.includes(subjectId);
      return {
        ...prev,
        selectedSubjects: exists
          ? prev.selectedSubjects.filter(id => id !== subjectId)
          : [...prev.selectedSubjects, subjectId]
      };
    });
  };

  const facultyOptions = [
    'Department of Arabic & Islamic Studies',
    'Faculty of Tahfizul Quran',
    'Department of General Education',
    'Department of Quran & Hadith'
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('teachers.title')}
        subtitle={t('teachers.subtitle')}
      >
        <Button
          variant="secondary"
          size="sm"
          icon={Download}
          onClick={handleExportCsv}
        >
          {t('common.exportCsv')}
        </Button>
        <Button
          variant="primary"
          size="sm"
          icon={UserPlus}
          onClick={() => { setFormData(initialForm); setIsAddModalOpen(true); }}
        >
          {t('teachers.addTeacher')}
        </Button>
      </PageHeader>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row items-center gap-3 justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder={language === 'bn' ? 'নাম, আইডি, বিষয় বা ফোন...' : 'Search by name, ID, subject, phone...'}
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-colors"
          />
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <select
            value={selectedFaculty}
            onChange={(e) => { setSelectedFaculty(e.target.value); setPage(1); }}
            className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
          >
            <option value="">{t('common.all')} {t('teachers.faculty')}</option>
            {facultyOptions.map(f => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => { setSelectedStatus(e.target.value); setPage(1); }}
            className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
          >
            <option value="">{t('common.all')} {t('common.status')}</option>
            <option value="active">{t('common.active')}</option>
            <option value="inactive">{t('common.inactive')}</option>
            <option value="on_leave">{t('common.onLeave')}</option>
            <option value="resigned">{t('common.resigned')}</option>
          </select>
        </div>
      </div>

      {/* Teachers Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50/70 border-b border-slate-100 text-slate-500 uppercase tracking-wider text-[11px] font-semibold">
              <tr>
                <th className="px-5 py-3.5">{t('teachers.teacherId')}</th>
                <th className="px-5 py-3.5">{t('teachers.nameBn')} & {t('teachers.nameEn')}</th>
                <th className="px-5 py-3.5">{t('teachers.designation')} & {t('teachers.faculty')}</th>
                <th className="px-5 py-3.5">{t('teachers.assignedClasses')} & {t('teachers.assignedSubjects')}</th>
                <th className="px-5 py-3.5">{t('teachers.phone')}</th>
                <th className="px-5 py-3.5">{t('common.status')}</th>
                <th className="px-5 py-3.5 text-right">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="text-center py-8 text-slate-400">
                    {t('common.loading')}
                  </td>
                </tr>
              ) : teachers.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-8 text-slate-400">
                    {t('common.noRecords')}
                  </td>
                </tr>
              ) : (
                teachers.map((teacher) => (
                  <tr key={teacher.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-3.5 font-mono font-semibold text-emerald-800">
                      {teacher.teacher_id}
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 overflow-hidden flex items-center justify-center text-emerald-700 font-bold shrink-0">
                          {teacher.photo_url ? (
                            <img src={getAssetUrl(teacher.photo_url)} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <GraduationCap className="w-4 h-4 text-emerald-700" />
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 font-bangla text-xs">
                            {teacher.full_name_bn}
                          </p>
                          <p className="text-[11px] text-slate-500 font-medium">
                            {teacher.full_name_en}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-800">{teacher.designation}</p>
                      <p className="text-[10px] text-slate-400">{teacher.faculty_name}</p>
                    </td>

                    {/* Multi-Class & Multi-Subject Column */}
                    <td className="px-5 py-3.5">
                      <div className="space-y-1.5 max-w-xs">
                        {/* Classes Badges */}
                        <div className="flex flex-wrap gap-1 items-center">
                          {(!teacher.assigned_classes || teacher.assigned_classes.length === 0) ? (
                            <span className="text-[10px] text-slate-400 italic">No classes assigned</span>
                          ) : (
                            teacher.assigned_classes.map(cls => (
                              <span
                                key={cls.id}
                                className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                                  cls.is_class_teacher
                                    ? 'bg-amber-100/80 text-amber-900 border border-amber-300'
                                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                }`}
                                title={cls.is_class_teacher ? 'Class Teacher (শ্রেণি শিক্ষক)' : 'Subject Faculty'}
                              >
                                {cls.name_bn || cls.name_en}
                                {cls.is_class_teacher && (
                                  <span className="text-[9px] bg-amber-200 text-amber-900 px-1 rounded">CT</span>
                                )}
                              </span>
                            ))
                          )}
                        </div>

                        {/* Subjects Summary */}
                        <div className="flex flex-wrap gap-1 items-center text-[10px] text-slate-500">
                          {(!teacher.assigned_subjects || teacher.assigned_subjects.length === 0) ? (
                            <span className="text-[10px] text-slate-400 italic">No subjects</span>
                          ) : (
                            <>
                              <span className="font-medium text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
                                {teacher.assigned_subjects.length} {language === 'bn' ? 'টি বিষয়' : 'subjects'}:
                              </span>
                              <span className="truncate max-w-[180px] text-slate-600">
                                {teacher.assigned_subjects.map(s => s.name_bn || s.name_en).slice(0, 3).join(', ')}
                                {teacher.assigned_subjects.length > 3 && ` +${teacher.assigned_subjects.length - 3}`}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-3.5 font-mono text-slate-700">
                      {teacher.phone}
                    </td>

                    <td className="px-5 py-3.5">
                      <Badge variant={`status-${teacher.employment_status}`}>
                        {t(`common.${teacher.employment_status}`)}
                      </Badge>
                    </td>

                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => navigate(`/teachers/${teacher.id}`)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                          title={t('common.view')}
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setIdCardTeacher(teacher)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-amber-700 hover:bg-amber-50 transition-colors"
                          title={language === 'bn' ? 'পরিচয়পত্র ডাউনলোড' : 'Faculty ID Card'}
                        >
                          <CreditCard className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(teacher)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50 transition-colors"
                          title={t('teachers.editTeacher')}
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleStatusToggle(teacher)}
                          className={`p-1.5 rounded-lg transition-colors ${
                            teacher.employment_status === 'active' 
                              ? 'text-slate-400 hover:text-amber-600 hover:bg-amber-50' 
                              : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'
                          }`}
                          title={teacher.employment_status === 'active' ? 'Deactivate' : 'Activate'}
                        >
                          {teacher.employment_status === 'active' ? <XCircle className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-slate-100 bg-slate-50/50 text-xs text-slate-500">
          <span>
            {t('common.showing')} {teachers.length} {t('common.records')} ({t('common.page')} {page} {t('common.of')} {meta.totalPages})
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage(p => p - 1)}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= meta.totalPages}
              onClick={() => setPage(p => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 1. NEW TEACHER REGISTRATION MODAL (Phase 1 Section 3) */}
      {/* ======================================================== */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title={t('teachers.addTeacher')}
        subtitle="MNA-IDM Faculty Registration & Multi-Class Assignment (Phase 1)"
        maxWidth="max-w-3xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsAddModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              loading={submitting}
              onClick={handleCreateTeacher}
            >
              {t('common.save')}
            </Button>
          </>
        }
      >
        <form onSubmit={handleCreateTeacher} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          {errorMsg && (
            <div className="p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('teachers.nameEn')}
              placeholder="e.g. Mowlana Abdul Halim"
              value={formData.full_name_en}
              onChange={(e) => setFormData({ ...formData, full_name_en: e.target.value })}
              required
            />
            <Input
              label={t('teachers.nameBn')}
              placeholder="যেমন: মাওলানা আব্দুল হালিম"
              value={formData.full_name_bn}
              onChange={(e) => setFormData({ ...formData, full_name_bn: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('teachers.phone')}
              placeholder="01711223344"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              required
            />
            <Input
              label={t('teachers.email')}
              type="email"
              placeholder="teacher@mna-idm.edu.bd"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('teachers.designation')}
              placeholder="e.g. Senior Teacher, Head Mowlana"
              value={formData.designation}
              onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
              required
            />
            <Select
              label={t('teachers.faculty')}
              value={formData.faculty_name}
              onChange={(e) => setFormData({ ...formData, faculty_name: e.target.value })}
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
              placeholder="e.g. Hadith Sharif & Fiqh, Quran Memorization"
              value={formData.subject_specialization}
              onChange={(e) => setFormData({ ...formData, subject_specialization: e.target.value })}
              required
            />
            <Input
              label={t('teachers.joiningDate')}
              type="date"
              value={formData.joining_date}
              onChange={(e) => setFormData({ ...formData, joining_date: e.target.value })}
              required
            />
          </div>

          <Input
            label={t('teachers.qualifications')}
            placeholder="e.g. Dawra-e-Hadith (Kamil), B.A. (Hons) in Islamic Studies, Sanad in Qira'at"
            value={formData.qualifications}
            onChange={(e) => setFormData({ ...formData, qualifications: e.target.value })}
            required
          />

          <Input
            label={t('teachers.address')}
            placeholder="Current residential address or Staff Quarters"
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            required
          />

          {/* ============================================ */}
          {/* MULTI-CLASS ASSIGNMENT SECTION */}
          {/* ============================================ */}
          <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-emerald-600" />
                  {language === 'bn' ? 'পাঠদানের শ্রেণিসমূহ নির্বাচন করুন (একাধিক শ্রেণি)' : 'Assign Classes (Multiple Selection)'}
                </h4>
                <p className="text-[11px] text-slate-500">
                  {language === 'bn' ? 'এই শিক্ষক যেসব শ্রেণিতে পাঠদান করাবেন তা টিক দিন' : 'Select all classes this teacher is assigned to teach'}
                </p>
              </div>
              <span className="text-xs font-bold text-emerald-700 font-mono">
                {formData.selectedClasses.length} {language === 'bn' ? 'টি নির্বাচিত' : 'selected'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto">
              {classes.map(c => {
                const isSelected = formData.selectedClasses.includes(c.id);
                return (
                  <label
                    key={c.id}
                    onClick={() => toggleClassSelection(c.id)}
                    className={`flex items-center gap-2.5 p-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                      isSelected 
                        ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950 font-semibold' 
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100/60'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => {}}
                      className="rounded text-emerald-600 focus:ring-emerald-500"
                    />
                    <div className="truncate">
                      <span className="block font-bangla">{c.name_bn || c.name_en}</span>
                      <span className="text-[10px] text-slate-400 font-mono">{c.class_code}</span>
                    </div>
                  </label>
                );
              })}
            </div>

            {/* Official Class Teacher Option */}
            {formData.selectedClasses.length > 0 && (
              <div className="pt-2 border-t border-slate-200">
                <Select
                  label={language === 'bn' ? 'প্রধান শ্রেণি শিক্ষক (শ্রেণি নির্বাচন করুন)' : 'Official Class Teacher For (Optional)'}
                  value={formData.classTeacherClassId}
                  onChange={(e) => setFormData({ ...formData, classTeacherClassId: e.target.value })}
                >
                  <option value="">{language === 'bn' ? 'কোনো শ্রেণির শ্রেণি শিক্ষক নন' : 'Not assigned as Class Teacher'}</option>
                  {classes
                    .filter(c => formData.selectedClasses.includes(c.id))
                    .map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name_bn || c.name_en} ({c.class_code})
                      </option>
                    ))}
                </Select>
              </div>
            )}
          </div>

          {/* ============================================ */}
          {/* MULTI-SUBJECT ASSIGNMENT SECTION */}
          {/* ============================================ */}
          <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-emerald-600" />
                  {language === 'bn' ? 'পাঠদানের বিষয়সমূহ নির্বাচন করুন (একাধিক বিষয়)' : 'Assign Subjects (Multiple Selection)'}
                </h4>
                <p className="text-[11px] text-slate-500">
                  {language === 'bn' ? 'এই শিক্ষক যেসব বিষয় পড়াবেন তা টিক দিন' : 'Select all subjects this teacher is responsible for teaching'}
                </p>
              </div>
              <span className="text-xs font-bold text-emerald-700 font-mono">
                {formData.selectedSubjects.length} {language === 'bn' ? 'টি নির্বাচিত' : 'selected'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto">
              {subjects.map(s => {
                const isSelected = formData.selectedSubjects.includes(s.id);
                const cls = classes.find(c => c.id === s.class_id);
                return (
                  <label
                    key={s.id}
                    onClick={() => toggleSubjectSelection(s.id)}
                    className={`flex items-center gap-2.5 p-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                      isSelected 
                        ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950 font-semibold' 
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100/60'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => {}}
                      className="rounded text-emerald-600 focus:ring-emerald-500"
                    />
                    <div className="truncate">
                      <span className="block font-bangla">{s.name_bn}</span>
                      <span className="text-[10px] text-slate-500 font-medium">
                        {s.name_en} • <span className="text-emerald-700">{cls ? (cls.name_bn || cls.name_en) : 'All'}</span>
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Profile Photo ({t('common.optional')})
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setFormData({ ...formData, photo: e.target.files[0] })}
              className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100"
            />
          </div>
        </form>
      </Modal>

      {/* ======================================================== */}
      {/* 2. EDIT TEACHER PROFILE & ASSIGNMENTS MODAL */}
      {/* ======================================================== */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => { setIsEditModalOpen(false); setEditingTeacher(null); }}
        title={t('teachers.editTeacher')}
        subtitle={editingTeacher ? `${editingTeacher.full_name_bn} (${editingTeacher.teacher_id})` : ''}
        maxWidth="max-w-3xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => { setIsEditModalOpen(false); setEditingTeacher(null); }}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              loading={submitting}
              onClick={handleUpdateTeacher}
            >
              {t('common.save')}
            </Button>
          </>
        }
      >
        <form onSubmit={handleUpdateTeacher} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          {errorMsg && (
            <div className="p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('teachers.nameEn')}
              value={formData.full_name_en}
              onChange={(e) => setFormData({ ...formData, full_name_en: e.target.value })}
              required
            />
            <Input
              label={t('teachers.nameBn')}
              value={formData.full_name_bn}
              onChange={(e) => setFormData({ ...formData, full_name_bn: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('teachers.phone')}
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              required
            />
            <Input
              label={t('teachers.email')}
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('teachers.designation')}
              value={formData.designation}
              onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
              required
            />
            <Select
              label={t('teachers.faculty')}
              value={formData.faculty_name}
              onChange={(e) => setFormData({ ...formData, faculty_name: e.target.value })}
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
              value={formData.subject_specialization}
              onChange={(e) => setFormData({ ...formData, subject_specialization: e.target.value })}
              required
            />
            <Input
              label={t('teachers.joiningDate')}
              type="date"
              value={formData.joining_date}
              onChange={(e) => setFormData({ ...formData, joining_date: e.target.value })}
              required
            />
          </div>

          <Input
            label={t('teachers.qualifications')}
            value={formData.qualifications}
            onChange={(e) => setFormData({ ...formData, qualifications: e.target.value })}
            required
          />

          <Input
            label={t('teachers.address')}
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            required
          />

          {/* EDIT MULTI-CLASS ASSIGNMENT */}
          <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-emerald-600" />
                  {language === 'bn' ? 'পাঠদানের শ্রেণিসমূহ (একাধিক শ্রেণি)' : 'Assigned Classes (Multiple Selection)'}
                </h4>
                <p className="text-[11px] text-slate-500">
                  {language === 'bn' ? 'যেসব শ্রেণিতে পাঠদান করবেন তা নির্বাচন করুন' : 'Select all classes this teacher is assigned to'}
                </p>
              </div>
              <span className="text-xs font-bold text-emerald-700 font-mono">
                {formData.selectedClasses.length} {language === 'bn' ? 'টি নির্বাচিত' : 'selected'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto">
              {classes.map(c => {
                const isSelected = formData.selectedClasses.includes(c.id);
                return (
                  <label
                    key={c.id}
                    onClick={() => toggleClassSelection(c.id)}
                    className={`flex items-center gap-2.5 p-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                      isSelected 
                        ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950 font-semibold' 
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100/60'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => {}}
                      className="rounded text-emerald-600 focus:ring-emerald-500"
                    />
                    <div className="truncate">
                      <span className="block font-bangla">{c.name_bn || c.name_en}</span>
                      <span className="text-[10px] text-slate-400 font-mono">{c.class_code}</span>
                    </div>
                  </label>
                );
              })}
            </div>

            {/* Official Class Teacher Option */}
            {formData.selectedClasses.length > 0 && (
              <div className="pt-2 border-t border-slate-200">
                <Select
                  label={language === 'bn' ? 'প্রধান শ্রেণি শিক্ষক হিসেবে নির্ধারিত শ্রেণি' : 'Official Class Teacher For'}
                  value={formData.classTeacherClassId}
                  onChange={(e) => setFormData({ ...formData, classTeacherClassId: e.target.value })}
                >
                  <option value="">{language === 'bn' ? 'কোনো শ্রেণির শ্রেণি শিক্ষক নন' : 'Not assigned as Class Teacher'}</option>
                  {classes
                    .filter(c => formData.selectedClasses.includes(c.id))
                    .map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name_bn || c.name_en} ({c.class_code})
                      </option>
                    ))}
                </Select>
              </div>
            )}
          </div>

          {/* EDIT MULTI-SUBJECT ASSIGNMENT */}
          <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-emerald-600" />
                  {language === 'bn' ? 'পাঠদানের বিষয়সমূহ (একাধিক বিষয়)' : 'Assigned Subjects (Multiple Selection)'}
                </h4>
                <p className="text-[11px] text-slate-500">
                  {language === 'bn' ? 'যেসব বিষয় পড়াবেন তা নির্বাচন করুন' : 'Select all subjects this teacher teaches'}
                </p>
              </div>
              <span className="text-xs font-bold text-emerald-700 font-mono">
                {formData.selectedSubjects.length} {language === 'bn' ? 'টি নির্বাচিত' : 'selected'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto">
              {subjects.map(s => {
                const isSelected = formData.selectedSubjects.includes(s.id);
                const cls = classes.find(c => c.id === s.class_id);
                return (
                  <label
                    key={s.id}
                    onClick={() => toggleSubjectSelection(s.id)}
                    className={`flex items-center gap-2.5 p-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                      isSelected 
                        ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950 font-semibold' 
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100/60'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => {}}
                      className="rounded text-emerald-600 focus:ring-emerald-500"
                    />
                    <div className="truncate">
                      <span className="block font-bangla">{s.name_bn}</span>
                      <span className="text-[10px] text-slate-500 font-medium">
                        {s.name_en} • <span className="text-emerald-700">{cls ? (cls.name_bn || cls.name_en) : 'All'}</span>
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </form>
      </Modal>

      {/* Teacher ID Card Modal */}
      <TeacherIDCardModal
        isOpen={!!idCardTeacher}
        onClose={() => setIdCardTeacher(null)}
        teacher={idCardTeacher}
        t={t}
      />
    </div>
  );
};
