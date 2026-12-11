import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fieldApi, WorkOrderSummary } from '../lib/api';
import { useField } from '../i18n/useI18n';
import { AppShell } from '../components/AppShell';
import { Clock, AlertTriangle, CheckCircle2, Droplets, ChevronRight } from 'lucide-react';

export const Tasks: React.FC = () => {
  const { t, personaId, demoOffline, setExplainerKey } = useField();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'new' | 'in_progress' | 'done'>('new');

  useEffect(() => {
    setExplainerKey('tasks');
    if (!personaId) navigate('/');
  }, [setExplainerKey, personaId, navigate]);

  const { data: orders, isLoading, isError, refetch } = useQuery({
    queryKey: ['work-orders', personaId],
    queryFn: () => fieldApi.getWorkOrders(),
    refetchInterval: demoOffline ? false : 3000,
  });

  const filtered = (orders || []).filter((wo) => {
    if (tab === 'new') return wo.status === 'new';
    if (tab === 'in_progress') {
      return ['acknowledged', 'en_route', 'inspecting', 'fixed_pending_verification', 'reopened'].includes(wo.status);
    }
    return ['verified', 'closed_false_alarm', 'closed_meter_error'].includes(wo.status);
  });

  const priorityChip = (p: WorkOrderSummary['priority']) => {
    if (p === 'high') return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-alert-soft text-alert">{t('priority_high')}</span>;
    if (p === 'medium') return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-watch-soft text-watch">{t('priority_medium')}</span>;
    return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-normal-soft text-normal">{t('priority_low')}</span>;
  };

  const ageLabel = (iso: string) => {
    const mins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    return `${Math.floor(mins / 60)}h ago`;
  };

  return (
    <AppShell title={t('tasks')}>
      <div className="grid grid-cols-3 gap-1 p-1 bg-surface rounded-2xl border border-hairline shadow-sm">
        {(['new', 'in_progress', 'done'] as const).map((k) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`min-h-[44px] rounded-xl text-xs font-bold transition ${
              tab === k ? 'bg-primary text-white shadow-sm' : 'text-ink-muted hover:text-ink'
            }`}
          >
            {t(k)}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3 animate-pulse">
          <div className="h-28 bg-sky-100 rounded-2xl" />
          <div className="h-28 bg-sky-100 rounded-2xl" />
        </div>
      ) : isError ? (
        <div className="field-card bg-surface rounded-2xl p-6 border border-hairline text-center space-y-3">
          <p className="text-sm text-alert font-semibold">Could not load jobs right now.</p>
          <button onClick={() => refetch()} className="px-4 py-2 rounded-full bg-primary text-white text-xs font-bold min-h-[44px]">Retry</button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="field-card bg-surface rounded-2xl p-8 border border-hairline text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-normal mx-auto" />
          <p className="text-sm font-semibold text-ink">{t('no_jobs')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((wo) => (
            <button
              key={wo.id}
              onClick={() => navigate(`/jobs/${wo.id}`)}
              className="field-card w-full text-left bg-surface rounded-2xl p-4 border border-hairline shadow-card hover:border-primary transition space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {priorityChip(wo.priority)}
                  {wo.escalated && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-alert text-white flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> {t('escalated')}
                    </span>
                  )}
                </div>
                <span className="text-xs text-ink-muted font-medium">{ageLabel(wo.created_at)}</span>
              </div>

              <div>
                <div className="font-heading font-bold text-base text-ink flex items-center justify-between">
                  <span>{wo.building_name}</span>
                  <ChevronRight className="w-4 h-4 text-ink-muted" />
                </div>
                <p className="text-sm text-ink-muted mt-0.5 leading-snug">{wo.reason}</p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-hairline text-xs">
                <span className="font-semibold text-primary capitalize">{wo.status.replace(/_/g, ' ')}</span>
                {wo.status === 'new' && (
                  <span className="flex items-center gap-1 text-watch font-semibold">
                    <Clock className="w-3.5 h-3.5" /> {t('ack_due')}: 60s (demo)
                  </span>
                )}
                {wo.status === 'verified' && (
                  <span className="flex items-center gap-1 text-normal font-bold">
                    <Droplets className="w-3.5 h-3.5" /> Verified
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </AppShell>
  );
};

