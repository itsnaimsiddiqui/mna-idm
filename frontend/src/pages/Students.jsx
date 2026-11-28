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
import { IDCardModal } from '../components/students/IDCardModal';
import { exportToCsv } from '../utils/exportUtils';
import { formatDate } from '../utils/formatters';
import {
  UserPlus,
  Search,
  Filter,
  Download,
  CreditCard,
  Eye,
  CheckCircle,
  XCircle,
  User,
  Phone,
  Home,
  Users
} from 'lucide-react';

export const Students = () => {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [families, setFamilies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ totalPages: 1, total: 0 });

  // Filters
  const [search, setSearch] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');

  // Modals
  const [isAdmitModalOpen, setIsAdmitModalOpen] = useState(false);
  const [selectedStudentForIdCard, setSelectedStudentForIdCard] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Admission Form State
  const initialFormState = {
    // Section 1: Student
    full_name_en: '',
    full_name_bn: '',
    date_of_birth: '',
    gender: 'male',
    admission_date: new Date().toISOString().slice(0, 10),
    current_class_id: '',
    blood_group: 'A+',
    present_address: '',
    permanent_address: '',
    sameAsPresent: true,
    notes: '',
    photo: null,

    // Section 2: Family & Guardian
    family_option: 'new', // 'new' or 'existing'
    family_id: '',
    new_family_name: '',
    guardian_name_en: '',
    guardian_name_bn: '',
    guardian_relationship: 'Father',
    guardian_phone_primary: '',
    guardian_phone_secondary: '',
    guardian_email: '',
    guardian_occupation: '',
    guardian_is_primary: true,
    guardian_is_emergency: true,
    guardian_emergency_priority: 'primary'
  };

  const [formData, setFormData] = useState(initialFormState);

  // Load students & metadata
  const fetchStudents = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 10,
        search,
        class_id: selectedClass,
        status: selectedStatus
      };
      const res = await api.getStudents(params);
      if (res.success) {
        setStudents(res.data);
        if (res.meta) setMeta(res.meta);
      }
    } catch (err) {
      console.error('Failed to fetch students:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, [page, search, selectedClass, selectedStatus]);

  useEffect(() => {
    // Load classes & families for dropdowns
    api.getClasses().then(res => { if (res.success) setClasses(res.data); });
    api.getFamilies().then(res => { if (res.success) setFamilies(res.data); });

    // Open admit modal if action=admit param exists
    if (searchParams.get('action') === 'admit') {
      setIsAdmitModalOpen(true);
    }
  }, []);

  const handleStatusToggle = async (student) => {
    const nextStatus = student.current_status === 'active' ? 'inactive' : 'active';
    try {
      await api.updateStudentStatus(student.id, nextStatus);
      fetchStudents();
    } catch (err) {
      alert('Could not update status: ' + err.message);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      { label: 'Student ID', key: 'student_id' },
      { label: 'Name (EN)', key: 'full_name_en' },
      { label: 'Name (BN)', key: 'full_name_bn' },
      { label: 'Class', key: 'class_name_en' },
      { label: 'Date of Birth', key: 'date_of_birth' },
      { label: 'Gender', key: 'gender' },
      { label: 'Admission Date', key: 'admission_date' },
      { label: 'Status', key: 'current_status' },
      { label: 'Address', key: 'present_address' }
    ];
    exportToCsv('MNA_IDM_Students_List', students, headers);
  };

  const handleAdmitSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!formData.full_name_en || !formData.full_name_bn || !formData.date_of_birth || !formData.present_address) {
      setErrorMsg(language === 'bn' ? 'সকল আবশ্যক তথ্য পূরণ করুন।' : 'Please fill all required fields marked with *');
      return;
    }

    try {
      setSubmitting(true);
      const data = new FormData();
      data.append('full_name_en', formData.full_name_en);
      data.append('full_name_bn', formData.full_name_bn);
      data.append('date_of_birth', formData.date_of_birth);
      data.append('gender', formData.gender);
      data.append('admission_date', formData.admission_date);
      data.append('current_class_id', formData.current_class_id);
      data.append('blood_group', formData.blood_group);
      data.append('present_address', formData.present_address);
      data.append('permanent_address', formData.sameAsPresent ? formData.present_address : formData.permanent_address);
      data.append('notes', formData.notes);

      if (formData.photo) {
        data.append('photo', formData.photo);
      }

      if (formData.family_option === 'existing' && formData.family_id) {
        data.append('family_id', formData.family_id);
      } else if (formData.new_family_name) {
        data.append('new_family_name', formData.new_family_name);
      }

      // Guardian object
      if (formData.guardian_name_en && formData.guardian_phone_primary) {
        data.append('guardian[full_name_en]', formData.guardian_name_en);
        data.append('guardian[full_name_bn]', formData.guardian_name_bn);
        data.append('guardian[relationship]', formData.guardian_relationship);
        data.append('guardian[phone_primary]', formData.guardian_phone_primary);
        data.append('guardian[phone_secondary]', formData.guardian_phone_secondary);
        data.append('guardian[email]', formData.guardian_email);
        data.append('guardian[occupation]', formData.guardian_occupation);
        data.append('guardian[is_primary_contact]', formData.guardian_is_primary ? '1' : '0');
        data.append('guardian[is_emergency_contact]', formData.guardian_is_emergency ? '1' : '0');
        data.append('guardian[emergency_priority]', formData.guardian_emergency_priority);
      }

      await api.createStudent(data);
      setIsAdmitModalOpen(false);
      setFormData(initialFormState);
      fetchStudents();
    } catch (err) {
      setErrorMsg(err.message || 'Admission failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title={t('students.title')}
        subtitle={t('students.subtitle')}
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
          onClick={() => setIsAdmitModalOpen(true)}
        >
          {t('students.addStudent')}
        </Button>
      </PageHeader>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row items-center gap-3 justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder={language === 'bn' ? 'নাম, শিক্ষার্থী আইডি, ঠিকানা...' : 'Search by name, student ID, address...'}
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-colors"
          />
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          {/* Class Filter */}
          <select
            value={selectedClass}
            onChange={(e) => { setSelectedClass(e.target.value); setPage(1); }}
            className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
          >
            <option value="">{t('common.all')} {t('students.class')}</option>
            {classes.map(c => (
              <option key={c.id} value={c.id}>
                {language === 'bn' ? c.name_bn : c.name_en}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => { setSelectedStatus(e.target.value); setPage(1); }}
            className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
          >
            <option value="">{t('common.all')} {t('common.status')}</option>
            <option value="active">{t('common.active')}</option>
            <option value="inactive">{t('common.inactive')}</option>
            <option value="graduated">{t('common.graduated')}</option>
            <option value="left">{t('common.left')}</option>
          </select>
        </div>
      </div>

      {/* Students Data Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50/70 border-b border-slate-100 text-slate-500 uppercase tracking-wider text-[11px] font-semibold">
              <tr>
                <th className="px-5 py-3.5">{t('students.studentId')}</th>
                <th className="px-5 py-3.5">{t('students.nameBn')} & {t('students.nameEn')}</th>
                <th className="px-5 py-3.5">{t('students.class')}</th>
                <th className="px-5 py-3.5">{t('students.familyDetails')}</th>
                <th className="px-5 py-3.5">{t('students.dob')} / {t('students.gender')}</th>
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
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-8 text-slate-400">
                    {t('common.noRecords')}
                  </td>
                </tr>
              ) : (
                students.map((student) => {
                  const primaryGuardian = student.guardians?.find(g => g.is_primary) || student.guardians?.[0];

                  return (
                    <tr key={student.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* Student ID */}
                      <td className="px-5 py-3.5 font-mono font-semibold text-emerald-800">
                        {student.student_id}
                        {student.family_code && (
                          <span className="block text-[10px] text-slate-400 font-mono">
                            Fam: {student.family_code}
                          </span>
                        )}
                      </td>

                      {/* Names & Photo */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center text-slate-400">
                            {student.photo_url ? (
                              <img src={getAssetUrl(student.photo_url)} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <User className="w-4 h-4 text-slate-300" />
                            )}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 font-bangla text-xs">
                              {student.full_name_bn}
                            </p>
                            <p className="text-[11px] text-slate-500 font-medium">
                              {student.full_name_en}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Class */}
                      <td className="px-5 py-3.5">
                        <Badge variant="info">
                          {language === 'bn' ? (student.class_name_bn || student.class_name_en) : (student.class_name_en || '—')}
                        </Badge>
                      </td>

                      {/* Guardian */}
                      <td className="px-5 py-3.5">
                        {primaryGuardian ? (
                          <div>
                            <p className="font-semibold text-slate-800 text-[11px]">
                              {primaryGuardian.full_name_en} ({primaryGuardian.relationship})
                            </p>
                            <p className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                              <Phone className="w-3 h-3 text-emerald-600" />
                              {primaryGuardian.phone_primary}
                            </p>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[11px]">—</span>
                        )}
                      </td>

                      {/* DOB & Gender */}
                      <td className="px-5 py-3.5 text-slate-600">
                        <p>{formatDate(student.date_of_birth)}</p>
                        <p className="text-[10px] uppercase text-slate-400">{student.gender}</p>
                      </td>

                      {/* Status */}
                      <td className="px-5 py-3.5">
                        <Badge variant={`status-${student.current_status}`}>
                          {t(`common.${student.current_status}`)}
                        </Badge>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedStudentForIdCard(student)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                            title={t('students.idCard')}
                          >
                            <CreditCard className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => navigate(`/students/${student.id}`)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                            title={t('common.view')}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleStatusToggle(student)}
                            className={`p-1.5 rounded-lg transition-colors ${
                              student.current_status === 'active' 
                                ? 'text-slate-400 hover:text-amber-600 hover:bg-amber-50' 
                                : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'
                            }`}
                            title={student.current_status === 'active' ? 'Deactivate' : 'Activate'}
                          >
                            {student.current_status === 'active' ? <XCircle className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-slate-100 bg-slate-50/50 text-xs text-slate-500">
          <span>
            {t('common.showing')} {students.length} {t('common.records')} ({t('common.page')} {page} {t('common.of')} {meta.totalPages})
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
      {/* NEW STUDENT ADMISSION MODAL (Phase 1 Sections 1 & 2) */}
      {/* ======================================================== */}
      <Modal
        isOpen={isAdmitModalOpen}
        onClose={() => setIsAdmitModalOpen(false)}
        title={t('students.addStudent')}
        subtitle="MNA-IDM Student & Guardian Enrolment (Phase 1)"
        maxWidth="max-w-3xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsAdmitModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              loading={submitting}
              onClick={handleAdmitSubmit}
            >
              {t('common.save')}
            </Button>
          </>
        }
      >
        <form onSubmit={handleAdmitSubmit} className="space-y-6">
          {errorMsg && (
            <div className="p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
              {errorMsg}
            </div>
          )}

          {/* Section 1: Student Information */}
          <div className="border border-slate-200/80 rounded-xl p-4 bg-white space-y-4">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
              <User className="w-4 h-4 text-emerald-600" />
              1. {language === 'bn' ? 'শিক্ষার্থীর ব্যক্তিগত তথ্য' : 'Student Information'}
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label={t('students.nameEn')}
                placeholder="e.g. Abdullah Al-Mahmud"
                value={formData.full_name_en}
                onChange={(e) => setFormData({ ...formData, full_name_en: e.target.value })}
                required
              />
              <Input
                label={t('students.nameBn')}
                placeholder="যেমন: আবদুল্লাহ আল-মাহমুদ"
                value={formData.full_name_bn}
                onChange={(e) => setFormData({ ...formData, full_name_bn: e.target.value })}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label={t('students.dob')}
                type="date"
                value={formData.date_of_birth}
                onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                required
              />
              <Select
                label={t('students.gender')}
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                required
              >
                <option value="male">{t('students.male')}</option>
                <option value="female">{t('students.female')}</option>
                <option value="other">{t('students.other')}</option>
              </Select>
              <Select
                label={t('students.bloodGroup')}
                value={formData.blood_group}
                onChange={(e) => setFormData({ ...formData, blood_group: e.target.value })}
              >
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
              </Select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label={t('students.class')}
                value={formData.current_class_id}
                onChange={(e) => setFormData({ ...formData, current_class_id: e.target.value })}
              >
                <option value="">-- {t('students.class')} --</option>
                {classes.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.class_code} - {c.name_en} ({c.name_bn})
                  </option>
                ))}
              </Select>
              <Input
                label={t('students.admissionDate')}
                type="date"
                value={formData.admission_date}
                onChange={(e) => setFormData({ ...formData, admission_date: e.target.value })}
                required
              />
            </div>

            <div className="space-y-3">
              <Input
                label={t('students.presentAddress')}
                placeholder="House, Road, Area, Thana, District"
                value={formData.present_address}
                onChange={(e) => setFormData({ ...formData, present_address: e.target.value })}
                required
              />

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="sameAsPresent"
                  checked={formData.sameAsPresent}
                  onChange={(e) => setFormData({ ...formData, sameAsPresent: e.target.checked })}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <label htmlFor="sameAsPresent" className="text-xs text-slate-600">
                  {t('students.sameAsPresent')}
                </label>
              </div>

              {!formData.sameAsPresent && (
                <Input
                  label={t('students.permanentAddress')}
                  placeholder="Village, Post Office, Thana, District"
                  value={formData.permanent_address}
                  onChange={(e) => setFormData({ ...formData, permanent_address: e.target.value })}
                />
              )}
            </div>

            {/* Photo upload */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('students.photo')} ({t('common.optional')})
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setFormData({ ...formData, photo: e.target.files[0] })}
                className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100"
              />
            </div>
          </div>

          {/* Section 2: Parent / Guardian & Family Information */}
          <div className="border border-slate-200/80 rounded-xl p-4 bg-white space-y-4">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
              <Home className="w-4 h-4 text-emerald-600" />
              2. {language === 'bn' ? 'পরিবার ও অভিভাবকের তথ্য' : 'Family & Parent/Guardian Information'}
            </h4>

            {/* Family selection */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 space-y-3">
              <div className="flex items-center gap-4 text-xs font-medium text-slate-700">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="family_option"
                    checked={formData.family_option === 'new'}
                    onChange={() => setFormData({ ...formData, family_option: 'new' })}
                    className="text-emerald-600 focus:ring-emerald-500"
                  />
                  {t('students.orNewFamily')}
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="family_option"
                    checked={formData.family_option === 'existing'}
                    onChange={() => setFormData({ ...formData, family_option: 'existing' })}
                    className="text-emerald-600 focus:ring-emerald-500"
                  />
                  {t('students.selectFamily')}
                </label>
              </div>

              {formData.family_option === 'new' ? (
                <Input
                  placeholder="e.g. Khan Family (Mohammadpur)"
                  value={formData.new_family_name}
                  onChange={(e) => setFormData({ ...formData, new_family_name: e.target.value })}
                />
              ) : (
                <Select
                  value={formData.family_id}
                  onChange={(e) => setFormData({ ...formData, family_id: e.target.value })}
                >
                  <option value="">-- {t('students.selectFamily')} --</option>
                  {families.map(f => (
                    <option key={f.id} value={f.id}>
                      {f.family_code} - {f.family_name || 'Family'} ({f.student_count || 0} students)
                    </option>
                  ))}
                </Select>
              )}
            </div>

            {/* Guardian details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label={t('students.guardianNameEn')}
                placeholder="e.g. Mohammad Rafiqul Khan"
                value={formData.guardian_name_en}
                onChange={(e) => setFormData({ ...formData, guardian_name_en: e.target.value })}
              />
              <Input
                label={t('students.guardianNameBn')}
                placeholder="যেমন: মোহাম্মদ রফিকুল খান"
                value={formData.guardian_name_bn}
                onChange={(e) => setFormData({ ...formData, guardian_name_bn: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Select
                label={t('students.relationship')}
                value={formData.guardian_relationship}
                onChange={(e) => setFormData({ ...formData, guardian_relationship: e.target.value })}
              >
                <option value="Father">Father (পিতা)</option>
                <option value="Mother">Mother (মাতা)</option>
                <option value="Guardian">Legal Guardian (আইনগত অভিভাবক)</option>
                <option value="Uncle">Uncle (চাচা/মামা)</option>
                <option value="Grandfather">Grandfather (দাদা/নানা)</option>
              </Select>

              <Input
                label={t('students.phonePrimary')}
                placeholder="017xxxxxxxx"
                value={formData.guardian_phone_primary}
                onChange={(e) => setFormData({ ...formData, guardian_phone_primary: e.target.value })}
              />

              <Input
                label={t('students.phoneSecondary')}
                placeholder="018xxxxxxxx (optional)"
                value={formData.guardian_phone_secondary}
                onChange={(e) => setFormData({ ...formData, guardian_phone_secondary: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label={t('students.email')}
                type="email"
                placeholder="guardian@example.com"
                value={formData.guardian_email}
                onChange={(e) => setFormData({ ...formData, guardian_email: e.target.value })}
              />
              <Input
                label={t('students.occupation')}
                placeholder="e.g. Business, Govt Service, Teacher"
                value={formData.guardian_occupation}
                onChange={(e) => setFormData({ ...formData, guardian_occupation: e.target.value })}
              />
            </div>

            {/* Primary & Emergency Contact Checkboxes */}
            <div className="flex flex-wrap items-center gap-6 pt-2 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.guardian_is_primary}
                  onChange={(e) => setFormData({ ...formData, guardian_is_primary: e.target.checked })}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span className="font-semibold text-slate-800">{t('students.primaryContact')}</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.guardian_is_emergency}
                  onChange={(e) => setFormData({ ...formData, guardian_is_emergency: e.target.checked })}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span className="font-semibold text-slate-800">{t('students.emergencyContact')}</span>
              </label>

              {formData.guardian_is_emergency && (
                <div className="flex items-center gap-2">
                  <span className="text-slate-500 font-medium">{t('students.emergencyPriority')}:</span>
                  <select
                    value={formData.guardian_emergency_priority}
                    onChange={(e) => setFormData({ ...formData, guardian_emergency_priority: e.target.value })}
                    className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 py-1"
                  >
                    <option value="primary">{t('students.primary')}</option>
                    <option value="secondary">{t('students.secondary')}</option>
                  </select>
                </div>
              )}
            </div>
          </div>
        </form>
      </Modal>

      {/* ID Card Modal */}
      <IDCardModal
        isOpen={!!selectedStudentForIdCard}
        onClose={() => setSelectedStudentForIdCard(null)}
        student={selectedStudentForIdCard}
        t={t}
      />
    </div>
  );
};
