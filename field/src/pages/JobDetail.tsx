import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fieldApi } from '../lib/api';
import { useField } from '../i18n/useI18n';
import { enqueueAction } from '../lib/offlineQueue';
import { AppShell } from '../components/AppShell';
import { ResponsiveContainer, ComposedChart, Line, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { Check, QrCode, Camera, ShieldAlert, ArrowLeft, CheckCircle2, AlertTriangle, Droplets } from 'lucide-react';

const CHECKLISTS: Record<string, string[]> = {
  night_leak: [
    'With taps closed, is the meter still moving?',
    'Check overhead tank float valves',
    'Check pump/valve room for drips',
    'Check visible joints, taps, and flush tanks',
  ],
  tank_overflow: [
    'Is the tank overflowing?',
    'Check float valve and inlet valve',
    'Check the pump timer',
  ],
  stuck_meter: [
    'Check meter display and battery/wiring',
    'Compare with a manual bucket/dial reading',
  ],
  data_gap: [
    'Check gateway power and connectivity',
    'Check meter cable or radio antenna',
  ],
};

export const JobDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t, personaId, demoOffline, setExplainerKey } = useField();

  const [stepMode, setStepMode] = useState<'overview' | 'scan' | 'checklist' | 'outcome' | 'verification'>('overview');
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});
  const [noteText, setNoteText] = useState('');
  const [outcome, setOutcome] = useState<'real_leak_fixed' | 'false_alarm' | 'meter_error'>('real_leak_fixed');
  const [cause, setCause] = useState('float_valve');
  const [parts, setParts] = useState('');
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanOk, setScanOk] = useState<string | null>(null);
  const [verifState, setVerifState] = useState<{ result: string; explanation: string } | null>(null);

  const { data: wo, isLoading } = useQuery({
    queryKey: ['work-order', id],
    queryFn: () => fieldApi.getWorkOrder(id!),
    enabled: !!id,
    refetchInterval: demoOffline ? false : 4000,
  });

  const { data: meters } = useQuery({ queryKey: ['meters'], queryFn: fieldApi.getMeters });

  useEffect(() => {
    setExplainerKey(stepMode === 'overview' ? 'job' : stepMode);
  }, [stepMode, setExplainerKey]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['work-order', id] });
    queryClient.invalidateQueries({ queryKey: ['work-orders'] });
    queryClient.invalidateQueries({ queryKey: ['supervisor-summary'] });
  };

  const handleAcknowledge = async () => {
    if (!wo) return;
    if (demoOffline) { await enqueueAction('acknowledge', wo.id, { worker_id: personaId || 'w_ramesh' }); return; }
    await fieldApi.acknowledge(wo.id, personaId || 'w_ramesh');
    invalidateAll();
  };

  const handleEnRoute = async () => {
    if (!wo) return;
    if (demoOffline) { await enqueueAction('status', wo.id, { to: 'en_route', actor_id: personaId || 'w_ramesh' }); return; }
    await fieldApi.changeStatus(wo.id, 'en_route', personaId || 'w_ramesh');
    invalidateAll();
  };

  const handleScan = async (qrCode: string) => {
    if (!wo) return;
    setScanError(null);
    try {
      const res = await fieldApi.scanMeter(wo.id, qrCode, personaId || 'w_ramesh');
      setScanOk(`${t('meter_confirmed')}: ${res.meter.id}`);
      invalidateAll();
      setTimeout(() => setStepMode('checklist'), 900);
    } catch (e: any) {
      setScanError(e.message || 'QR scan failed');
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!wo || !e.target.files?.[0]) return;
    await fieldApi.uploadPhoto(wo.id, e.target.files[0]);
    invalidateAll();
  };

  const handleChecklistContinue = async () => {
    if (wo && noteText.trim() && !demoOffline) {
      await fieldApi.addNote(wo.id, noteText.trim());
      setNoteText('');
      invalidateAll();
    }
    setStepMode('outcome');
  };

  const handleResolveSubmit = async () => {
    if (!wo) return;
    const payload = {
      outcome,
      actor_id: personaId || 'w_ramesh',
      cause: outcome === 'real_leak_fixed' ? cause : undefined,
      parts: outcome === 'real_leak_fixed' ? parts : undefined,
      notes: noteText || undefined,
    };
    if (demoOffline) {
      await enqueueAction('resolve', wo.id, payload);
      navigate('/tasks');
      return;
    }
    await fieldApi.resolve(wo.id, payload);
    invalidateAll();
    if (outcome === 'real_leak_fixed') {
      setStepMode('verification');
      setVerifState(null);
      setTimeout(async () => {
        const res = await fieldApi.getVerification(wo.id);
        setVerifState({ result: res.result, explanation: res.explanation });
        if (res.result === 'verified' && navigator.vibrate) navigator.vibrate([80, 40, 80]);
        invalidateAll();
      }, 2200);
    } else {
      navigate('/tasks');
    }
  };

  if (isLoading || !wo) {
    return (
      <AppShell title="Job">
        <div className="h-40 bg-sky-100 rounded-2xl animate-pulse" />
      </AppShell>
    );
  }

  const steps = ['new', 'acknowledged', 'en_route', 'inspecting', 'verified'];
  const currentStepIdx = wo.status === 'verified' ? 4 : wo.status === 'fixed_pending_verification' ? 3 : Math.max(0, steps.indexOf(wo.status));
  const buildingMeter = (meters || []).find((m) => m.building_id === wo.building_id);
  const wrongMeter = (meters || []).find((m) => m.building_id !== wo.building_id);
  const checklistItems = CHECKLISTS[wo.type] || CHECKLISTS.night_leak;

  return (
    <AppShell title={wo.building_name}>
      <button onClick={() => (stepMode === 'overview' ? navigate(-1) : setStepMode('overview'))} className="inline-flex items-center gap-1.5 text-xs font-bold text-primary min-h-[36px]">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="field-card bg-surface rounded-2xl p-4 border border-hairline">
        <div className="flex items-center justify-between">
          {['New', 'Accepted', 'On way', 'Inspect', 'Verified'].map((label, idx) => {
            const done = idx < currentStepIdx || wo.status === 'verified';
            const current = idx === currentStepIdx && wo.status !== 'verified';
            return (
              <div key={label} className="flex flex-col items-center flex-1">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition ${done ? 'bg-primary border-primary text-white' : current ? 'bg-cyan-soft border-cyan text-ink' : 'bg-sky-50 border-hairline text-ink-muted'}`}>
                  {done ? <Check className="w-4 h-4" /> : idx + 1}
                </div>
                <span className="text-[10px] font-semibold text-ink-muted mt-1">{label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {stepMode === 'overview' && (
        <div className="space-y-4 pb-20">
          <div className="field-card bg-surface rounded-2xl p-4 border border-hairline space-y-2">
            <div className="text-xs font-bold uppercase text-primary">{wo.type.replace('_', ' ')}</div>
            <h2 className="font-heading font-extrabold text-lg text-ink">{wo.title}</h2>
            <p className="text-sm text-ink">{wo.reason}</p>
            {wo.status === 'reopened' && (
              <div className="p-3 rounded-xl bg-alert-soft text-alert text-xs font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{t('reopened')}</span>
              </div>
            )}
          </div>

          <div className="field-card bg-surface rounded-2xl p-4 border border-hairline space-y-2">
            <div className="text-xs font-bold text-ink">Last 24 Hours Flow (Litres/hour)</div>
            <div className="h-40 w-full" aria-label="24-hour building water flow chart">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={wo.series} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                  <XAxis dataKey="hour" fontSize={10} stroke="#4F6B78" tickFormatter={(h) => `${h}h`} />
                  <YAxis fontSize={10} stroke="#4F6B78" />
                  <Tooltip />
                  <Area type="monotone" dataKey="expected_hi" fill="#DCFCE7" stroke="transparent" fillOpacity={0.7} />
                  <Line type="monotone" dataKey="flow" stroke="#0D9488" strokeWidth={2} dot={(props: any) => !props.payload.flag ? <g key={props.key} /> : <circle key={props.key} cx={props.cx} cy={props.cy} r={4} fill="#DC2626" stroke="#FFF" strokeWidth={1.5} />} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-watch-soft/70 border border-watch/30 text-xs text-ink font-semibold flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-watch flex-shrink-0" />
            <span>{t('safety_tip')}</span>
          </div>

          <div className="pt-2">
            {wo.status === 'new' && <button onClick={handleAcknowledge} className="w-full min-h-[56px] rounded-2xl bg-primary hover:bg-primary-dark text-white font-bold text-base shadow-md transition">{t('accept')}</button>}
            {wo.status === 'acknowledged' && <button onClick={handleEnRoute} className="w-full min-h-[56px] rounded-2xl bg-primary hover:bg-primary-dark text-white font-bold text-base shadow-md transition">{t('on_my_way')}</button>}
            {wo.status === 'en_route' && <button onClick={() => setStepMode('scan')} className="w-full min-h-[56px] rounded-2xl bg-primary hover:bg-primary-dark text-white font-bold text-base shadow-md transition">{t('arrived')} · {t('scan_meter')}</button>}
            {(wo.status === 'inspecting' || wo.status === 'reopened') && <button onClick={() => setStepMode('checklist')} className="w-full min-h-[56px] rounded-2xl bg-primary hover:bg-primary-dark text-white font-bold text-base shadow-md transition">{t('start_inspection')}</button>}
            {wo.status === 'fixed_pending_verification' && <button onClick={() => setStepMode('verification')} className="w-full min-h-[56px] rounded-2xl bg-cyan hover:bg-primary text-white font-bold text-base shadow-md transition">{t('checking_data')}</button>}
          </div>
        </div>
      )}

      {stepMode === 'scan' && (
        <div className="field-card bg-surface rounded-2xl p-5 border border-hairline space-y-4 text-center">
          <div className="w-24 h-24 rounded-3xl border-4 border-dashed border-primary bg-sky-50 flex items-center justify-center mx-auto"><QrCode className="w-12 h-12 text-primary" /></div>
          <h3 className="font-heading font-bold text-lg text-ink">{t('scan_meter')}</h3>
          <p className="text-xs text-ink-muted">Expected meter: <strong>{buildingMeter?.id || 'M-HST-01'}</strong> ({buildingMeter?.location_hint})</p>
          {scanOk && <div className="p-3 rounded-xl bg-normal-soft text-normal font-bold text-sm">{scanOk}</div>}
          {scanError && <div className="p-3 rounded-xl bg-alert-soft text-alert font-bold text-xs">{scanError}</div>}
          <button onClick={() => handleScan(buildingMeter?.qr_code || 'AQUA:M-HST-01')} className="w-full min-h-[56px] rounded-2xl bg-primary text-white font-bold text-base shadow-md">{t('simulate_scan')} ({buildingMeter?.id || 'Correct Meter'})</button>
          {wrongMeter && <button onClick={() => handleScan(wrongMeter.qr_code)} className="w-full min-h-[48px] rounded-2xl border border-hairline text-ink-muted text-xs font-semibold">Test wrong meter ({wrongMeter.id})</button>}
        </div>
      )}

      {stepMode === 'checklist' && (
        <div className="space-y-4 pb-8">
          <div className="field-card bg-surface rounded-2xl p-4 border border-hairline space-y-3">
            <h3 className="font-heading font-bold text-base text-ink">{t('checklist')}</h3>
            <div className="space-y-2">
              {checklistItems.map((item, idx) => (
                <label key={idx} className="flex items-center gap-3 p-3 rounded-xl bg-sky-50 border border-hairline min-h-[48px] cursor-pointer">
                  <input type="checkbox" checked={!!checkedItems[idx]} onChange={(e) => setCheckedItems({ ...checkedItems, [idx]: e.target.checked })} className="w-5 h-5 accent-primary rounded" />
                  <span className="text-sm text-ink font-medium">{item}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="field-card bg-surface rounded-2xl p-4 border border-hairline space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-ink">{t('add_photo')}</span>
              <span className="text-xs text-ink-muted">{wo.evidence.filter((e) => e.kind === 'photo').length}/4</span>
            </div>
            <label className="w-full min-h-[48px] rounded-xl border-2 border-dashed border-primary/50 bg-sky-50 flex items-center justify-center gap-2 text-sm font-bold text-primary cursor-pointer">
              <Camera className="w-5 h-5" /> {t('add_photo')}
              <input type="file" accept="image/jpeg,image/png" capture="environment" onChange={handlePhotoUpload} className="hidden" />
            </label>
            <textarea rows={2} value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder={t('add_note')} className="w-full rounded-xl border border-hairline bg-sky-50 p-3 text-sm text-ink" />
          </div>

          <button onClick={handleChecklistContinue} className="w-full min-h-[56px] rounded-2xl bg-primary text-white font-bold text-base shadow-md">{t('continue')}</button>
        </div>
      )}

      {stepMode === 'outcome' && (
        <div className="space-y-4 pb-8">
          <div className="field-card bg-surface rounded-2xl p-4 border border-hairline space-y-3">
            <h3 className="font-heading font-bold text-base text-ink">{t('outcome')}</h3>
            <div className="space-y-2">
              {([
                { id: 'real_leak_fixed', label: t('real_leak_fixed'), color: 'border-normal bg-normal-soft text-normal' },
                { id: 'false_alarm', label: t('false_alarm'), color: 'border-watch bg-watch-soft text-watch' },
                { id: 'meter_error', label: t('meter_error'), color: 'border-alert bg-alert-soft text-alert' },
              ] as const).map((opt) => (
                <button key={opt.id} onClick={() => setOutcome(opt.id)} className={`w-full min-h-[52px] rounded-2xl px-4 font-bold text-sm border-2 text-left transition ${outcome === opt.id ? opt.color : 'border-hairline bg-sky-50 text-ink'}`}>
                  {opt.label}
                </button>
              ))}
            </div>

            {outcome === 'real_leak_fixed' && (
              <div className="space-y-3 pt-2">
                <div>
                  <label className="text-xs font-bold text-ink-muted block mb-1">{t('cause')}</label>
                  <select value={cause} onChange={(e) => setCause(e.target.value)} className="w-full min-h-[48px] rounded-xl border border-hairline bg-sky-50 px-3 text-sm font-semibold text-ink">
                    <option value="pipe_joint">{t('cause_pipe_joint')}</option>
                    <option value="float_valve">{t('cause_float_valve')}</option>
                    <option value="tap_open">{t('cause_tap_open')}</option>
                    <option value="tank_overflow">{t('cause_tank_overflow')}</option>
                    <option value="other">{t('cause_other')}</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-ink-muted block mb-1">{t('parts_used')}</label>
                  <input type="text" value={parts} onChange={(e) => setParts(e.target.value)} placeholder="e.g. Brass float valve" className="w-full min-h-[48px] rounded-xl border border-hairline bg-sky-50 px-3 text-sm text-ink" />
                </div>
              </div>
            )}
          </div>
          <button onClick={handleResolveSubmit} className="w-full min-h-[56px] rounded-2xl bg-primary text-white font-bold text-base shadow-md">{t('submit')}</button>
        </div>
      )}

      {stepMode === 'verification' && (
        <div className="field-card bg-surface rounded-2xl p-6 border border-hairline text-center space-y-5 my-4">
          {!verifState ? (
            <>
              <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
                <div className="absolute inset-0 rounded-full bg-cyan/30 animate-ripple" />
                <div className="w-16 h-16 rounded-full bg-primary text-white flex items-center justify-center relative z-10"><Droplets className="w-8 h-8" /></div>
              </div>
              <h3 className="font-heading font-bold text-lg text-ink">{t('checking_data')}</h3>
              <p className="text-xs text-ink-muted">Checking simulated post-repair flow over the next 6 hours (accelerated for demo)...</p>
            </>
          ) : verifState.result === 'verified' ? (
            <>
              <CheckCircle2 className="w-16 h-16 text-normal mx-auto" />
              <h3 className="font-heading font-extrabold text-lg text-normal">{t('verified')}</h3>
              <p className="text-xs text-ink-muted">{verifState.explanation}</p>
              <button onClick={() => navigate('/tasks')} className="w-full min-h-[52px] rounded-2xl bg-primary text-white font-bold text-sm">Back to {t('tasks')}</button>
            </>
          ) : (
            <>
              <AlertTriangle className="w-16 h-16 text-alert mx-auto" />
              <h3 className="font-heading font-extrabold text-lg text-alert">{t('reopened')}</h3>
              <p className="text-xs text-ink-muted">{verifState.explanation}</p>
              <button onClick={() => setStepMode('checklist')} className="w-full min-h-[52px] rounded-2xl bg-alert text-white font-bold text-sm">Re-inspect Now</button>
            </>
          )}
        </div>
      )}
    </AppShell>
  );
};

