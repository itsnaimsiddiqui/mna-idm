import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';
import { PageHeader } from '../components/common/PageHeader';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { IDCardModal } from '../components/students/IDCardModal';
import {
  Users,
  GraduationCap,
  BookOpen,
  Calendar,
  Home,
  UserPlus,
  PlusCircle,
  Award,
  ArrowRight,
  CreditCard
} from 'lucide-react';

export const Dashboard = () => {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const navigate = useNavigate();

  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedStudentForIdCard, setSelectedStudentForIdCard] = useState(null);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const response = await api.getDashboardSummary();
        if (response.success && response.data) {
          setSummary(response.data);
        }
      } catch (err) {
        console.error('Failed to load dashboard summary:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchSummary();
  }, []);

  const openStudentIdCard = async (studentId) => {
    try {
      const res = await api.getStudentById(studentId);
      if (res.success && res.data) {
        setSelectedStudentForIdCard(res.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const metrics = summary?.metrics || {
    activeStudents: 0,
    activeTeachers: 0,
    activeClasses: 0,
    activeSubjects: 0,
    totalFamilies: 0
  };

  const statCards = [
    {
      title: t('dashboard.totalStudents'),
      value: metrics.activeStudents,
      icon: Users,
      color: 'emerald',
      link: '/students'
    },
    {
      title: t('dashboard.totalTeachers'),
      value: metrics.activeTeachers,
      icon: GraduationCap,
      color: 'blue',
      link: '/teachers'
    },
    {
      title: t('dashboard.totalClasses'),
      value: metrics.activeClasses,
      icon: BookOpen,
      color: 'indigo',
      link: '/classes'
    },
    {
      title: t('dashboard.totalSubjects'),
      value: metrics.activeSubjects,
      icon: Calendar,
      color: 'amber',
      link: '/subjects'
    },
    {
      title: t('dashboard.totalFamilies'),
      value: metrics.totalFamilies,
      icon: Home,
      color: 'purple',
      link: '/students'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title={`${t('dashboard.welcome')}, ${user ? (language === 'bn' && user.full_name_bn ? user.full_name_bn : user.full_name_en) : ''}`}
        subtitle={t('dashboard.summary')}
        badge={
          <Badge variant="active" className="font-mono">
            {t('app.version')}
          </Badge>
        }
      >
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={Calendar}
            onClick={() => navigate('/schedule')}
          >
            {t('nav.schedule')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={UserPlus}
            onClick={() => navigate('/students?action=admit')}
          >
            {t('dashboard.newAdmission')}
          </Button>
        </div>
      </PageHeader>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div
              key={idx}
              onClick={() => navigate(stat.link)}
              className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-md hover:border-emerald-300 transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  {stat.title}
                </span>
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="text-2xl font-bold text-slate-900 tracking-tight">
                  {loading ? '—' : stat.value}
                </span>
                <span className="text-[11px] font-medium text-emerald-600 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  {t('common.view')} <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
          {t('dashboard.quickActions')}
        </h3>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            icon={UserPlus}
            onClick={() => navigate('/students?action=admit')}
          >
            {t('dashboard.newAdmission')}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={GraduationCap}
            onClick={() => navigate('/teachers?action=new')}
          >
            {t('dashboard.addTeacher')}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={PlusCircle}
            onClick={() => navigate('/classes?action=new')}
          >
            {t('dashboard.createClass')}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={Calendar}
            onClick={() => navigate('/schedule?action=new')}
          >
            {t('dashboard.addRoutine')}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={Award}
            onClick={() => navigate('/performance?action=score')}
          >
            {t('dashboard.recordScore')}
          </Button>
        </div>
      </div>

      {/* Two Column Section: Class Enrollment & Gender Ratio */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Class Enrollment Meter */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {t('dashboard.classEnrollment')}
              </h3>
              <p className="text-xs text-slate-500">Academic Session 2026</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/classes')}
            >
              {t('common.view')}
            </Button>
          </div>

          <div className="space-y-3.5">
            {summary?.classDistribution?.map((cls) => {
              const enrolled = cls.enrolled_count || 0;
              const capacity = cls.capacity || 40;
              const percentage = Math.min(Math.round((enrolled / capacity) * 100), 100);

              return (
                <div key={cls.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      {language === 'bn' ? cls.name_bn : cls.name_en}
                      <span className="text-slate-400 font-mono font-normal ml-2">({cls.class_code})</span>
                    </span>
                    <span className="text-slate-500 font-mono">
                      <span className="font-bold text-emerald-700">{enrolled}</span> / {capacity} ({percentage}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        percentage > 90 ? 'bg-amber-500' : 'bg-emerald-600'
                      }`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Gender Ratio Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-1">
              {t('dashboard.genderRatio')}
            </h3>
            <p className="text-xs text-slate-500 mb-4">Co-Education Madrasah Distribution</p>

            <div className="grid grid-cols-2 gap-3 mt-4">
              <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl text-center">
                <span className="text-xs font-semibold text-emerald-800 block">
                  {t('students.male')}
                </span>
                <span className="text-2xl font-bold text-emerald-900 block mt-1">
                  {summary?.genderDistribution?.find(g => g.gender === 'male')?.count || 0}
                </span>
              </div>

              <div className="p-4 bg-purple-50/70 border border-purple-200 rounded-xl text-center">
                <span className="text-xs font-semibold text-purple-800 block">
                  {t('students.female')}
                </span>
                <span className="text-2xl font-bold text-purple-900 block mt-1">
                  {summary?.genderDistribution?.find(g => g.gender === 'female')?.count || 0}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>{t('dashboard.systemStatus')}</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                {language === 'bn' ? 'সিস্টেম সক্রিয়' : 'System Online'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Admissions Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {t('dashboard.recentAdmissions')}
            </h3>
            <p className="text-xs text-slate-500">Newly enrolled students</p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/students')}
          >
            {t('common.view')} {t('common.all')}
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50/70 border-b border-slate-100 text-slate-500 uppercase tracking-wider text-[11px] font-semibold">
              <tr>
                <th className="px-6 py-3">{t('students.studentId')}</th>
                <th className="px-6 py-3">{t('students.nameBn')} & {t('students.nameEn')}</th>
                <th className="px-6 py-3">{t('students.class')}</th>
                <th className="px-6 py-3">{t('students.admissionDate')}</th>
                <th className="px-6 py-3 text-right">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary?.recentStudents?.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-6 py-3 font-mono font-semibold text-emerald-800">
                    {s.student_id}
                  </td>
                  <td className="px-6 py-3">
                    <p className="font-bold text-slate-900 font-bangla">{s.full_name_bn}</p>
                    <p className="text-[11px] text-slate-500">{s.full_name_en}</p>
                  </td>
                  <td className="px-6 py-3">
                    <Badge variant="info">{s.class_name_en || '—'}</Badge>
                  </td>
                  <td className="px-6 py-3 text-slate-500">
                    {s.admission_date}
                  </td>
                  <td className="px-6 py-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={CreditCard}
                        onClick={() => openStudentIdCard(s.id)}
                      >
                        {t('students.idCard')}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate(`/students/${s.id}`)}
                      >
                        {t('common.view')}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Student ID Card Modal */}
      <IDCardModal
        isOpen={!!selectedStudentForIdCard}
        onClose={() => setSelectedStudentForIdCard(null)}
        student={selectedStudentForIdCard}
        t={t}
      />
    </div>
  );
};
