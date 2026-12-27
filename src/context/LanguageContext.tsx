import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_STORAGE_KEY,
  LanguageOption,
  SUPPORTED_LANGUAGES,
  SupportedLanguage,
  getLanguageMeta,
  normalizeLanguageCode,
} from '../lib/localization';
import { TRANSLATIONS, TranslationKey } from '../i18n/translations';

export type TranslationParams = Record<string, string | number | null | undefined>;

interface LanguageContextType {
  language: SupportedLanguage;
  languageMeta: LanguageOption;
  languages: LanguageOption[];
  setLanguage: (lang: SupportedLanguage) => void;
  t: (
    key: TranslationKey,
    varsOrFallback?: TranslationParams | string,
    fallback?: string
  ) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

function readSavedLanguage(): SupportedLanguage {
  if (typeof window === 'undefined') return DEFAULT_LANGUAGE;
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return normalizeLanguageCode(saved);
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

function interpolateTemplate(template: string, params?: TranslationParams): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_match, token) => {
    const val = params[token];
    return val === undefined || val === null ? '' : String(val);
  });
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<SupportedLanguage>(readSavedLanguage);

  useEffect(() => {
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // Ignore storage errors (private browsing / restricted storage)
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
  }, [language]);

  const setLanguage = useCallback((lang: SupportedLanguage) => {
    setLanguageState(normalizeLanguageCode(lang));
  }, []);

  const t = useCallback(
    (
      key: TranslationKey,
      varsOrFallback?: TranslationParams | string,
      fallback?: string
    ): string => {
      const dict = TRANSLATIONS[language] || TRANSLATIONS.en;
      const params =
        typeof varsOrFallback === 'object' && varsOrFallback !== null
          ? varsOrFallback
          : undefined;
      const resolvedFallback =
        typeof varsOrFallback === 'string' ? varsOrFallback : fallback;

      const raw = dict[key] || TRANSLATIONS.en[key] || resolvedFallback || '';
      if (!raw) {
        // Last resort: return English key lookup or readable tail if missing at runtime
        const enFallback = TRANSLATIONS.en[key];
        return enFallback ? interpolateTemplate(enFallback, params) : String(key).split('.').pop() || '';
      }
      return interpolateTemplate(raw, params);
    },
    [language]
  );

  const value: LanguageContextType = {
    language,
    languageMeta: getLanguageMeta(language),
    languages: SUPPORTED_LANGUAGES,
    setLanguage,
    t,
  };

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextType {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
