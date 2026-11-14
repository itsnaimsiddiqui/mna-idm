import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { 
  LogOut, 
  Globe, 
  Menu, 
  ShieldCheck, 
  Clock, 
  UserCircle 
} from 'lucide-react';

export const Navbar = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'bn' : 'en');
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 lg:px-8 py-2.5">
      <div className="flex items-center justify-between">
        {/* Left: Mobile hamburger & Institution identifier */}
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleSidebar}
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5">
            <img 
              src="/logos/mna-idm-logo-64.png" 
              alt="MNA-IDM" 
              className="w-8 h-8 object-contain"
              onError={(e) => { e.target.style.display = 'none'; }}
            />
            <div>
              <h2 className="text-sm font-bold text-slate-900 leading-tight">
                {language === 'bn' ? 'মৌলভী নাজির আহমেদ আইডিয়াল দাখিল মাদ্রাসা' : 'MNA-IDM'}
              </h2>
              <p className="text-[11px] text-emerald-700 font-medium">
                {t('app.subTitle')}
              </p>
            </div>
          </div>
        </div>

        {/* Right Controls: Clock, Language switcher, Role pill & Profile */}
        <div className="flex items-center gap-3">
          {/* Real-time Clock */}
          <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-500 bg-slate-50 border border-slate-200/60 px-3 py-1.5 rounded-lg">
            <Clock className="w-3.5 h-3.5 text-emerald-600" />
            <span className="font-medium">
              {currentTime.toLocaleDateString(language === 'bn' ? 'bn-BD' : 'en-US', {
                weekday: 'short',
                day: 'numeric',
                month: 'short'
              })}
            </span>
            <span className="text-slate-300">|</span>
            <span className="font-mono">
              {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>

          {/* Bilingual Language Switcher Button */}
          <button
            onClick={toggleLanguage}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shadow-sm transition-colors cursor-pointer"
            title="Toggle Bangla / English"
          >
            <Globe className="w-3.5 h-3.5 text-emerald-600" />
            <span>{language === 'bn' ? 'English' : 'বাংলা'}</span>
          </button>

          {/* User Profile & Role */}
          {user && (
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="hidden sm:block text-right">
                <p className="text-xs font-semibold text-slate-900 leading-tight">
                  {language === 'bn' && user.full_name_bn ? user.full_name_bn : user.full_name_en}
                </p>
                <div className="flex items-center justify-end gap-1 mt-0.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {user.role.replace('_', ' ')}
                  </span>
                </div>
              </div>

              <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs border border-emerald-200">
                {user.full_name_en ? user.full_name_en.charAt(0) : 'U'}
              </div>

              {/* Logout Button */}
              <button
                onClick={logout}
                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                title={t('nav.logout')}
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
