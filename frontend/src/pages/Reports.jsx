import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';
import { PageHeader } from '../components/common/PageHeader';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { exportToCsv } from '../utils/exportUtils';
import {
  BarChart3,
  Printer,
  Download,
  Users,
  GraduationCap,
  BookOpen,
  Calendar
} from 'lucide-react';

export const Reports = () => {
  const { t, language } = useLanguage();
  const [academicReport, setAcademicReport] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadReports = async () => {
      try {
        setLoading(true);
        const [repRes, tchRes] = await Promise.all([
          api.getAcademicReport(),
          api.getTeachers({ limit: 100 })
        ]);
        if (repRes.success) setAcademicReport(repRes.data);
        if (tchRes.success) setTeachers(tchRes.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadReports();
  }, []);

  const handlePrint = () => {
    window.print();
  };

  const handleExportEnrollment = () => {
    const headers = [
      { label: 'Class Code', key: 'class_code' },
      { label: 'Class Name', key: 'name_en' },
      { label: 'Class Teacher', key: 'class_teacher_en' },
      { label: 'Room', key: 'classroom' },
      { label: 'Enrolled Students', key: 'total_students' },
      { label: 'Capacity', key: 'capacity' },
      { label: 'Curriculum Subjects', key: 'total_subjects' }
    ];
    exportToCsv('MNA_IDM_Class_Enrollment_Report', academicReport, headers);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('reports.title')}
        subtitle={t('reports.subtitle')}
      >
        <Button
          variant="secondary"
          size="sm"
          icon={Download}
          onClick={handleExportEnrollment}
        >
          {t('common.exportCsv')}
        </Button>
        <Button
          variant="primary"
          size="sm"
          icon={Printer}
          onClick={handlePrint}
        >
          {t('common.print')}
        </Button>
      </PageHeader>

      {/* Printable Institution Header for Reports */}
      <div className="hidden print:block text-center border-b pb-4 mb-6">
        <h1 className="text-xl font-bold font-bangla">{t('app.fullName')}</h1>
        <p className="text-sm font-semibold text-slate-700">{t('app.fullName')}</p>
        <p className="text-xs text-slate-500 font-mono">{t('app.eiin')} | Academic Session 2026</p>
      </div>

      {/* Class Enrollment & Capacity Analysis */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Class Enrollment & Capacity Utilization Report
            </h3>
            <p className="text-xs text-slate-500">
              Current enrolled student distribution against allocated room capacities
            </p>
          </div>
          <Badge variant="active">Session 2026</Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50/70 border-b border-slate-100 text-slate-500 uppercase tracking-wider text-[11px] font-semibold">
              <tr>
                <th className="px-5 py-3.5">Code</th>
                <th className="px-5 py-3.5">Class Name</th>
                <th className="px-5 py-3.5">Class Teacher</th>
                <th className="px-5 py-3.5">Room</th>
                <th className="px-5 py-3.5 text-center">Enrolled</th>
                <th className="px-5 py-3.5 text-center">Capacity</th>
                <th className="px-5 py-3.5 text-center">Vacancies</th>
                <th className="px-5 py-3.5 text-right">Occupancy %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="text-center py-8 text-slate-400">
                    {t('common.loading')}
                  </td>
                </tr>
              ) : (
                academicReport.map((row) => {
                  const enrolled = row.total_students || 0;
                  const capacity = row.capacity || 40;
                  const vacancy = Math.max(0, capacity - enrolled);
                  const occupancy = Math.round((enrolled / capacity) * 100);

                  return (
                    <tr key={row.id} className="hover:bg-slate-50/80">
                      <td className="px-5 py-3.5 font-mono font-bold text-emerald-800">
                        {row.class_code}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-slate-900 font-bangla">{row.name_bn}</p>
                        <p className="text-[11px] text-slate-500">{row.name_en}</p>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-800">
                        {row.class_teacher_en || '—'}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {row.classroom || 'Main Campus'}
                      </td>
                      <td className="px-5 py-3.5 text-center font-bold text-emerald-800 font-mono text-sm">
                        {enrolled}
                      </td>
                      <td className="px-5 py-3.5 text-center font-mono text-slate-600">
                        {capacity}
                      </td>
                      <td className="px-5 py-3.5 text-center font-mono font-bold text-blue-700">
                        {vacancy}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono font-bold">
                        <span className={`px-2 py-0.5 rounded-full text-xs ${
                          occupancy > 90 ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-800'
                        }`}>
                          {occupancy}%
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Teacher Teaching Load Report */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Faculty Workload & Specialization Summary
            </h3>
            <p className="text-xs text-slate-500">
              Teaching departments, assigned subjects and class responsibility
            </p>
          </div>
          <Badge variant="info">Faculty Roster</Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50/70 border-b border-slate-100 text-slate-500 uppercase tracking-wider text-[11px] font-semibold">
              <tr>
                <th className="px-5 py-3.5">ID</th>
                <th className="px-5 py-3.5">Teacher Name</th>
                <th className="px-5 py-3.5">Faculty / Department</th>
                <th className="px-5 py-3.5">Subject Specialization</th>
                <th className="px-5 py-3.5 text-center">Assigned Subjects</th>
                <th className="px-5 py-3.5 text-center">Class Teacher Duty</th>
                <th className="px-5 py-3.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {teachers.map(t => (
                <tr key={t.id} className="hover:bg-slate-50/80">
                  <td className="px-5 py-3.5 font-mono font-bold text-emerald-800">
                    {t.teacher_id}
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-bold text-slate-900 font-bangla">{t.full_name_bn}</p>
                    <p className="text-[11px] text-slate-500">{t.full_name_en}</p>
                  </td>
                  <td className="px-5 py-3.5 text-slate-700">
                    {t.faculty_name}
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-slate-800">
                    {t.subject_specialization}
                  </td>
                  <td className="px-5 py-3.5 text-center font-bold font-mono text-emerald-800">
                    {t.assigned_subjects_count || 1}
                  </td>
                  <td className="px-5 py-3.5 text-center font-mono">
                    {t.assigned_classes_count > 0 ? (
                      <Badge variant="active">Yes</Badge>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Badge variant={`status-${t.employment_status}`}>
                      {t.employment_status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
