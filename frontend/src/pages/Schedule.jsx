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
import { formatTime } from '../utils/formatters';
import {
  Calendar,
  Clock,
  PlusCircle,
  Printer,
  Trash2,
  GraduationCap,
  DoorOpen,
  BookOpen
} from 'lucide-react';

export const Schedule = () => {
  const { t, language } = useLanguage();
  const [searchParams] = useSearchParams();

  const [schedules, setSchedules] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedDay, setSelectedDay] = useState('');

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const initialForm = {
    class_id: '',
    subject_id: '',
    teacher_id: '',
    day_of_week: 'saturday',
    start_time: '08:00',
    end_time: '08:45',
    room_location: 'Room 301',
    academic_session: '2026',
    notes: ''
  };

  const [formData, setFormData] = useState(initialForm);

  const daysOfWeek = ['saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday'];

  const fetchSchedules = async () => {
    try {
      setLoading(true);
      const res = await api.getSchedules({ class_id: selectedClass, day_of_week: selectedDay });
      if (res.success) {
        setSchedules(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSchedules();
  }, [selectedClass, selectedDay]);

  useEffect(() => {
    api.getClasses().then(res => { if (res.success) setClasses(res.data); });
    api.getSubjects().then(res => { if (res.success) setSubjects(res.data); });
    api.getTeachers().then(res => { if (res.success) setTeachers(res.data); });

    if (searchParams.get('action') === 'new') {
      setIsModalOpen(true);
    }
  }, []);

  const handleCreateSchedule = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!formData.class_id || !formData.subject_id || !formData.teacher_id || !formData.start_time || !formData.end_time) {
      setErrorMsg('Please select Class, Subject, Teacher, Start Time and End Time.');
      return;
    }

    try {
      setSubmitting(true);
      await api.createSchedule(formData);
      setIsModalOpen(false);
      setFormData(initialForm);
      fetchSchedules();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to create schedule');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSchedule = async (id) => {
    if (!window.confirm('Are you sure you want to remove this timetable slot?')) return;
    try {
      await api.deleteSchedule(id);
      fetchSchedules();
    } catch (err) {
      alert('Delete failed: ' + err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('academic.scheduleTitle')}
        subtitle={t('academic.scheduleSubtitle')}
      >
        <Button
          variant="secondary"
          size="sm"
          icon={Printer}
          onClick={() => window.print()}
        >
          {t('common.print')}
        </Button>
        <Button
          variant="primary"
          size="sm"
          icon={PlusCircle}
          onClick={() => setIsModalOpen(true)}
        >
          {t('dashboard.addRoutine')}
        </Button>
      </PageHeader>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row items-center gap-3 justify-between print:hidden">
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

          <select
            value={selectedDay}
            onChange={(e) => setSelectedDay(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700"
          >
            <option value="">{t('common.all')} Days</option>
            {daysOfWeek.map(d => (
              <option key={d} value={d}>{t(`academic.${d}`)}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Routine Grid grouped by day */}
      <div className="space-y-6">
        {daysOfWeek
          .filter(d => !selectedDay || selectedDay === d)
          .map(day => {
            const daySlots = schedules.filter(s => s.day_of_week === day);
            if (selectedDay && daySlots.length === 0) return null;

            return (
              <div key={day} className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
                <div className="bg-slate-50/80 px-5 py-3 border-b border-slate-200/70 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-emerald-600" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                      {t(`academic.${day}`)}
                    </h3>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {daySlots.length} lecture period(s)
                  </span>
                </div>

                <div className="p-4">
                  {daySlots.length === 0 ? (
                    <p className="text-xs text-slate-400 py-3 text-center">
                      No routine periods scheduled for this day.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      {daySlots.map(slot => (
                        <div
                          key={slot.id}
                          className="p-4 rounded-xl border border-slate-200/90 bg-white hover:border-emerald-300 hover:shadow-xs transition-all flex flex-col justify-between"
                        >
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60">
                                <Clock className="w-3 h-3 text-emerald-600" />
                                {formatTime(slot.start_time)} - {formatTime(slot.end_time)}
                              </span>
                              <Badge variant="active">{slot.class_name_en}</Badge>
                            </div>

                            <h4 className="text-xs font-bold text-slate-900 font-bangla mt-1">
                              {slot.subject_name_bn}
                            </h4>
                            <p className="text-[11px] font-semibold text-slate-600">
                              {slot.subject_name_en} ({slot.subject_code})
                            </p>

                            <div className="mt-3 pt-2 border-t border-slate-100 text-xs space-y-1 text-slate-600">
                              <p className="flex items-center gap-1.5">
                                <GraduationCap className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="font-semibold text-slate-800">{slot.teacher_name_en}</span>
                              </p>
                              <p className="flex items-center gap-1.5 text-slate-500">
                                <DoorOpen className="w-3.5 h-3.5 text-slate-400" />
                                <span>Room: {slot.room_location || 'Main Hall'}</span>
                              </p>
                            </div>
                          </div>

                          <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-end print:hidden">
                            <button
                              onClick={() => handleDeleteSchedule(slot.id)}
                              className="text-slate-400 hover:text-rose-600 p-1 rounded transition-colors"
                              title="Delete Slot"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
      </div>

      {/* Add Schedule Slot Modal (Section 6) */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={t('dashboard.addRoutine')}
        subtitle="MNA-IDM Routine Slot Generator (Phase 1)"
        maxWidth="max-w-xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" loading={submitting} onClick={handleCreateSchedule}>
              {t('common.save')}
            </Button>
          </>
        }
      >
        <form onSubmit={handleCreateSchedule} className="space-y-4">
          {errorMsg && (
            <div className="p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label={t('students.class')}
              value={formData.class_id}
              onChange={(e) => setFormData({ ...formData, class_id: e.target.value })}
              required
            >
              <option value="">-- Select Class --</option>
              {classes.map(c => (
                <option key={c.id} value={c.id}>{c.name_en} ({c.name_bn})</option>
              ))}
            </Select>

            <Select
              label={t('academic.dayOfWeek')}
              value={formData.day_of_week}
              onChange={(e) => setFormData({ ...formData, day_of_week: e.target.value })}
              required
            >
              {daysOfWeek.map(d => (
                <option key={d} value={d}>{t(`academic.${d}`)}</option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Subject"
              value={formData.subject_id}
              onChange={(e) => setFormData({ ...formData, subject_id: e.target.value })}
              required
            >
              <option value="">-- Select Subject --</option>
              {subjects.map(s => (
                <option key={s.id} value={s.id}>{s.name_en} ({s.subject_code})</option>
              ))}
            </Select>

            <Select
              label="Assigned Teacher"
              value={formData.teacher_id}
              onChange={(e) => setFormData({ ...formData, teacher_id: e.target.value })}
              required
            >
              <option value="">-- Select Teacher --</option>
              {teachers.map(t => (
                <option key={t.id} value={t.id}>{t.full_name_en} ({t.designation})</option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label={t('academic.startTime')}
              type="time"
              value={formData.start_time}
              onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
              required
            />
            <Input
              label={t('academic.endTime')}
              type="time"
              value={formData.end_time}
              onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
              required
            />
            <Input
              label={t('academic.roomLocation')}
              placeholder="e.g. Room 301"
              value={formData.room_location}
              onChange={(e) => setFormData({ ...formData, room_location: e.target.value })}
            />
          </div>

          <Input
            label={t('common.notes')}
            placeholder="e.g. Intensive Tajweed revision period"
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          />
        </form>
      </Modal>
    </div>
  );
};
