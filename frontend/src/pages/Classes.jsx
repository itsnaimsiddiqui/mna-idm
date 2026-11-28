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
import { exportToCsv } from '../utils/exportUtils';
import {
  BookOpen,
  PlusCircle,
  Users,
  Search,
  Download,
  GraduationCap,
  DoorOpen,
  CheckCircle,
  XCircle,
  Edit
} from 'lucide-react';

export const Classes = () => {
  const { t, language } = useLanguage();
  const [searchParams] = useSearchParams();

  const [classes, setClasses] = useState([]);
  const [levels, setLevels] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedYear, setSelectedYear] = useState('2026');

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const initialForm = {
    name_en: '',
    name_bn: '',
    academic_level_id: '',
    academic_year: '2026',
    class_teacher_id: '',
    classroom: '',
    capacity: 40,
    notes: ''
  };

  const [formData, setFormData] = useState(initialForm);

  const fetchClasses = async () => {
    try {
      setLoading(true);
      const res = await api.getClasses({ search, academic_year: selectedYear });
      if (res.success) {
        setClasses(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClasses();
  }, [search, selectedYear]);

  useEffect(() => {
    api.getAcademicLevels().then(res => { if (res.success) setLevels(res.data); });
    api.getTeachers().then(res => { if (res.success) setTeachers(res.data); });

    if (searchParams.get('action') === 'new') {
      setIsModalOpen(true);
    }
  }, []);

  const openEditModal = (c) => {
    setEditingClass(c);
    setFormData({
      name_en: c.name_en,
      name_bn: c.name_bn,
      academic_level_id: c.academic_level_id || '',
      academic_year: c.academic_year || '2026',
      class_teacher_id: c.class_teacher_id || '',
      classroom: c.classroom || '',
      capacity: c.capacity || 40,
      notes: c.notes || ''
    });
    setIsModalOpen(true);
  };

  const openNewModal = () => {
    setEditingClass(null);
    setFormData(initialForm);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!formData.name_en || !formData.name_bn) {
      setErrorMsg('Class name in English and Bangla are required.');
      return;
    }

    try {
      setSubmitting(true);
      if (editingClass) {
        await api.updateClass(editingClass.id, formData);
      } else {
        await api.createClass(formData);
      }
      setIsModalOpen(false);
      setEditingClass(null);
      setFormData(initialForm);
      fetchClasses();
    } catch (err) {
      setErrorMsg(err.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      { label: 'Class Code', key: 'class_code' },
      { label: 'Name (EN)', key: 'name_en' },
      { label: 'Name (BN)', key: 'name_bn' },
      { label: 'Academic Year', key: 'academic_year' },
      { label: 'Class Teacher', key: 'teacher_name_en' },
      { label: 'Classroom', key: 'classroom' },
      { label: 'Capacity', key: 'capacity' },
      { label: 'Enrolled', key: 'active_students_count' },
      { label: 'Status', key: 'status' }
    ];
    exportToCsv('MNA_IDM_Classes', classes, headers);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('academic.classesTitle')}
        subtitle={t('academic.classesSubtitle')}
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
          {t('dashboard.createClass')}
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
            placeholder="Search classes by name or code..."
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-colors"
          />
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700"
          >
            <option value="2026">Session 2026</option>
            <option value="2025">Session 2025</option>
          </select>
        </div>
      </div>

      {/* Classes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {loading ? (
          <div className="col-span-3 py-16 text-center text-slate-400">
            {t('common.loading')}
          </div>
        ) : classes.length === 0 ? (
          <div className="col-span-3 py-16 text-center text-slate-400">
            {t('common.noRecords')}
          </div>
        ) : (
          classes.map((cls) => {
            const enrolled = cls.active_students_count || 0;
            const capacity = cls.capacity || 40;
            const percentage = Math.min(Math.round((enrolled / capacity) * 100), 100);

            return (
              <div
                key={cls.id}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-lg">
                      {cls.class_code}
                    </span>
                    <Badge variant={`status-${cls.status}`}>
                      {t(`common.${cls.status}`)}
                    </Badge>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 font-bangla">
                    {cls.name_bn}
                  </h3>
                  <p className="text-xs font-semibold text-slate-600 mt-0.5">
                    {cls.name_en}
                  </p>

                  <div className="mt-4 pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 flex items-center gap-1.5">
                        <GraduationCap className="w-3.5 h-3.5 text-emerald-600" />
                        Class Teacher:
                      </span>
                      <span className="font-semibold text-slate-800">
                        {cls.teacher_name_en || 'Not Assigned'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 flex items-center gap-1.5">
                        <DoorOpen className="w-3.5 h-3.5 text-slate-400" />
                        Room:
                      </span>
                      <span className="text-slate-700 font-medium">{cls.classroom || 'Main Campus'}</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                        Curriculum Subjects:
                      </span>
                      <span className="text-slate-800 font-semibold">{cls.subjects_count || 0} subjects</span>
                    </div>

                    {cls.assigned_teachers && cls.assigned_teachers.length > 0 && (
                      <div className="pt-1.5 border-t border-slate-50">
                        <span className="text-[10px] text-slate-400 block mb-1">Teaching Faculty:</span>
                        <div className="flex flex-wrap gap-1">
                          {cls.assigned_teachers.map(t => (
                            <span key={t.teacher_id} className="text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-bangla">
                              {t.full_name_bn || t.full_name_en}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Capacity Progress Bar & Edit Button */}
                <div className="mt-5 pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-500 font-medium">Capacity Enrollment</span>
                    <span className="font-mono font-bold text-slate-800">
                      <span className="text-emerald-700">{enrolled}</span> / {capacity}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mb-3">
                    <div
                      className="h-full bg-emerald-600 rounded-full"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-end">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={Edit}
                      onClick={() => openEditModal(cls)}
                    >
                      {t('common.edit')}
                    </Button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add / Edit Class Modal (Section 4) */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingClass ? 'Edit Class' : t('dashboard.createClass')}
        subtitle="MNA-IDM Academic Class Management (Phase 1)"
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
              label={t('academic.classNameEn')}
              placeholder="e.g. Hifzul Quran Group A"
              value={formData.name_en}
              onChange={(e) => setFormData({ ...formData, name_en: e.target.value })}
              required
            />
            <Input
              label={t('academic.classNameBn')}
              placeholder="যেমন: হিফজুল কুরআন (গ্রুপ ক)"
              value={formData.name_bn}
              onChange={(e) => setFormData({ ...formData, name_bn: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label={t('academic.academicLevel')}
              value={formData.academic_level_id}
              onChange={(e) => setFormData({ ...formData, academic_level_id: e.target.value })}
            >
              <option value="">-- Select Level --</option>
              {levels.map(l => (
                <option key={l.id} value={l.id}>{l.name_en} ({l.name_bn})</option>
              ))}
            </Select>

            <Input
              label={t('academic.academicYear')}
              value={formData.academic_year}
              onChange={(e) => setFormData({ ...formData, academic_year: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label={t('academic.classTeacher')}
              value={formData.class_teacher_id}
              onChange={(e) => setFormData({ ...formData, class_teacher_id: e.target.value })}
            >
              <option value="">-- Assign Class Teacher --</option>
              {teachers.map(t => (
                <option key={t.id} value={t.id}>{t.full_name_en} ({t.designation})</option>
              ))}
            </Select>

            <Input
              label={t('academic.classroom')}
              placeholder="e.g. Darul Quran Hall 101"
              value={formData.classroom}
              onChange={(e) => setFormData({ ...formData, classroom: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('academic.capacity')}
              type="number"
              min="10"
              max="150"
              value={formData.capacity}
              onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
              required
            />

            <Input
              label={t('common.notes')}
              placeholder="Optional notes or room instructions"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};
