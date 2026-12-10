import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { fieldApi } from '../lib/api';
import { useField } from '../i18n/useI18n';
import { AppShell } from '../components/AppShell';
import { Bell, MessageSquare } from 'lucide-react';

export const AlertsCentre: React.FC = () => {
  const { t, personaId, demoOffline, setExplainerKey } = useField();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [notifPerm, setNotifPerm] = useState<string>(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported');

  useEffect(() => {
    setExplainerKey('alerts');
  }, [setExplainerKey]);

  const { data: notifs, isLoading } = useQuery({
    queryKey: ['notifications', personaId],
    queryFn: () => fieldApi.getNotifications(personaId || undefined),
    refetchInterval: demoOffline ? false : 3000,
  });

  const readMutation = useMutation({
    mutationFn: (id: number) => fieldApi.markNotificationRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const handleRequestBrowserNotif = async () => {
    if (typeof Notification === 'undefined') return;
    const perm = await Notification.requestPermission();
    setNotifPerm(perm);
    if (perm === 'granted') {
      new Notification('AquaBaseline Field', { body: 'Browser alerts enabled for this demo session.' });
    }
  };

  return (
    <AppShell title={t('alerts')}>
      <div className="field-card bg-surface rounded-2xl p-4 border border-hairline flex items-center justify-between gap-3">
        <div className="text-xs">
          <div className="font-bold text-ink">Browser Notifications (Demo)</div>
          <div className="text-ink-muted">Status: {notifPerm}</div>
        </div>
        {notifPerm !== 'granted' && notifPerm !== 'unsupported' && (
          <button onClick={handleRequestBrowserNotif} className="px-3 py-2 rounded-full bg-primary text-white text-xs font-bold min-h-[40px]">Enable Alerts</button>
        )}
      </div>

      {isLoading ? (
        <div className="h-32 bg-sky-100 rounded-2xl animate-pulse" />
      ) : (notifs || []).length === 0 ? (
        <div className="field-card bg-surface rounded-2xl p-8 border border-hairline text-center text-sm text-ink-muted">No notifications yet.</div>
      ) : (
        <div className="space-y-3">
          {(notifs || []).map((n) => (
            <div
              key={n.id}
              onClick={() => {
                if (!n.read_at) readMutation.mutate(n.id);
                navigate(`/jobs/${n.work_order_id}`);
              }}
              className={`field-card bg-surface rounded-2xl p-4 border transition cursor-pointer space-y-1.5 ${
                n.read_at ? 'border-hairline opacity-80' : 'border-primary shadow-card'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary">
                  {n.channel === 'app' ? <Bell className="w-3.5 h-3.5" /> : <MessageSquare className="w-3.5 h-3.5 text-watch" />}
                  {n.channel.replace('_preview', '').toUpperCase()}
                </span>
                <div className="flex items-center gap-1.5">
                  {n.is_preview && <span className="px-2 py-0.5 rounded-full bg-watch-soft text-watch text-[10px] font-bold">{t('notification_preview')}</span>}
                  {!n.read_at && <span className="w-2.5 h-2.5 rounded-full bg-alert" aria-label="Unread" />}
                </div>
              </div>
              <div className="font-heading font-bold text-sm text-ink">{n.title}</div>
              <p className="text-xs text-ink-muted">{n.body}</p>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
};
