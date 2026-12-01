'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { ConfigProvider } from 'antd';
import { appThemeFor, paletteFor } from './tokens';

/*
 * The CSS variables are written once by app/layout.js (generated from tokens.js, light on :root and
 * dark on [data-theme="dark"]). This provider only decides which theme is active, stores the choice
 * and hands antd its matching theme.
 */
const ThemeContext = createContext({ mode: 'light', resolved: 'light', setMode: () => {} });

const KEY = 'ws-theme';

export function ThemeProvider({ children }) {
  const [mode, setStoredMode] = useState('light');
  const [systemDark, setSystemDark] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === 'dark' || saved === 'system') setStoredMode(saved);
    } catch {
      // storage can be blocked; light stays
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    setSystemDark(media.matches);
    const update = (e) => setSystemDark(e.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  const resolved = mode === 'system' ? (systemDark ? 'dark' : 'light') : mode;

  useEffect(() => {
    document.documentElement.dataset.theme = resolved;
    document.documentElement.style.colorScheme = resolved;
  }, [resolved]);

  const setMode = (next) => {
    const value = next === 'dark' || next === 'system' ? next : 'light';
    setStoredMode(value);
    try {
      localStorage.setItem(KEY, value);
    } catch {
      // the choice still applies for this visit
    }
  };

  const context = useMemo(() => ({ mode, resolved, setMode }), [mode, resolved]);

  return (
    <ThemeContext.Provider value={context}>
      <ConfigProvider theme={appThemeFor(resolved)}>{children}</ConfigProvider>
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
export const useThemeColors = () => {
  const { resolved } = useTheme();
  return useMemo(() => paletteFor(resolved), [resolved]);
};
