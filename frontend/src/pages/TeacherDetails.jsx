import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';
import { PageHeader } from '../components/common/PageHeader';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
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
  Clock
} from 'lucide-react';

export const TeacherDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, language } = useLanguage();

  const [teacher, setTeacher] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    const fetchTeacher = async () => {
      try {
        setLoading(true);
        const res = await api.getTeacherById(id);
        if (res.success && res.data) {
          setTeacher(res.data);
        }
      } catch (err) {
        console.error('Failed to load teacher:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchTeacher();
  }, [id]);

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
      </div>

      {/* Teacher Profile Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-2xl bg-emerald-50 border-2 border-emerald-500/20 overflow-hidden flex items-center justify-center text-emerald-700 shadow-xs">
              {teacher.photo_url ? (
                <img src={teacher.photo_url} alt="" className="w-full h-full object-cover" />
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
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 mt-8 border-b border-slate-100 pb-1 text-xs font-semibold overflow-x-auto">
          {[
            { key: 'overview', label: t('common.details'), icon: GraduationCap },
            { key: 'performance', label: 'Student Performance (Taught by Teacher)', icon: Award },
            { key: 'routine', label: t('academic.scheduleTitle'), icon: Calendar },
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

      {/* Tab 1: Overview */}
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

      {/* Tab 2: Performance Evaluation (Section 8 of PDF) */}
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

      {/* Tab 3: Routine Timetable */}
      {activeTab === 'routine' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Weekly Lecture Schedule</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {!teacher.schedules || teacher.schedules.length === 0 ? (
              <p className="text-xs text-slate-400 col-span-3 text-center py-6">No scheduled routine slots assigned yet.</p>
            ) : (
              teacher.schedules.map(sch => (
                <div key={sch.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold uppercase text-emerald-800 text-[11px]">{sch.day_of_week}</span>
                    <span className="font-mono text-slate-500">{formatTime(sch.start_time)} - {formatTime(sch.end_time)}</span>
                  </div>
                  <p className="font-bold text-slate-900">{sch.subject_name_en}</p>
                  <p className="text-slate-500 text-[11px]">Class: {sch.class_name_en} • Room: {sch.room_location || 'Main Hall'}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Certificates */}
      {activeTab === 'certificates' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-900">Credentials, Ijazah & Sanad Documents</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {!teacher.certificates || teacher.certificates.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 col-span-2 text-center">No certificates uploaded yet.</p>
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
                      href={cert.file_url}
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

      {/* Tab 5: Disciplinary */}
      {activeTab === 'disciplinary' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-900">Faculty Disciplinary Record</h3>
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
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
