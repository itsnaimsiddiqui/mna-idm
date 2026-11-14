import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';
import { PageHeader } from '../components/common/PageHeader';
import { Badge } from '../components/common/Badge';
import { formatDate } from '../utils/formatters';
import {
  History,
  ShieldCheck,
  Search,
  Filter,
  User,
  Clock,
  Terminal
} from 'lucide-react';

export const AuditLogs = () => {
  const { t, language } = useLanguage();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ totalPages: 1, total: 0 });
  const [selectedAction, setSelectedAction] = useState('');
  const [selectedEntity, setSelectedEntity] = useState('');

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await api.getAuditLogs({
        page,
        limit: 15,
        action: selectedAction,
        entityType: selectedEntity
      });
      if (res.success) {
        setLogs(res.data);
        if (res.meta) setMeta(res.meta);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [page, selectedAction, selectedEntity]);

  const getActionBadgeVariant = (action) => {
    switch (action) {
      case 'CREATE': return 'active';
      case 'UPDATE': return 'info';
      case 'DELETE': return 'danger';
      case 'STATUS_CHANGE': return 'warning';
      case 'LOGIN': return 'purple';
      default: return 'default';
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('nav.audit')}
        subtitle="Security audit trail and institutional event history"
        badge={
          <Badge variant="purple" className="flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> Immutable Audit Ledger
          </Badge>
        }
      />

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-wrap items-center gap-3">
        <select
          value={selectedAction}
          onChange={(e) => { setSelectedAction(e.target.value); setPage(1); }}
          className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700"
        >
          <option value="">All Event Actions</option>
          <option value="CREATE">CREATE</option>
          <option value="UPDATE">UPDATE</option>
          <option value="STATUS_CHANGE">STATUS CHANGE</option>
          <option value="DELETE">DELETE</option>
          <option value="LOGIN">LOGIN</option>
        </select>

        <select
          value={selectedEntity}
          onChange={(e) => { setSelectedEntity(e.target.value); setPage(1); }}
          className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700"
        >
          <option value="">All Entities</option>
          <option value="STUDENT">STUDENT</option>
          <option value="TEACHER">TEACHER</option>
          <option value="CLASS">CLASS</option>
          <option value="SCHEDULE">SCHEDULE</option>
          <option value="AUTH">AUTH</option>
        </select>
      </div>

      {/* Audit Log Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50/70 border-b border-slate-100 text-slate-500 uppercase tracking-wider text-[11px] font-semibold">
              <tr>
                <th className="px-5 py-3.5">Timestamp</th>
                <th className="px-5 py-3.5">User</th>
                <th className="px-5 py-3.5">Action</th>
                <th className="px-5 py-3.5">Entity & ID</th>
                <th className="px-5 py-3.5">Change Details</th>
                <th className="px-5 py-3.5 text-right">IP Address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="text-center py-8 text-slate-400">
                    {t('common.loading')}
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-8 text-slate-400">
                    {t('common.noRecords')}
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3.5 font-mono text-[11px] text-slate-500">
                      {new Date(log.created_at).toLocaleString()}
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5 font-bold text-slate-900">
                        <User className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{log.username || 'System Engine'}</span>
                      </div>
                    </td>

                    <td className="px-5 py-3.5">
                      <Badge variant={getActionBadgeVariant(log.action)}>
                        {log.action}
                      </Badge>
                    </td>

                    <td className="px-5 py-3.5">
                      <span className="font-semibold text-slate-800 uppercase text-[11px]">
                        {log.entity_type}
                      </span>
                      {log.entity_id && (
                        <span className="block font-mono text-[10px] text-emerald-700">
                          {log.entity_id}
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-3.5 font-mono text-[11px] text-slate-600 max-w-sm truncate">
                      {typeof log.details === 'object' ? JSON.stringify(log.details) : (log.details || '—')}
                    </td>

                    <td className="px-5 py-3.5 text-right font-mono text-[11px] text-slate-400">
                      {log.ip_address || '127.0.0.1'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
