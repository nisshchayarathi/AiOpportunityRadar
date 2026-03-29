import { createContext, useContext, useMemo, useState } from 'react';

/** @typedef {'beginner'|'pro'} ExplainMode */

const ExplainModeContext = createContext(null);

export function ExplainModeProvider({ children }) {
  /** @type {[ExplainMode, Function]} */
  const [mode, setMode] = useState('beginner');

  const value = useMemo(
    () => ({
      mode,
      setMode,
      toggle: () => setMode((m) => (m === 'beginner' ? 'pro' : 'beginner')),
    }),
    [mode]
  );

  return <ExplainModeContext.Provider value={value}>{children}</ExplainModeContext.Provider>;
}

export function useExplainMode() {
  const ctx = useContext(ExplainModeContext);
  if (!ctx) throw new Error('useExplainMode must be used within ExplainModeProvider');
  return ctx;
}
