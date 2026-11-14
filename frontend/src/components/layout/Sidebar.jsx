import React from 'react';
import { NavLink } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  Calendar,
  Award,
  BarChart3,
  History,
  Settings,
  X
} from 'lucide-react';

export const Sidebar = ({ isOpen, onClose }) => {
  const { t } = useLanguage();
  const { user } = useAuth();

  const navItems = [
    { to: '/', label: t('nav.dashboard'), icon: LayoutDashboard },
    { to: '/students', label: t('nav.students'), icon: Users },
    { to: '/teachers', label: t('nav.teachers'), icon: GraduationCap },
    { to: '/classes', label: t('nav.classes'), icon: BookOpen },
    { to: '/subjects', label: t('nav.subjects'), icon: BookOpen },
    { to: '/schedule', label: t('nav.schedule'), icon: Calendar },
    { to: '/performance', label: t('nav.performance'), icon: Award },
    { to: '/reports', label: t('nav.reports'), icon: BarChart3 },
    ...(user && (user.role === 'super_admin' || user.role === 'admin') ? [
      { to: '/audit', label: t('nav.audit'), icon: History },
      { to: '/settings', label: t('nav.settings'), icon: Settings }
    ] : [])
  ];

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside className={`
        fixed top-0 bottom-0 left-0 z-40 w-64 bg-white border-r border-slate-200/80 flex flex-col transition-transform duration-200 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Sidebar Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <img 
              src="/logos/mna-idm-logo-128.png" 
              alt="MNA-IDM" 
              className="w-9 h-9 object-contain"
              onError={(e) => { e.target.style.display = 'none'; }}
            />
            <div>
              <span className="font-bold text-slate-900 text-sm tracking-tight block">MNA-IDM</span>
              <span className="text-[10px] text-emerald-600 font-semibold uppercase tracking-wider block">Admin Portal</span>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => { if (window.innerWidth < 1024) onClose(); }}
                className={({ isActive }) => `
                  flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150
                  ${isActive 
                    ? 'bg-emerald-50 text-emerald-800 font-bold shadow-xs border border-emerald-200/60' 
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-transparent'}
                `}
              >
                {({ isActive }) => (
                  <>
                    <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-700' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Sidebar Footer info */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/50">
          <div className="bg-white rounded-xl p-3 border border-slate-200/80 shadow-2xs">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-[11px] font-semibold text-slate-700">MariaDB 11.4 Engine</span>
            </div>
            <p className="text-[10px] text-slate-500 leading-tight">
              Host: s12018 (Apache / cPanel)
            </p>
            <p className="text-[10px] text-emerald-700 font-medium mt-1">
              {t('app.version')}
            </p>
          </div>
        </div>
      </aside>
    </>
  );
};
