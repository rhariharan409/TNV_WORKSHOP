import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { SupportedLanguage } from '../../lib/localization';
import { cn } from '../../lib/utils';

export interface LanguageSwitcherProps {
  variant?: 'navbar' | 'header' | 'floating' | 'authoring';
  value?: SupportedLanguage;
  onChange?: (lang: SupportedLanguage) => void;
  availableLanguages?: SupportedLanguage[];
  compact?: boolean;
  className?: string;
  menuAlign?: 'left' | 'right';
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  variant = 'navbar',
  value,
  onChange,
  availableLanguages,
  compact = false,
  className,
  menuAlign = 'right',
}) => {
  const { language, languages, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeCode = value ?? language;
  const activeOption = languages.find((l) => l.code === activeCode) || languages[0];

  const handleSelect = (code: SupportedLanguage) => {
    if (onChange) {
      onChange(code);
    } else {
      setLanguage(code);
    }
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  if (variant === 'authoring') {
    return (
      <div
        className={cn('flex flex-wrap items-center gap-1.5', className)}
        role="group"
        aria-label={t('common.contentLanguage')}
      >
        {languages.map((lang) => {
          const isSelected = lang.code === activeCode;
          const hasSaved = availableLanguages?.includes(lang.code);
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => handleSelect(lang.code)}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-green',
                isSelected
                  ? 'bg-[#1b6b3a] text-white border-[#1b6b3a] shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-[#1b6b3a]/60 hover:bg-emerald-50/60 dark:hover:bg-slate-800'
              )}
              title={`${lang.englishName} (${lang.nativeName})`}
            >
              <span>{lang.nativeName}</span>
              {lang.code !== 'en' && (
                <span
                  className={cn(
                    'text-[10px] font-semibold uppercase',
                    isSelected ? 'text-emerald-100' : 'text-slate-400'
                  )}
                >
                  {lang.englishName}
                </span>
              )}
              {hasSaved && !isSelected && (
                <span
                  className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"
                  title={t('common.hasSavedTranslation')}
                />
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div ref={containerRef} className={cn('relative inline-block text-left', className)}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t('common.selectLanguage')}
        title={t('common.selectLanguage')}
        className={cn(
          'inline-flex items-center justify-between gap-1.5 rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-green min-h-[44px] lg:min-h-0',
          variant === 'floating'
            ? 'px-3 py-1.5 bg-white/95 dark:bg-slate-900/95 border-slate-200/90 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold shadow-sm hover:bg-white dark:hover:bg-slate-800'
            : variant === 'header'
            ? 'px-2.5 sm:px-3 py-1.5 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold hover:border-[#1b6b3a]/60 hover:bg-emerald-50/50 dark:hover:bg-slate-800'
            : 'px-3 py-1.5 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold hover:border-brand-green/60 hover:bg-brand-green-tint/40 dark:hover:bg-slate-800'
        )}
      >
        <Globe className="w-4 h-4 text-[#1b6b3a] dark:text-emerald-400 shrink-0" />
        <span className={cn('whitespace-nowrap', compact && 'hidden sm:inline')}>
          {activeOption.nativeName}
        </span>
        {compact && (
          <span className="sm:hidden text-[11px] font-bold uppercase whitespace-nowrap">
            {activeOption.code.toUpperCase()}
          </span>
        )}
        <ChevronDown
          className={cn(
            'w-3.5 h-3.5 text-slate-400 transition-transform shrink-0',
            open && 'rotate-180'
          )}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t('common.selectLanguage')}
          className={cn(
            'absolute mt-2 w-48 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl py-1.5 z-50',
            menuAlign === 'left' ? 'left-0' : 'right-0'
          )}
        >
          <div className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 border-b border-slate-100 dark:border-slate-800">
            {t('common.language')}
          </div>
          {languages.map((lang) => {
            const isSelected = lang.code === activeCode;
            return (
              <button
                key={lang.code}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => handleSelect(lang.code)}
                className={cn(
                  'w-full min-h-[44px] lg:min-h-0 px-3 py-2 text-left text-xs flex items-center justify-between gap-2 transition-colors',
                  isSelected
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-[#14532d] dark:text-emerald-300 font-bold'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium'
                )}
              >
                <div className="flex flex-col min-w-0">
                  <span className="truncate">{lang.nativeName}</span>
                  {lang.code !== 'en' && (
                    <span className="text-[10px] text-slate-400">{lang.englishName}</span>
                  )}
                </div>
                {isSelected && (
                  <Check className="w-3.5 h-3.5 text-[#1b6b3a] dark:text-emerald-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
