import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Moon, Search, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { LanguageSwitcher } from './LanguageSwitcher';

interface MobileDrawerControlsProps {
  portal: 'student' | 'admin' | 'instructor';
  onCloseMobile?: () => void;
}

export const MobileDrawerControls: React.FC<MobileDrawerControlsProps> = ({
  portal,
  onCloseMobile,
}) => {
  const { theme, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const placeholder =
    portal === 'admin'
      ? t('header.searchAdmin')
      : portal === 'instructor'
      ? t('header.searchInstructor')
      : t('header.searchStudent');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const targetPath =
      portal === 'admin'
        ? '/admin/courses'
        : portal === 'instructor'
        ? '/instructor/courses'
        : '/student/available-courses';
    onCloseMobile?.();
    navigate(query.trim() ? `${targetPath}?q=${encodeURIComponent(query.trim())}` : targetPath);
    setQuery('');
  };

  return (
    <div className="lg:hidden px-3 py-3 bg-[#0a3a1d] border-b border-[#082e17] space-y-2.5">
      <form onSubmit={handleSearch} className="relative">
        <Search className="w-4 h-4 text-emerald-300/80 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="w-full min-h-[44px] pl-9 pr-3 rounded-xl bg-[#0e4624] border border-emerald-700/60 text-base text-white placeholder:text-emerald-200/70 focus:outline-none focus:border-[#f5c518]"
        />
      </form>

      <div className="flex items-center justify-between gap-2">
        <LanguageSwitcher variant="header" compact menuAlign="left" className="flex-1" />

        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-xl bg-[#0e4624] hover:bg-[#12532a] border border-emerald-700/60 text-xs font-bold text-white transition-colors shrink-0"
          aria-label={theme === 'dark' ? t('common.switchToLight') : t('common.switchToDark')}
          title={theme === 'dark' ? t('common.switchToLight') : t('common.switchToDark')}
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-4 h-4 text-[#f5c518]" />
              <span>{t('common.light')}</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-[#f5c518]" />
              <span>{t('common.dark')}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
