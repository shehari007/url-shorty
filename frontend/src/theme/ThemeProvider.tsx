'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

/**
 * Light/dark mode for the whole app.
 *
 * Deliberately free of antd: the public site is plain HTML and CSS variables,
 * and only `/admin` mounts Ant Design (see `AntdProvider`). Keeping antd's
 * registry out of the root layout is what keeps its runtime off public pages.
 */

type Mode = 'light' | 'dark';

interface ThemeContextValue {
  mode: Mode;
  toggle: () => void;
  /** False until the stored preference has been read, so nothing flashes. */
  ready: boolean;
}

const ThemeContext = createContext<ThemeContextValue>({ mode: 'light', toggle: () => {}, ready: false });

export const useThemeMode = () => useContext(ThemeContext);

export const THEME_STORAGE_KEY = 'shorty-theme';

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Always start light so server and first client render agree; the real
  // preference is applied in the effect below (the inline script in the
  // document head has already painted the correct colours by then).
  const [mode, setMode] = useState<Mode>('light');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let stored: Mode | null = null;
    try {
      stored = window.localStorage.getItem(THEME_STORAGE_KEY) as Mode | null;
    } catch {
      // Storage blocked; fall back to the system preference.
    }
    setMode(stored ?? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.dataset.theme = mode;
    document.documentElement.style.colorScheme = mode;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // Preference just will not persist.
    }
  }, [mode, ready]);

  const toggle = useCallback(() => setMode((current) => (current === 'dark' ? 'light' : 'dark')), []);

  const value = useMemo<ThemeContextValue>(() => ({ mode, toggle, ready }), [mode, toggle, ready]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/**
 * Runs before first paint to stamp the saved theme on <html>, so a returning
 * dark-mode visitor never sees a white flash.
 */
export const themeInitScript = `
(function(){try{
  var s=localStorage.getItem('${THEME_STORAGE_KEY}');
  var m=s||(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
  document.documentElement.dataset.theme=m;
  document.documentElement.style.colorScheme=m;
}catch(e){}})();
`;
