import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';
import { PageHeader } from '../components/common/PageHeader';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import {
  Settings as SettingsIcon,
  Save,
  Globe,
  Clock,
  ShieldCheck,
  CheckCircle2,
  Building,
  School,
  Phone,
  Mail,
  MapPin
} from 'lucide-react';

export const Settings = () => {
  const { t, language, setLanguage } = useLanguage();

  const [settings, setSettings] = useState({
    institution_name_en: 'Mowlavi Nazir Ahmed Ideal Dakhil Madrasha',
    institution_name_bn: 'মৌলভী নাজির আহমেদ আইডিয়াল দাখিল মাদ্রাসা',
    institution_code: 'MNA-IDM',
    eiin_number: '131835',
    madrassa_type: 'Dakhil (Co-education & Hifz Branch)',
    academic_session_current: '2026',
    default_language: 'bn',
    date_format: 'DD/MM/YYYY',
    time_format: '12h',
    contact_phone: '+880-1700-000000',
    contact_email: 'info@mna-idm.edu.bd',
    campus_address: 'Madrasha Complex, Post: Madrasha Gate, Bangladesh'
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const loadSettings = async () => {
      try {
        setLoading(true);
        const res = await api.getSettings();
        if (res.success && res.data) {
          setSettings(prev => ({ ...prev, ...res.data }));
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setMessage('');
      await api.updateSettings(settings);
      setMessage(language === 'bn' ? 'সেটিংস সফলভাবে সংরক্ষিত হয়েছে!' : 'Settings updated successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage('Failed to save settings: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('settings.title')}
        subtitle={t('settings.subtitle')}
      >
        <Button
          variant="primary"
          size="sm"
          icon={Save}
          loading={saving}
          onClick={handleSave}
        >
          {t('common.save')}
        </Button>
      </PageHeader>

      {message && (
        <div className="p-3 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Editable Institution Settings */}
        <div className="lg:col-span-2 space-y-6">
          {/* Institutional Profile */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <School className="w-4 h-4 text-emerald-600" />
              {t('settings.generalSettings')}
            </h3>

            <div className="space-y-4">
              <Input
                label={t('settings.institutionNameEn')}
                value={settings.institution_name_en}
                onChange={(e) => setSettings({ ...settings, institution_name_en: e.target.value })}
              />

              <Input
                label={t('settings.institutionNameBn')}
                value={settings.institution_name_bn}
                onChange={(e) => setSettings({ ...settings, institution_name_bn: e.target.value })}
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  label="Institution Code"
                  value={settings.institution_code}
                  onChange={(e) => setSettings({ ...settings, institution_code: e.target.value })}
                />
                <Input
                  label={t('settings.eiinNumber')}
                  value={settings.eiin_number}
                  onChange={(e) => setSettings({ ...settings, eiin_number: e.target.value })}
                />
                <Input
                  label={t('settings.sessionCurrent')}
                  value={settings.academic_session_current}
                  onChange={(e) => setSettings({ ...settings, academic_session_current: e.target.value })}
                />
              </div>

              <Input
                label={t('settings.madrassaType')}
                value={settings.madrassa_type}
                onChange={(e) => setSettings({ ...settings, madrassa_type: e.target.value })}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Official Contact Phone"
                  value={settings.contact_phone}
                  onChange={(e) => setSettings({ ...settings, contact_phone: e.target.value })}
                />
                <Input
                  label="Official Contact Email"
                  value={settings.contact_email}
                  onChange={(e) => setSettings({ ...settings, contact_email: e.target.value })}
                />
              </div>

              <Input
                label="Campus Address"
                value={settings.campus_address}
                onChange={(e) => setSettings({ ...settings, campus_address: e.target.value })}
              />
            </div>
          </div>

          {/* Localization & Formatting (Section 9) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Globe className="w-4 h-4 text-emerald-600" />
              {t('settings.localization')}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Select
                label={t('settings.defaultLang')}
                value={settings.default_language}
                onChange={(e) => {
                  setSettings({ ...settings, default_language: e.target.value });
                  setLanguage(e.target.value);
                }}
              >
                <option value="bn">বাংলা (Bengali)</option>
                <option value="en">English (ইংরেজি)</option>
              </Select>

              <Select
                label={t('settings.dateFormat')}
                value={settings.date_format}
                onChange={(e) => setSettings({ ...settings, date_format: e.target.value })}
              >
                <option value="DD/MM/YYYY">DD/MM/YYYY (e.g. 14/11/2026)</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD (e.g. 2026-11-14)</option>
              </Select>

              <Select
                label={t('settings.timeFormat')}
                value={settings.time_format}
                onChange={(e) => setSettings({ ...settings, time_format: e.target.value })}
              >
                <option value="12h">12-Hour Format (e.g. 08:30 AM)</option>
                <option value="24h">24-Hour Format (e.g. 08:30)</option>
              </Select>
            </div>
          </div>
        </div>

        {/* Right Col: Institutional Accreditation & Status */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Building className="w-4 h-4 text-emerald-600" />
              Institutional Profile
            </h3>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60">
                <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Education Board</span>
                <span className="font-bold text-slate-900 text-sm">Bangladesh Madrasah Education Board</span>
                <span className="block text-[11px] text-slate-500 mt-0.5">Dakhil & Tahfizul Quran Curriculum</span>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 space-y-2 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-500">EIIN:</span>
                  <span className="font-bold text-slate-800 font-mono">{settings.eiin_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Established:</span>
                  <span className="text-slate-800 font-semibold">1994</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Session:</span>
                  <span className="text-emerald-800 font-bold font-mono">{settings.academic_session_current}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Curriculum:</span>
                  <span className="text-slate-800">Islamic & General Combined</span>
                </div>
              </div>

              <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl text-emerald-900">
                <div className="flex items-center gap-2 mb-1">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                  <span className="font-bold text-xs">Security & Access Control</span>
                </div>
                <p className="text-[11px] leading-relaxed text-emerald-800">
                  Role-based access control enabled. All administrative modifications are automatically recorded in the audit trail.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
