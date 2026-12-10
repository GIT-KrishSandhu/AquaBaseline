import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fieldApi } from '../lib/api';
import { useField } from '../i18n/useI18n';
import { AppShell } from '../components/AppShell';
import { Wrench, ShieldCheck } from 'lucide-react';

export const SupervisorTeam: React.FC = () => {
  const { t, setExplainerKey } = useField();

  useEffect(() => {
    setExplainerKey('supervisor');
  }, [setExplainerKey]);

  const { data: workers } = useQuery({
    queryKey: ['workers'],
    queryFn: fieldApi.getWorkers,
  });

  const { data: orders } = useQuery({
    queryKey: ['work-orders', 'all'],
    queryFn: () => fieldApi.getWorkOrders(),
  });

  return (
    <AppShell title={t('team')}>
      <div className="space-y-3 pb-6">
        {(workers || []).map((w) => {
          const activeJobs = (orders || []).filter(
            (o) => o.assignee_id === w.id && !['verified', 'closed_false_alarm', 'closed_meter_error'].includes(o.status)
          );
          return (
            <div
              key={w.id}
              className="field-card bg-surface rounded-2xl p-4 border border-hairline shadow-card flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center flex-shrink-0">
                  {w.role === 'supervisor' ? <ShieldCheck className="w-5 h-5" /> : <Wrench className="w-5 h-5" />}
                </div>
                <div>
                  <div className="font-heading font-bold text-sm text-ink">{w.name}</div>
                  <div className="text-xs text-ink-muted">
                    {w.buildings.join(', ')} · {w.phone_masked}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    w.on_duty ? 'bg-normal-soft text-normal' : 'bg-sky-100 text-ink-muted'
                  }`}
                >
                  {w.on_duty ? 'On duty' : 'Off duty'}
                </span>
                {w.role === 'worker' && (
                  <div className="text-xs font-bold text-ink mt-1">{activeJobs.length} active</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </AppShell>
  );
};
