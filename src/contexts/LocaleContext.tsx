import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type KurdishDialect = 'sorani' | 'badini';

interface LocaleContextValue {
  locale: KurdishDialect;
  setLocale: (next: KurdishDialect) => void;
  toggleLocale: () => void;
  isBadini: boolean;
  t: (sorani: string, badini: string) => string;
}

const STORAGE_KEY = 'kurdsport_locale';

const LocaleContext = createContext<LocaleContextValue | null>(null);

function loadInitialLocale(): KurdishDialect {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'badini' || raw === 'sorani') return raw;
  } catch {
    // ignore storage errors
  }
  return 'sorani';
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<KurdishDialect>(loadInitialLocale);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, locale);
    } catch {
      // ignore storage errors
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale === 'badini' ? 'kmr' : 'ckb';
    }
  }, [locale]);

  const setLocale = useCallback((next: KurdishDialect) => {
    setLocaleState(next);
  }, []);

  const toggleLocale = useCallback(() => {
    setLocaleState((prev) => (prev === 'sorani' ? 'badini' : 'sorani'));
  }, []);

  const t = useCallback(
    (sorani: string, badini: string) => (locale === 'badini' ? badini : sorani),
    [locale],
  );

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      setLocale,
      toggleLocale,
      isBadini: locale === 'badini',
      t,
    }),
    [locale, setLocale, toggleLocale, t],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    return {
      locale: 'sorani',
      setLocale: () => undefined,
      toggleLocale: () => undefined,
      isBadini: false,
      t: (sorani) => sorani,
    };
  }
  return ctx;
}
