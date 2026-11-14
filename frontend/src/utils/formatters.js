export const formatDate = (dateString, format = 'DD/MM/YYYY') => {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;

    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();

    if (format === 'YYYY-MM-DD') {
      return `${year}-${month}-${day}`;
    }
    return `${day}/${month}/${year}`;
  } catch {
    return dateString;
  }
};

export const formatTime = (timeString) => {
  if (!timeString) return '—';
  try {
    const parts = timeString.split(':');
    let hours = parseInt(parts[0], 10);
    const minutes = parts[1] || '00';
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; // 0 becomes 12
    return `${hours}:${minutes} ${ampm}`;
  } catch {
    return timeString;
  }
};

export const getStatusBadgeClass = (status) => {
  switch (status) {
    case 'active':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'inactive':
      return 'bg-slate-100 text-slate-700 border-slate-200';
    case 'graduated':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'left':
    case 'resigned':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'suspended':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'on_leave':
      return 'bg-purple-50 text-purple-700 border-purple-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
};
