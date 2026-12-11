import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useField } from '../i18n/useI18n';
import { AppShell } from '../components/AppShell';
import { Globe, Sun, WifiOff, LogOut, Info, ListChecks } from 'lucide-react';

export const Profile: React.FC = () => {
  const { lang, setLang, t, outdoorMode, setOutdoorMode, demoOffline, setDemoOffline, personaId, setPersonaId, setExplainerKey } = useField();
  const navigate = useNavigate();

  useEffect(() => {
    setExplainerKey('profile');
  }, [setExplainerKey]);

  const handleSwitchPersona = () => {
    setPersonaId(null);
    navigate('/');
  };

  return (
    <AppShell title={t('profile')}>
      <div className="space-y-4 pb-8">
        <div className="field-card bg-surface rounded-2xl p-4 border border-hairline flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-ink-muted">Active Demo Persona</div>
            <div className="font-heading font-bold text-base text-ink">{personaId === 'sup_sunita' ? 'Sunita Sharma (Supervisor)' : 'Ramesh Kumar (Worker)'}</div>
          </div>
          <button onClick={handleSwitchPersona} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-sky-50 border border-hairline text-xs font-bold text-ink min-h-[40px]">
            <LogOut className="w-3.5 h-3.5" /> Switch
          </button>
        </div>

        <div className="field-card bg-surface rounded-2xl p-4 border border-hairline space-y-4">
          <div className="flex items-center justify-between min-h-[48px]">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-ink"><Globe className="w-5 h-5 text-primary" /> {t('language')}</div>
            <div className="inline-flex rounded-full bg-sky-50 p-1 border border-hairline">
              <button onClick={() => setLang('en')} className={`px-3 py-1 rounded-full text-xs font-bold ${lang === 'en' ? 'bg-primary text-white' : 'text-ink-muted'}`}>English</button>
              <button onClick={() => setLang('hi')} className={`px-3 py-1 rounded-full text-xs font-bold ${lang === 'hi' ? 'bg-primary text-white' : 'text-ink-muted'}`}>हिन्दी</button>
            </div>
          </div>

          <label className="flex items-center justify-between min-h-[48px] cursor-pointer border-t border-hairline pt-3">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-ink"><Sun className="w-5 h-5 text-watch" /> {t('outdoor_mode')}</div>
            <input type="checkbox" checked={outdoorMode} onChange={(e) => setOutdoorMode(e.target.checked)} className="w-5 h-5 accent-primary" />
          </label>

          <label className="flex items-center justify-between min-h-[48px] cursor-pointer border-t border-hairline pt-3">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-ink"><WifiOff className="w-5 h-5 text-alert" /> {t('offline_mode')}</div>
            <input type="checkbox" checked={demoOffline} onChange={(e) => setDemoOffline(e.target.checked)} className="w-5 h-5 accent-primary" />
          </label>
        </div>

        <div className="field-card bg-surface rounded-2xl p-4 border border-hairline space-y-2 text-xs text-ink-muted">
          <div className="flex items-center gap-1.5 font-bold text-ink text-sm"><Info className="w-4 h-4 text-primary" /> Honesty &amp; Privacy Notice</div>
          <p>{t('honesty_note')}</p>
          <p>Photos and notes stay in the local demo store. Real deployments require worker consent, retention rules, and compliance with India&apos;s data-protection law.</p>
        </div>

        <div className="field-card bg-surface rounded-2xl p-4 border border-hairline space-y-2 text-xs text-ink-muted">
          <div className="flex items-center gap-1.5 font-bold text-ink text-sm"><ListChecks className="w-4 h-4 text-primary" /> {t('future_work')}</div>
          <ul className="list-disc list-inside space-y-1">
            <li>Real user authentication &amp; role-based access</li>
            <li>Background push notifications (VAPID keys)</li>
            <li>WhatsApp Business &amp; India DLT SMS integration</li>
            <li>Physical pulse/ultrasonic meter ingest API</li>
            <li>Testing with real KIET campus maintenance staff</li>
          </ul>
        </div>
      </div>
    </AppShell>
  );
};

