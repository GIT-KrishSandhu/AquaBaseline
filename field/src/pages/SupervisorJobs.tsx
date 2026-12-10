import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { fieldApi } from '../lib/api';
import { useField } from '../i18n/useI18n';
import { AppShell } from '../components/AppShell';
import { AlertTriangle, ChevronRight } from 'lucide-react';

export const SupervisorJobs: React.FC = () => {
  const { t, demoOffline, setExplainerKey } = useField();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [filterBuilding, setFilterBuilding] = useState<string>('');

  useEffect(() => {
    setExplainerKey('supervisor');
  }, [setExplainerKey]);

  const { data: orders, isLoading } = useQuery({
    queryKey: ['work-orders', 'all', filterBuilding],
    queryFn: () => fieldApi.getWorkOrders(filterBuilding ? { building_id: filterBuilding } : undefined),
    refetchInterval: demoOffline ? false : 3000,
  });

  const { data: workers } = useQuery({
    queryKey: ['workers'],
    queryFn: fieldApi.getWorkers,
  });

  const reassignMutation = useMutation({
    mutationFn: ({ woId, assigneeId }: { woId: string; assigneeId: string }) =>
      fieldApi.reassign(woId, assigneeId, 'sup_sunita'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['work-orders'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const fieldWorkers = (workers || []).filter((w) => w.role === 'worker');

  return (
    <AppShell title={t('jobs')}>
      <div className="space-y-4 pb-6">
        {/* Building Filter */}
        <select
          value={filterBuilding}
          onChange={(e) => setFilterBuilding(e.target.value)}
          className="w-full min-h-[44px] rounded-xl bg-surface border border-hairline px-3 text-xs font-semibold text-ink"
        >
          <option value="">All Buildings</option>
          <option value="hostel">Hostel Block A</option>
          <option value="canteen">Canteen</option>
          <option value="academic">Academic Block B</option>
        </select>

        {isLoading ? (
          <div className="h-32 bg-sky-100 rounded-2xl animate-pulse" />
        ) : (orders || []).length === 0 ? (
          <div className="field-card bg-surface rounded-2xl p-8 border border-hairline text-center text-sm text-ink-muted">
            {t('no_jobs')}
          </div>
        ) : (
          <div className="space-y-3">
            {(orders || []).map((wo) => (
              <div
                key={wo.id}
                className="field-card bg-surface rounded-2xl p-4 border border-hairline shadow-card space-y-3"
              >
                <button
                  onClick={() => navigate(`/jobs/${wo.id}`)}
                  className="w-full text-left flex items-start justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-heading font-bold text-sm text-ink">{wo.building_name}</span>
                      {wo.escalated && (
                        <span className="px-2 py-0.5 rounded-full bg-alert text-white text-[10px] font-bold flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> Escalated
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-ink-muted mt-0.5">{wo.reason}</p>
                    <div className="text-[11px] font-bold text-primary mt-1 capitalize">
                      {wo.status.replace(/_/g, ' ')}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-ink-muted flex-shrink-0 mt-1" />
                </button>

                <div className="pt-2 border-t border-hairline flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-ink-muted">{t('reassign')}:</span>
                  <select
                    value={wo.assignee_id}
                    onChange={(e) => reassignMutation.mutate({ woId: wo.id, assigneeId: e.target.value })}
                    className="min-h-[38px] rounded-xl bg-sky-50 border border-hairline px-2.5 text-xs font-semibold text-ink"
                  >
                    {fieldWorkers.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
};
