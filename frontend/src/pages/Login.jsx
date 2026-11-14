import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { LogIn, Globe, Shield, Lock, User } from 'lucide-react';

export const Login = () => {
  const { login } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const navigate = useNavigate();

  const [usernameOrEmail, setUsernameOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!usernameOrEmail || !password) {
      setError(language === 'bn' ? 'অনুগ্রহ করে ইউজারনেম এবং পাসওয়ার্ড প্রদান করুন।' : 'Please enter both username and password.');
      return;
    }

    try {
      setError('');
      setLoading(true);
      await login(usernameOrEmail, password);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Login failed. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const fillQuickCredentials = (u, p) => {
    setUsernameOrEmail(u);
    setPassword(p);
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative">
      {/* Top right language switch */}
      <div className="absolute top-6 right-6">
        <button
          onClick={() => setLanguage(language === 'en' ? 'bn' : 'en')}
          className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shadow-xs transition-colors cursor-pointer"
        >
          <Globe className="w-3.5 h-3.5 text-emerald-600" />
          <span>{language === 'bn' ? 'English' : 'বাংলা'}</span>
        </button>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center px-4">
        {/* Institution Logo */}
        <div className="inline-flex items-center justify-center p-3 bg-white rounded-2xl shadow-sm border border-slate-200/80 mb-3">
          <img 
            src="/logos/mna-idm-logo-128.png" 
            alt="MNA-IDM Logo" 
            className="w-16 h-16 object-contain"
          />
        </div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight font-bangla">
          {t('app.fullName')}
        </h2>
        <p className="text-xs sm:text-sm font-medium text-emerald-700 mt-1">
          {t('app.subTitle')}
        </p>
        <div className="inline-block mt-2 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono">
          {t('app.eiin')}
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-white py-8 px-6 shadow-xl shadow-slate-200/50 rounded-2xl border border-slate-200 sm:px-10">
          <form className="space-y-4" onSubmit={handleSubmit}>
            {error && (
              <div className="p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                <span>{error}</span>
              </div>
            )}

            <Input
              label={language === 'bn' ? 'ইউজারনেম অথবা ইমেইল' : 'Username or Email'}
              placeholder="e.g. admin or admin@mna-idm.edu.bd"
              value={usernameOrEmail}
              onChange={(e) => setUsernameOrEmail(e.target.value)}
              required
            />

            <Input
              label={language === 'bn' ? 'পাসওয়ার্ড' : 'Password'}
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="md"
                loading={loading}
                icon={LogIn}
                className="w-full justify-center text-sm py-2.5"
              >
                {language === 'bn' ? 'লগইন করুন' : 'Sign In to Portal'}
              </Button>
            </div>
          </form>

          {/* Quick Demo Credentials for Fast Testing */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2.5 text-center">
              {language === 'bn' ? 'এক ক্লিকে ডেমো লগইন নির্বাচন করুন:' : 'One-Click Quick Login Access:'}
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillQuickCredentials('admin', 'admin123')}
                className="px-2 py-1.5 text-center rounded-lg border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/50 text-[11px] text-slate-700 font-medium transition-all"
              >
                <Shield className="w-3.5 h-3.5 mx-auto mb-1 text-emerald-600" />
                Super Admin
              </button>
              <button
                type="button"
                onClick={() => fillQuickCredentials('teacher_halim', 'admin123')}
                className="px-2 py-1.5 text-center rounded-lg border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/50 text-[11px] text-slate-700 font-medium transition-all"
              >
                <User className="w-3.5 h-3.5 mx-auto mb-1 text-emerald-600" />
                Teacher
              </button>
              <button
                type="button"
                onClick={() => fillQuickCredentials('staff_office', 'admin123')}
                className="px-2 py-1.5 text-center rounded-lg border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/50 text-[11px] text-slate-700 font-medium transition-all"
              >
                <Lock className="w-3.5 h-3.5 mx-auto mb-1 text-emerald-600" />
                Staff Office
              </button>
            </div>
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-400 mt-6">
          &copy; 2026 {t('app.fullName')}. All rights reserved.
        </p>
      </div>
    </div>
  );
};
