import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fieldApi } from '../lib/api';
import { useField } from '../i18n/useI18n';
import { AppShell } from '../components/AppShell';
import { AlertTriangle, CheckCircle2, Repeat, ExternalLink } from 'lucide-react';

export const SupervisorOverview: React.FC = () => {
  const { t, demoOffline, setExplainerKey } = useField();

  useEffect(() => {
    setExplainerKey('supervisor');
  }, [setExplainerKey]);

  const { data: summary, isLoading } = useQuery({
    queryKey: ['supervisor-summary'],
    queryFn: fieldApi.getSupervisorSummary,
    refetchInterval: demoOffline ? false : 3000,
  });

  const formatSec = (s: number | null | undefined) => {
    if (s === null || s === undefined) return '—';
    if (s < 60) return `${Math.round(s)}s`;
    return `${Math.round(s / 60)}m`;
  };

  return (
    <AppShell title={t('overview')}>
      <div className="space-y-4 pb-6">
        <div className="px-3 py-1.5 rounded-xl bg-cyan-soft text-primary-dark text-xs font-semibold text-center">
          KPIs below are live demo values computed from simulated jobs
        </div>

        {isLoading || !summary ? (
          <div className="grid grid-cols-2 gap-3 animate-pulse">
            <div className="h-24 bg-sky-100 rounded-2xl" />
            <div className="h-24 bg-sky-100 rounded-2xl" />
            <div className="h-24 bg-sky-100 rounded-2xl" />
            <div className="h-24 bg-sky-100 rounded-2xl" />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <div className="field-card bg-surface rounded-2xl p-4 border border-hairline">
              <div className="text-xs font-semibold text-ink-muted">{t('open_jobs')}</div>
              <div className="text-3xl font-extrabold text-ink tabular-nums mt-1">{summary.open_jobs}</div>
            </div>
            <div className="field-card bg-surface rounded-2xl p-4 border border-hairline">
              <div className="text-xs font-semibold text-ink-muted">{t('unacknowledged')}</div>
              <div className="text-3xl font-extrabold text-watch tabular-nums mt-1">{summary.unacknowledged_jobs}</div>
              {summary.escalated_jobs > 0 && (
                <div className="text-[11px] font-bold text-alert mt-1 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> {summary.escalated_jobs} escalated
                </div>
              )}
            </div>
            <div className="field-card bg-surface rounded-2xl p-4 border border-hairline">
              <div className="text-xs font-semibold text-ink-muted">{t('avg_ack')}</div>
              <div className="text-3xl font-extrabold text-primary tabular-nums mt-1">{formatSec(summary.avg_ack_seconds)}</div>
            </div>
            <div className="field-card bg-surface rounded-2xl p-4 border border-hairline">
              <div className="text-xs font-semibold text-ink-muted">{t('avg_fix')}</div>
              <div className="text-3xl font-extrabold text-primary tabular-nums mt-1">{formatSec(summary.avg_fix_seconds)}</div>
            </div>
            <div className="field-card bg-surface rounded-2xl p-4 border border-hairline">
              <div className="text-xs font-semibold text-ink-muted">{t('verified_rate')}</div>
              <div className="text-3xl font-extrabold text-normal tabular-nums mt-1 flex items-center gap-1"><CheckCircle2 className="w-5 h-5" /> {summary.verified_rate_pct}%</div>
            </div>
            <div className="field-card bg-surface rounded-2xl p-4 border border-hairline">
              <div className="text-xs font-semibold text-ink-muted">{t('repeat_leaks')}</div>
              <div className="text-3xl font-extrabold text-ink tabular-nums mt-1 flex items-center gap-1"><Repeat className="w-5 h-5 text-watch" /> {summary.repeat_leaks_7d}</div>
            </div>
          </div>
        )}

        <a href="/alerts" className="field-card w-full bg-surface rounded-2xl p-4 border border-primary/40 flex items-center justify-between text-sm font-bold text-primary hover:bg-primary-soft transition min-h-[52px]">
          <span>Open in AquaBaseline Web Alerts</span>
          <ExternalLink className="w-4 h-4" />
        </a>
      </div>
    </AppShell>
  );
};

