import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';
import { PageHeader } from '../components/common/PageHeader';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { Modal } from '../components/common/Modal';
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
  CheckCircle,
  XCircle,
  User
} from 'lucide-react';

export const Teachers = () => {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ totalPages: 1, total: 0 });

  // Filters
  const [search, setSearch] = useState('');
  const [selectedFaculty, setSelectedFaculty] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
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
    photo: null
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

  useEffect(() => {
    fetchTeachers();
  }, [page, search, selectedFaculty, selectedStatus]);

  useEffect(() => {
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
        } else if (v !== null && v !== undefined) {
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
          onClick={() => setIsAddModalOpen(true)}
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
                <th className="px-5 py-3.5">{t('teachers.specialization')}</th>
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
                        <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 overflow-hidden flex items-center justify-center text-emerald-700 font-bold">
                          {teacher.photo_url ? (
                            <img src={teacher.photo_url} alt="" className="w-full h-full object-cover" />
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

                    <td className="px-5 py-3.5">
                      <span className="font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded text-[11px]">
                        {teacher.subject_specialization}
                      </span>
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
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                          title={t('common.view')}
                        >
                          <Eye className="w-4 h-4" />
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
      {/* NEW TEACHER REGISTRATION MODAL (Phase 1 Section 3) */}
      {/* ======================================================== */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title={t('teachers.addTeacher')}
        subtitle="MNA-IDM Faculty Registration (Phase 1)"
        maxWidth="max-w-2xl"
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
        <form onSubmit={handleCreateTeacher} className="space-y-4">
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
    </div>
  );
};
