import React, { createContext, useContext, useState } from 'react';

export type UserRole = 'admin' | 'staff' | 'visitor';
export type ProblemOutcome = 'fixed' | 'false_alarm' | 'meter_problem';

export interface ProblemFeedbackEntry {
  outcome: ProblemOutcome;
  note: string;
  updatedAt: string;
}

interface PreferencesContextValue {
  role: UserRole | null;
  setRole: (r: UserRole | null) => void;
  showTechnical: boolean;
  setShowTechnical: (v: boolean) => void;
  feedbackMap: Record<string, ProblemFeedbackEntry>;
  saveFeedback: (eventId: string, outcome: ProblemOutcome, note: string) => void;
  resetFeedback: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export const PreferencesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [role, setRoleState] = useState<UserRole | null>(() => {
    const saved = localStorage.getItem('ab_user_role');
    return saved === 'admin' || saved === 'staff' || saved === 'visitor' ? saved : null;
  });

  const [showTechnical, setShowTechnicalState] = useState<boolean>(() => {
    return localStorage.getItem('ab_show_tech') === '1';
  });

  const [feedbackMap, setFeedbackMap] = useState<Record<string, ProblemFeedbackEntry>>(() => {
    try {
      const raw = localStorage.getItem('ab_problem_feedback');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const setRole = (r: UserRole | null) => {
    setRoleState(r);
    if (r) localStorage.setItem('ab_user_role', r);
    else localStorage.removeItem('ab_user_role');
  };

  const setShowTechnical = (v: boolean) => {
    setShowTechnicalState(v);
    localStorage.setItem('ab_show_tech', v ? '1' : '0');
  };

  const saveFeedback = (eventId: string, outcome: ProblemOutcome, note: string) => {
    const next = {
      ...feedbackMap,
      [eventId]: { outcome, note, updatedAt: new Date().toISOString() },
    };
    setFeedbackMap(next);
    localStorage.setItem('ab_problem_feedback', JSON.stringify(next));
  };

  const resetFeedback = () => {
    setFeedbackMap({});
    localStorage.removeItem('ab_problem_feedback');
  };

  return (
    <PreferencesContext.Provider
      value={{ role, setRole, showTechnical, setShowTechnical, feedbackMap, saveFeedback, resetFeedback }}
    >
      {children}
    </PreferencesContext.Provider>
  );
};

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used inside PreferencesProvider');
  return ctx;
}
