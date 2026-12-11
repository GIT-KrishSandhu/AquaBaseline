import React, { createContext, useContext, useState, useEffect } from 'react';
import strings from './strings.json';

export type Lang = 'en' | 'hi';
type StringKey = keyof typeof strings.en;

interface FieldContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: StringKey, vars?: Record<string, string | number>) => string;
  outdoorMode: boolean;
  setOutdoorMode: (v: boolean) => void;
  demoOffline: boolean;
  setDemoOffline: (v: boolean) => void;
  personaId: string | null;
  setPersonaId: (id: string | null) => void;
  hideFrame: boolean;
  setHideFrame: (v: boolean) => void;
  explainerKey: string;
  setExplainerKey: (k: string) => void;
}

const FieldContext = createContext<FieldContextValue | null>(null);

export const FieldProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem('ab_field_lang');
    return saved === 'hi' ? 'hi' : 'en';
  });
  const [outdoorMode, setOutdoorModeState] = useState<boolean>(() => localStorage.getItem('ab_field_outdoor') === '1');
  const [demoOffline, setDemoOffline] = useState<boolean>(false);
  const [personaId, setPersonaIdState] = useState<string | null>(() => localStorage.getItem('ab_field_persona'));
  const [hideFrame, setHideFrame] = useState<boolean>(false);
  const [explainerKey, setExplainerKey] = useState<string>('persona');

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem('ab_field_lang', l);
  };
  const setOutdoorMode = (v: boolean) => {
    setOutdoorModeState(v);
    localStorage.setItem('ab_field_outdoor', v ? '1' : '0');
  };
  const setPersonaId = (id: string | null) => {
    setPersonaIdState(id);
    if (id) localStorage.setItem('ab_field_persona', id);
    else localStorage.removeItem('ab_field_persona');
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const t = (key: StringKey, vars?: Record<string, string | number>): string => {
    const dict = strings[lang] as Record<string, string>;
    let val = dict[key] || (strings.en as Record<string, string>)[key] || key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) val = val.replace(`{${k}}`, String(v));
    }
    return val;
  };

  return (
    <FieldContext.Provider
      value={{
        lang, setLang, t, outdoorMode, setOutdoorMode,
        demoOffline, setDemoOffline, personaId, setPersonaId,
        hideFrame, setHideFrame, explainerKey, setExplainerKey,
      }}
    >
      {children}
    </FieldContext.Provider>
  );
};

export function useField() {
  const ctx = useContext(FieldContext);
  if (!ctx) throw new Error('useField must be used inside FieldProvider');
  return ctx;
}

