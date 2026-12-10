import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { fieldApi } from '../lib/api';
import { useField } from '../i18n/useI18n';
import {
  Play, RotateCcw, WifiOff, Wifi, Smartphone, Maximize2, Minimize2,
  Zap, Droplets, ExternalLink, Bell,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const EXPLAINER_TEXT: Record<string, { title: string; body: string }> = {
  persona: {
    title: 'Persona Picker (Demo Login)',
    body: 'Workers and supervisors pick a fictional demo persona with zero passwords. Ramesh (plumber) sees his assigned jobs in English or Hindi; Sunita (supervisor) sees campus-wide response KPIs.',
  },
  tasks: {
    title: 'Worker Task Inbox',
    body: 'Alerts from AquaBaseline become actionable jobs sorted by priority. Each card shows a plain-language reason (never raw AI scores) and an accelerated SLA countdown.',
  },
  job: {
    title: 'Job Detail & 24-Hour Chart',
    body: 'A 5-step progress bar guides the plumber. The mini Recharts graph highlights flagged night hours against the building’s usual green band, with a safety reminder before opening any joint.',
  },
  scan: {
    title: 'QR Meter Confirmation',
    body: 'Scanning the meter QR ensures the worker is at the right building and pipe. Scanning a meter from another building returns a clear error so repairs are logged accurately.',
  },
  checklist: {
    title: 'Inspection Checklist & Evidence',
    body: 'Tailored checklists guide the inspection by fault type (night leak, tank overflow, stuck meter). Workers can attach up to 4 photos and a field note.',
  },
  outcome: {
    title: 'Outcome Reporting & Feedback Loop',
    body: 'Reporting "Real leak, fixed" or "False alarm" writes feedback directly back into the main AquaBaseline web app, updating alert precision and ESG metrics.',
  },
  verification: {
    title: 'Data-Driven Repair Verification',
    body: 'Instead of blindly trusting a "fixed" report, AquaBaseline checks the next 6 hours of simulated flow. If flow drops back to normal, the job closes as Verified; otherwise it Reopens.',
  },
  alerts: {
    title: 'Notification Centre & Channel Previews',
    body: 'In-app banners, vibration, and browser notifications are real in this demo. Telegram, WhatsApp, and SMS cards are clearly labelled "Preview only" (no external messaging gateways).',
  },
  supervisor: {
    title: 'Supervisor Overview & SLA Escalation',
    body: 'Tracks open jobs, unaccepted alerts, repeat leaks, and demo response-time KPIs. Unaccepted jobs past the accelerated SLA escalate automatically and notify Sunita.',
  },
  profile: {
    title: 'Language, Outdoor Mode & Honesty',
    body: 'Supports instant English/Hindi switching (with Noto Sans Devanagari), high-contrast Outdoor Mode for sunlight readability, and full disclosure of simulated data and future work.',
  },
};

export const PhoneFrame: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    lang, setLang, t, demoOffline, setDemoOffline,
    personaId, setPersonaId, hideFrame, setHideFrame, explainerKey,
  } = useField();

  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [speedFactor, setSpeedFactor] = useState<number>(15);
  const [forcedVerif, setForcedVerif] = useState<'verified' | 'reopened' | null>(null);
  const [lockPreview, setLockPreview] = useState<{ title: string; body: string } | null>(null);

  const triggerMutation = useMutation({
    mutationFn: ({ b, type }: { b: string; type: string }) => fieldApi.triggerDemo(b, type),
    onSuccess: (wo) => {
      queryClient.invalidateQueries({ queryKey: ['work-orders'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['supervisor-summary'] });
      setLockPreview({ title: wo.title, body: wo.reason });
      if (navigator.vibrate) navigator.vibrate([80, 40, 80]);
    },
  });

  const resetMutation = useMutation({
    mutationFn: fieldApi.resetDemo,
    onSuccess: () => {
      setForcedVerif(null);
      setLockPreview(null);
      setDemoOffline(false);
      queryClient.invalidateQueries();
    },
  });

  const handleSpeed = async (f: number) => {
    setSpeedFactor(f);
    await fieldApi.setSpeed(f);
  };

  const handleForceVerif = async (val: 'verified' | 'reopened' | null) => {
    setForcedVerif(val);
    await fieldApi.forceVerification(val);
  };

  const explainer = EXPLAINER_TEXT[explainerKey] || EXPLAINER_TEXT.persona;

  if (hideFrame) {
    return (
      <div className="min-h-[100dvh] w-full bg-sky-50 relative">
        <button
          onClick={() => setHideFrame(false)}
          className="hidden lg:inline-flex fixed top-3 right-3 z-50 items-center gap-1.5 px-3 py-1.5 rounded-full bg-ink text-white text-xs font-semibold shadow-md hover:bg-primary transition"
        >
          <Minimize2 className="w-3.5 h-3.5" /> Show Phone Frame
        </button>
        <div className="max-w-[430px] mx-auto min-h-[100dvh] bg-sky-50 shadow-xl">{children}</div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-gradient-to-br from-[#E0F2FE] via-[#F0F9FF] to-[#DCFCE7] flex flex-col">
      <div className="hidden lg:flex items-center justify-between px-6 py-3 border-b border-hairline bg-surface/80 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-primary to-cyan flex items-center justify-center text-white">
            <Droplets className="w-4 h-4" />
          </div>
          <div>
            <span className="font-heading font-extrabold text-sm text-ink">AquaBaseline Field</span>
            <span className="ml-2 px-2 py-0.5 rounded-full bg-cyan-soft text-primary-dark text-[11px] font-semibold">
              Mode A · Mobile PWA Demo (390×844)
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <a
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 border border-hairline text-xs font-semibold text-ink transition"
          >
            <span>Open AquaBaseline Web</span>
            <ExternalLink className="w-3.5 h-3.5 text-primary" />
          </a>
          <a
            href="/field/qr"
            onClick={(e) => {
              e.preventDefault();
              navigate('/qr');
            }}
            className="px-3 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 border border-hairline text-xs font-semibold text-ink transition"
          >
            Printable QR Sheet
          </a>
          <button
            onClick={() => setHideFrame(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-ink text-white text-xs font-semibold hover:bg-primary transition"
          >
            <Maximize2 className="w-3.5 h-3.5" /> Hide Frame
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row items-center lg:items-start justify-center lg:gap-8 lg:px-6 lg:py-6 max-w-[1360px] mx-auto w-full">
        <aside className="hidden lg:flex flex-col w-80 bg-surface rounded-3xl p-5 border border-hairline shadow-card space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-hairline pb-3">
            <span className="font-heading font-extrabold text-sm text-ink flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-primary" /> {t('demo_controls')}
            </span>
            <button
              onClick={() => resetMutation.mutate()}
              disabled={resetMutation.isPending}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-50 hover:bg-alert-soft text-ink hover:text-alert font-semibold transition"
            >
              <RotateCcw className="w-3 h-3" /> {t('reset_demo')}
            </button>
          </div>

          <div className="space-y-1.5">
            <span className="font-semibold text-ink-muted uppercase tracking-wider text-[10px]">Switch Persona</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => { setPersonaId('w_ramesh'); navigate('/tasks'); }}
                className={`py-2 px-3 rounded-xl font-semibold border transition ${
                  personaId === 'w_ramesh' ? 'bg-primary text-white border-primary' : 'bg-sky-50 text-ink border-hairline hover:border-primary'
                }`}
              >
                Ramesh ({t('persona_worker')})
              </button>
              <button
                onClick={() => { setPersonaId('sup_sunita'); navigate('/supervisor'); }}
                className={`py-2 px-3 rounded-xl font-semibold border transition ${
                  personaId === 'sup_sunita' ? 'bg-primary text-white border-primary' : 'bg-sky-50 text-ink border-hairline hover:border-primary'
                }`}
              >
                Sunita ({t('persona_supervisor')})
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="font-semibold text-ink-muted uppercase tracking-wider text-[10px]">Simulate New Alert</span>
            <div className="grid grid-cols-1 gap-2">
              <button
                onClick={() => triggerMutation.mutate({ b: 'hostel', type: 'night_leak' })}
                disabled={triggerMutation.isPending}
                className="py-2 px-3 rounded-xl bg-alert-soft text-alert hover:bg-red-200 font-bold flex items-center justify-center gap-1.5 transition"
              >
                <Play className="w-3.5 h-3.5" /> {t('trigger_leak')} (Hostel)
              </button>
              <button
                onClick={() => triggerMutation.mutate({ b: 'canteen', type: 'tank_overflow' })}
                disabled={triggerMutation.isPending}
                className="py-2 px-3 rounded-xl bg-watch-soft text-watch hover:bg-amber-200 font-bold flex items-center justify-center gap-1.5 transition"
              >
                <Play className="w-3.5 h-3.5" /> {t('trigger_overflow')} (Canteen)
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="font-semibold text-ink-muted uppercase tracking-wider text-[10px]">Verification Outcome Override</span>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                onClick={() => handleForceVerif(null)}
                className={`py-1.5 px-2 rounded-lg font-semibold border ${forcedVerif === null ? 'bg-ink text-white border-ink' : 'bg-sky-50 text-ink border-hairline'}`}
              >
                Auto
              </button>
              <button
                onClick={() => handleForceVerif('verified')}
                className={`py-1.5 px-2 rounded-lg font-semibold border ${forcedVerif === 'verified' ? 'bg-normal text-white border-normal' : 'bg-normal-soft text-normal border-normal/30'}`}
              >
                Normal
              </button>
              <button
                onClick={() => handleForceVerif('reopened')}
                className={`py-1.5 px-2 rounded-lg font-semibold border ${forcedVerif === 'reopened' ? 'bg-alert text-white border-alert' : 'bg-alert-soft text-alert border-alert/30'}`}
              >
                Still High
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              onClick={() => handleSpeed(speedFactor === 15 ? 180 : 15)}
              className={`py-2 px-2.5 rounded-xl border font-semibold flex items-center justify-center gap-1 ${
                speedFactor > 15 ? 'bg-cyan-soft text-primary-dark border-cyan' : 'bg-sky-50 text-ink border-hairline'
              }`}
            >
              <Zap className="w-3.5 h-3.5" /> {speedFactor}x Speed
            </button>
            <button
              onClick={() => setDemoOffline(!demoOffline)}
              className={`py-2 px-2.5 rounded-xl border font-semibold flex items-center justify-center gap-1 ${
                demoOffline ? 'bg-watch-soft text-watch border-watch' : 'bg-sky-50 text-ink border-hairline'
              }`}
            >
              {demoOffline ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
              {demoOffline ? 'Offline ON' : 'Online'}
            </button>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-hairline">
            <span className="font-semibold text-ink-muted">{t('language')}</span>
            <div className="inline-flex rounded-full bg-sky-50 p-0.5 border border-hairline">
              <button
                onClick={() => setLang('en')}
                className={`px-3 py-1 rounded-full font-bold ${lang === 'en' ? 'bg-primary text-white' : 'text-ink-muted'}`}
              >
                EN
              </button>
              <button
                onClick={() => setLang('hi')}
                className={`px-3 py-1 rounded-full font-bold ${lang === 'hi' ? 'bg-primary text-white' : 'text-ink-muted'}`}
              >
                हिं
              </button>
            </div>
          </div>

          {lockPreview && (
            <div className="p-3 rounded-2xl bg-ink text-white space-y-1 shadow-md animate-pulse">
              <div className="flex items-center justify-between text-[10px] text-cyan-soft">
                <span className="flex items-center gap-1 font-bold uppercase"><Bell className="w-3 h-3" /> Lock-Screen Preview</span>
                <span>now</span>
              </div>
              <div className="font-bold text-xs">{lockPreview.title}</div>
              <div className="text-[11px] text-sky-100">{lockPreview.body}</div>
            </div>
          )}
        </aside>

        <div className="w-full lg:w-[410px] lg:h-[864px] lg:rounded-[44px] lg:p-[10px] lg:bg-[#0B2E3B] lg:shadow-2xl flex flex-col flex-shrink-0">
          <div className="w-full h-[100dvh] lg:h-full bg-sky-50 lg:rounded-[34px] overflow-hidden flex flex-col relative">
            <div className="hidden lg:flex items-center justify-between px-6 pt-2 pb-1 bg-surface text-[11px] font-semibold text-ink select-none flex-shrink-0">
              <span>09:41</span>
              <div className="w-20 h-4 bg-[#0B2E3B] rounded-full" aria-hidden="true" />
              <span className="flex items-center gap-1">{demoOffline ? 'No Signal' : '5G'} · 92%</span>
            </div>
            <div className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col">{children}</div>
          </div>
        </div>

        <aside className="hidden lg:flex flex-col w-72 bg-surface rounded-3xl p-5 border border-hairline shadow-card space-y-4 text-xs">
          <span className="font-heading font-extrabold text-xs uppercase tracking-wider text-primary">What You&apos;re Seeing</span>
          <h3 className="font-heading font-bold text-base text-ink leading-snug">{explainer.title}</h3>
          <p className="text-ink-muted leading-relaxed">{explainer.body}</p>
          <div className="pt-3 border-t border-hairline space-y-2">
            <span className="font-bold text-ink block text-[11px]">Honest Prototype Note</span>
            <p className="text-[11px] text-ink-muted leading-relaxed">
              {t('honesty_note')} Real push, WhatsApp/SMS gateways, and physical meters are listed under Future Work.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};
