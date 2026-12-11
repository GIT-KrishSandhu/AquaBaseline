import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fieldApi } from '../lib/api';
import { useField } from '../i18n/useI18n';
import { AppShell } from '../components/AppShell';
import { Droplets, Wrench, ShieldCheck, ArrowRight, Info } from 'lucide-react';

export const PersonaPicker: React.FC = () => {
  const { t, setPersonaId, setLang, setExplainerKey } = useField();
  const navigate = useNavigate();

  useEffect(() => {
    setExplainerKey('persona');
  }, [setExplainerKey]);

  const { data: workers } = useQuery({
    queryKey: ['workers'],
    queryFn: fieldApi.getWorkers,
  });

  const handleSelect = async (id: string, role: string, defaultLang?: 'en' | 'hi') => {
    try {
      await fieldApi.login(id);
    } catch {
      // Demo fallback even if offline
    }
    setPersonaId(id);
    if (defaultLang) setLang(defaultLang);
    navigate(role === 'supervisor' ? '/supervisor' : '/tasks');
  };

  const ramesh = workers?.find((w) => w.id === 'w_ramesh');
  const sunita = workers?.find((w) => w.id === 'sup_sunita');

  return (
    <AppShell title={t('app_name')}>
      <div className="space-y-5 py-2">
        <div className="bg-gradient-to-br from-[#E0F2FE] via-[#ECFEFF] to-[#DCFCE7] rounded-3xl p-5 border border-hairline text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-primary to-cyan text-white flex items-center justify-center mx-auto shadow-sm">
            <Droplets className="w-6 h-6" />
          </div>
          <h1 className="font-heading font-extrabold text-xl text-ink">{t('app_name')}</h1>
          <p className="text-sm text-ink-muted">{t('choose_persona')}</p>
        </div>

        <button
          onClick={() => handleSelect(ramesh?.id || 'w_ramesh', 'worker')}
          className="field-card w-full text-left bg-surface rounded-2xl p-5 border border-hairline shadow-card hover:border-primary transition flex items-center justify-between gap-3 min-h-[84px]"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-primary-soft text-primary flex items-center justify-center flex-shrink-0">
              <Wrench className="w-6 h-6" />
            </div>
            <div>
              <div className="font-heading font-bold text-base text-ink">{ramesh?.name || 'Ramesh Kumar (Demo)'}</div>
              <div className="text-xs font-semibold text-primary mt-0.5">{t('persona_worker')} · Hostel &amp; Academic</div>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-primary flex-shrink-0" />
        </button>

        <button
          onClick={() => handleSelect(sunita?.id || 'sup_sunita', 'supervisor')}
          className="field-card w-full text-left bg-surface rounded-2xl p-5 border border-hairline shadow-card hover:border-primary transition flex items-center justify-between gap-3 min-h-[84px]"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-cyan-soft text-primary-dark flex items-center justify-center flex-shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="font-heading font-bold text-base text-ink">{sunita?.name || 'Sunita Sharma (Demo)'}</div>
              <div className="text-xs font-semibold text-primary-dark mt-0.5">{t('persona_supervisor')} · All 3 Buildings</div>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-primary flex-shrink-0" />
        </button>

        <div className="p-3.5 rounded-2xl bg-surface border border-hairline text-xs text-ink-muted flex items-start gap-2.5">
          <Info className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
          <span>{t('honesty_note')} No real passwords or personal data are used.</span>
        </div>
      </div>
    </AppShell>
  );
};

