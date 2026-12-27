import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { LanguageSwitcher } from './LanguageSwitcher';

interface AuthCardLayoutProps {
  children: React.ReactNode;
  welcomeTitle?: string;
  welcomeSubtitle?: string;
}

export const AuthCardLayout: React.FC<AuthCardLayoutProps> = ({
  children,
  welcomeTitle,
  welcomeSubtitle,
}) => {
  const { theme, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const resolvedTitle = welcomeTitle ?? t('auth.welcomeBack');
  const resolvedSubtitle = welcomeSubtitle ?? t('auth.signInSubtitle');

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center bg-tnv-canvas dark:bg-slate-950 px-4 pt-16 pb-6 md:p-4 font-sans text-slate-800 dark:text-slate-100 selection:bg-tnv-green selection:text-white overflow-x-hidden transition-colors">
      {/* Top-right Language & Theme Controls */}
      <div className="absolute top-4 right-4 z-30 flex items-center gap-2">
        <LanguageSwitcher variant="floating" compact />
        <button
          type="button"
          onClick={toggleTheme}
          className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center p-2.5 rounded-full bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300 shadow-sm hover:bg-white dark:hover:bg-slate-800 transition-colors"
          title={theme === 'dark' ? t('common.switchToLight') : t('common.switchToDark')}
          aria-label={theme === 'dark' ? t('common.switchToLight') : t('common.switchToDark')}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      {/* Single centered card */}
      <div className="max-w-5xl w-full rounded-3xl overflow-hidden shadow-xl bg-white dark:bg-slate-900 grid grid-cols-1 md:grid-cols-2">
        {/* Left column: Form */}
        <div className="order-last md:order-first p-5 sm:p-6 md:p-10 flex flex-col justify-center min-w-0">
          <div className="w-full space-y-5">{children}</div>
        </div>

        {/* Right column: Welcome panel (stacked on top & shorter on mobile) */}
        <div className="order-first md:order-last relative overflow-hidden bg-white dark:bg-slate-900 border-b md:border-b-0 md:border-l border-slate-100 dark:border-slate-800 flex flex-col items-center justify-center px-6 py-8 md:px-10 md:py-12">
          {/* Top-right corner organic wave (TNV Yellow & Dark Green) */}
          <svg
            viewBox="0 0 200 200"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="pointer-events-none select-none absolute top-0 right-0 w-24 h-24 sm:w-32 sm:h-32 md:w-40 md:h-40"
          >
            <path
              d="M 200 0 L 36 0 C 88 6 122 32 148 58 S 188 110 200 164 Z"
              className="fill-tnv-yellow"
            />
            <path
              d="M 200 0 L 66 0 C 112 8 140 32 162 54 S 190 96 200 134 Z"
              className="fill-tnv-green-hover"
            />
          </svg>

          {/* Bottom-right corner organic wave (TNV Yellow & Dark Green) */}
          <svg
            viewBox="0 0 200 200"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="pointer-events-none select-none absolute bottom-0 right-0 w-24 h-24 sm:w-32 sm:h-32 md:w-40 md:h-40"
          >
            <path
              d="M 200 200 L 36 200 C 88 194 122 168 148 142 S 188 90 200 36 Z"
              className="fill-tnv-yellow"
            />
            <path
              d="M 200 200 L 66 200 C 112 192 140 168 162 146 S 190 104 200 66 Z"
              className="fill-tnv-green-hover"
            />
          </svg>

          {/* Centered welcome content */}
          <div className="relative z-10 text-center space-y-3 md:space-y-4 max-w-sm mx-auto">
            <div className="relative mx-auto w-16 h-16 md:w-24 md:h-24 rounded-full bg-white p-1 shadow-md ring-4 ring-tnv-green/20">
              <img
                src="/tnv-logo.png"
                alt="Tamil Nadu Volunteers Seal"
                className="w-full h-full object-contain rounded-full"
              />
            </div>

            <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              {resolvedTitle}
            </h2>

            <div className="inline-block px-3 py-1 rounded-full bg-tnv-green-tint text-tnv-green-hover dark:bg-emerald-950/70 dark:text-emerald-300 font-black text-[11px] tracking-wider uppercase">
              TNV Workshop
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed max-w-sm mx-auto">
              {resolvedSubtitle}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
