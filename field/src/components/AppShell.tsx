import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useField } from '../i18n/useI18n';
import { fieldApi } from '../lib/api';
import { getPendingActions, flushOfflineQueue } from '../lib/offlineQueue';
import { ClipboardList, Bell, User, LayoutDashboard, Users, WifiOff, Info, RefreshCw } from 'lucide-react';

export const AppShell: React.FC<{ title?: string; children: React.ReactNode }> = ({ title, children }) => {
  const { lang, setLang, t, outdoorMode, demoOffline, personaId } = useField();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [pendingCount, setPendingCount] = useState(0);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);

  const isSupervisor = personaId === 'sup_sunita';

  const { data: notifs } = useQuery({
    queryKey: ['notifications', personaId],
    queryFn: () => fieldApi.getNotifications(personaId || undefined),
    refetchInterval: demoOffline ? false : 3000,
    enabled: !!personaId,
  });

  const unreadCount = (notifs || []).filter((n) => n.channel === 'app' && !n.read_at).length;

  useEffect(() => {
    const checkPending = async () => {
      const list = await getPendingActions();
      setPendingCount(list.length);
    };
    checkPending();
    const timer = setInterval(checkPending, 1500);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!demoOffline && navigator.onLine) {
      flushOfflineQueue()
        .then((count) => {
          if (count > 0) {
            setPendingCount(0);
            setSyncMsg(`Synced ${count} offline action(s)`);
            queryClient.invalidateQueries();
            setTimeout(() => setSyncMsg(null), 3500);
          }
        })
        .catch(() => {});
    }
  }, [demoOffline, queryClient]);

  const workerTabs: Array<{ to: string; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { to: '/tasks', label: t('tasks'), icon: ClipboardList },
    { to: '/alerts', label: t('alerts'), icon: Bell, badge: unreadCount },
    { to: '/profile', label: t('profile'), icon: User },
  ];

  const supervisorTabs: Array<{ to: string; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { to: '/supervisor', label: t('overview'), icon: LayoutDashboard },
    { to: '/supervisor/jobs', label: t('jobs'), icon: ClipboardList },
    { to: '/supervisor/team', label: t('team'), icon: Users },
    { to: '/profile', label: t('profile'), icon: User },
  ];

  const tabs = isSupervisor ? supervisorTabs : workerTabs;

  return (
    <div className={`flex flex-col h-full min-h-0 ${outdoorMode ? 'outdoor-mode' : ''}`}>
      <header className="sticky top-0 z-30 h-14 bg-surface/95 backdrop-blur-md border-b border-hairline px-4 flex items-center justify-between gap-2 flex-shrink-0">
        <button onClick={() => navigate('/')} className="font-heading font-extrabold text-base text-ink truncate text-left">
          {title || t('app_name')}
        </button>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-soft text-primary-dark text-[11px] font-semibold" title={t('honesty_note')}>
            <Info className="w-3 h-3" />
            <span className="hidden xs:inline">{t('simulated_data')}</span>
          </span>

          {pendingCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-watch-soft text-watch text-[11px] font-bold">
              {t('pending_sync', { n: pendingCount })}
            </span>
          )}

          <button
            onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}
            className="px-2.5 py-1 rounded-full bg-sky-50 border border-hairline text-xs font-bold text-ink hover:border-primary min-h-[36px]"
            aria-label="Toggle language"
          >
            {lang === 'en' ? 'हिं' : 'EN'}
          </button>
        </div>
      </header>

      <div aria-live="polite">
        {demoOffline && (
          <div className="bg-watch-soft border-b border-watch/30 px-4 py-2 text-xs font-semibold text-watch flex items-center gap-2">
            <WifiOff className="w-4 h-4 flex-shrink-0" />
            <span>{t('offline_banner')}</span>
          </div>
        )}
        {syncMsg && (
          <div className="bg-normal-soft border-b border-normal/30 px-4 py-2 text-xs font-semibold text-normal flex items-center gap-2">
            <RefreshCw className="w-4 h-4 flex-shrink-0" />
            <span>{syncMsg}</span>
          </div>
        )}
      </div>

      <main className="flex-1 overflow-y-auto p-4 space-y-4">{children}</main>

      {personaId && (
        <nav className="bg-surface border-t border-hairline px-2 pt-1.5 pb-safe flex items-center justify-around flex-shrink-0">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.to === '/supervisor'}
                className={({ isActive }) =>
                  `relative flex flex-col items-center justify-center min-w-[64px] min-h-[48px] rounded-xl px-2 py-1 text-[11px] font-semibold transition ${
                    isActive ? 'text-primary' : 'text-ink-muted hover:text-ink'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div className="relative">
                      <Icon className="w-5 h-5" />
                      {'badge' in tab && tab.badge ? (
                        <span className="absolute -top-1.5 -right-2 bg-alert text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                          {tab.badge}
                        </span>
                      ) : null}
                    </div>
                    <span className="mt-0.5">{tab.label}</span>
                    {isActive && <span className="w-6 h-0.5 rounded-full bg-cyan mt-0.5" />}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      )}
    </div>
  );
};
