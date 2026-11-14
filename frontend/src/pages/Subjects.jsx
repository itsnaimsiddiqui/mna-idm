import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';
import { PageHeader } from '../components/common/PageHeader';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { Modal } from '../components/common/Modal';
import { exportToCsv } from '../utils/exportUtils';
import {
  BookOpen,
  PlusCircle,
  Search,
  Download,
  GraduationCap,
  Layers,
  Edit
} from 'lucide-react';

export const Subjects = () => {
  const { t, language } = useLanguage();

  const [subjects, setSubjects] = useState([]);
  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedClass, setSelectedClass] = useState('');

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const initialForm = {
    name_en: '',
    name_bn: '',
    subject_code: '',
    class_id: '',
    assigned_teacher_id: '',
    subject_type: 'core',
    notes: ''
  };

  const [formData, setFormData] = useState(initialForm);

  const fetchSubjects = async () => {
    try {
      setLoading(true);
      const res = await api.getSubjects({ search, class_id: selectedClass });
      if (res.success) {
        setSubjects(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubjects();
  }, [search, selectedClass]);

  useEffect(() => {
    api.getClasses().then(res => { if (res.success) setClasses(res.data); });
    api.getTeachers().then(res => { if (res.success) setTeachers(res.data); });
  }, []);

  const openNewModal = () => {
    setEditingSubject(null);
    setFormData(initialForm);
    setIsModalOpen(true);
  };

  const openEditModal = (s) => {
    setEditingSubject(s);
    setFormData({
      name_en: s.name_en,
      name_bn: s.name_bn,
      subject_code: s.subject_code,
      class_id: s.class_id || '',
      assigned_teacher_id: s.assigned_teacher_id || '',
      subject_type: s.subject_type || 'core',
      notes: s.notes || ''
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!formData.name_en || !formData.name_bn || !formData.subject_code) {
      setErrorMsg('Subject name in English, Bangla, and Subject Code are required.');
      return;
    }

    try {
      setSubmitting(true);
      if (editingSubject) {
        await api.updateSubject(editingSubject.id, formData);
      } else {
        await api.createSubject(formData);
      }
      setIsModalOpen(false);
      setEditingSubject(null);
      setFormData(initialForm);
      fetchSubjects();
    } catch (err) {
      setErrorMsg(err.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      { label: 'Subject ID', key: 'subject_id_code' },
      { label: 'Code', key: 'subject_code' },
      { label: 'Name (EN)', key: 'name_en' },
      { label: 'Name (BN)', key: 'name_bn' },
      { label: 'Class', key: 'class_name_en' },
      { label: 'Teacher', key: 'teacher_name_en' },
      { label: 'Type', key: 'subject_type' },
      { label: 'Status', key: 'status' }
    ];
    exportToCsv('MNA_IDM_Subjects', subjects, headers);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('academic.subjectsTitle')}
        subtitle={t('academic.subjectsSubtitle')}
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
          icon={PlusCircle}
          onClick={openNewModal}
        >
          {t('common.add')} {t('academic.subjectsTitle')}
        </Button>
      </PageHeader>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row items-center gap-3 justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search subjects by code or title..."
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-colors"
          />
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700"
          >
            <option value="">{t('common.all')} {t('students.class')}</option>
            {classes.map(c => (
              <option key={c.id} value={c.id}>{c.name_en} ({c.name_bn})</option>
            ))}
          </select>
        </div>
      </div>

      {/* Subjects Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50/70 border-b border-slate-100 text-slate-500 uppercase tracking-wider text-[11px] font-semibold">
              <tr>
                <th className="px-5 py-3.5">Code</th>
                <th className="px-5 py-3.5">{t('academic.subjectNameBn')} & {t('academic.subjectNameEn')}</th>
                <th className="px-5 py-3.5">{t('students.class')}</th>
                <th className="px-5 py-3.5">Assigned Teacher</th>
                <th className="px-5 py-3.5">{t('academic.subjectType')}</th>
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
              ) : subjects.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-8 text-slate-400">
                    {t('common.noRecords')}
                  </td>
                </tr>
              ) : (
                subjects.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-3.5 font-mono font-bold text-emerald-800">
                      {s.subject_code}
                    </td>

                    <td className="px-5 py-3.5">
                      <p className="font-bold text-slate-900 font-bangla text-xs">
                        {s.name_bn}
                      </p>
                      <p className="text-[11px] text-slate-500 font-medium">
                        {s.name_en}
                      </p>
                    </td>

                    <td className="px-5 py-3.5">
                      <Badge variant="info">
                        {s.class_name_en || 'General'}
                      </Badge>
                    </td>

                    <td className="px-5 py-3.5">
                      {s.teacher_name_en ? (
                        <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                          <GraduationCap className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{s.teacher_name_en}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Unassigned</span>
                      )}
                    </td>

                    <td className="px-5 py-3.5">
                      <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-slate-100 text-slate-700">
                        {s.subject_type.replace('_', ' ')}
                      </span>
                    </td>

                    <td className="px-5 py-3.5">
                      <Badge variant={`status-${s.status}`}>
                        {t(`common.${s.status}`)}
                      </Badge>
                    </td>

                    <td className="px-5 py-3.5 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={Edit}
                        onClick={() => openEditModal(s)}
                      >
                        {t('common.edit')}
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Subject Modal (Section 5) */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingSubject ? 'Edit Subject' : 'Add New Subject'}
        subtitle="MNA-IDM Academic Subject Management (Phase 1)"
        maxWidth="max-w-xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" loading={submitting} onClick={handleSubmit}>
              {t('common.save')}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('academic.subjectNameEn')}
              placeholder="e.g. Quran Mazid & Tajweed"
              value={formData.name_en}
              onChange={(e) => setFormData({ ...formData, name_en: e.target.value })}
              required
            />
            <Input
              label={t('academic.subjectNameBn')}
              placeholder="যেমন: কুরআন মাজীদ ও তাজবীদ"
              value={formData.name_bn}
              onChange={(e) => setFormData({ ...formData, name_bn: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('academic.subjectCode')}
              placeholder="e.g. QUR-101, ARB-103"
              value={formData.subject_code}
              onChange={(e) => setFormData({ ...formData, subject_code: e.target.value })}
              required
            />

            <Select
              label={t('academic.subjectType')}
              value={formData.subject_type}
              onChange={(e) => setFormData({ ...formData, subject_type: e.target.value })}
            >
              <option value="core">{t('academic.core')}</option>
              <option value="madrasah_specific">{t('academic.madrasahSpecific')}</option>
              <option value="general">{t('academic.general')}</option>
              <option value="elective">{t('academic.elective')}</option>
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label={t('students.class')}
              value={formData.class_id}
              onChange={(e) => setFormData({ ...formData, class_id: e.target.value })}
            >
              <option value="">-- Assign Class --</option>
              {classes.map(c => (
                <option key={c.id} value={c.id}>{c.name_en} ({c.name_bn})</option>
              ))}
            </Select>

            <Select
              label="Assigned Teacher"
              value={formData.assigned_teacher_id}
              onChange={(e) => setFormData({ ...formData, assigned_teacher_id: e.target.value })}
            >
              <option value="">-- Assign Teacher --</option>
              {teachers.map(t => (
                <option key={t.id} value={t.id}>{t.full_name_en} ({t.designation})</option>
              ))}
            </Select>
          </div>

          <Input
            label={t('common.notes')}
            placeholder="Curriculum book details or special notes"
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          />
        </form>
      </Modal>
    </div>
  );
};
