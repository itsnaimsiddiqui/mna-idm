import React from 'react';
import { getStatusBadgeClass } from '../../utils/formatters';

export const Badge = ({ children, variant = 'default', className = '' }) => {
  let styleClass = 'bg-slate-100 text-slate-700 border-slate-200';

  if (variant === 'active' || variant === 'success') {
    styleClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  } else if (variant === 'warning') {
    styleClass = 'bg-amber-50 text-amber-700 border-amber-200';
  } else if (variant === 'danger' || variant === 'suspended') {
    styleClass = 'bg-rose-50 text-rose-700 border-rose-200';
  } else if (variant === 'info' || variant === 'primary') {
    styleClass = 'bg-sky-50 text-sky-700 border-sky-200';
  } else if (variant === 'purple') {
    styleClass = 'bg-purple-50 text-purple-700 border-purple-200';
  } else if (variant.startsWith('status-')) {
    styleClass = getStatusBadgeClass(variant.replace('status-', ''));
  }

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${styleClass} ${className}`}>
      {children}
    </span>
  );
};
