import React, { createContext, useCallback, useContext, useRef } from 'react';
import { useToast } from './Toast';

/**
 * Step result messages (e.g. weighbridge steps), shown as the app's standard toasts.
 *
 *   const { showResult } = useResultPopup();
 *   showResult({ variant: 'success' | 'error', title, message });
 */
const ResultPopupContext = createContext(null);
const DEDUPE_MS = 1500;

export function ResultPopupProvider({ children }) {
  const { showToast } = useToast();
  const lastRef = useRef({ key: '', at: 0 });

  const showResult = useCallback(
    ({ variant = 'success', title, message }) => {
      // Ignore an identical message fired again within 1.5s (React StrictMode runs
      // mount effects twice in development, which would show the toast twice).
      const key = `${variant}|${title}|${message}`;
      const now = Date.now();
      if (lastRef.current.key === key && now - lastRef.current.at < DEDUPE_MS) return;
      lastRef.current = { key, at: now };
      showToast({ variant, title, message });
    },
    [showToast]
  );

  return (
    <ResultPopupContext.Provider value={{ showResult }}>{children}</ResultPopupContext.Provider>
  );
}

export function useResultPopup() {
  const ctx = useContext(ResultPopupContext);
  if (!ctx) throw new Error('useResultPopup must be used inside ResultPopupProvider');
  return ctx;
}
