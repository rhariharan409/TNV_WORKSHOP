import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Sun, Moon, Menu, X, ArrowRight } from 'lucide-react';
import { Button } from '../ui/Button';
import { useLanguage } from '../../context/LanguageContext';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Logo } from './Logo';
import { SITE_NAME, SITE_NAME_TA } from '../../config/brand';

interface PublicNavLink {
  name: string;
  href: string;
  sectionId?: string;
}

export const PublicNavbar: React.FC = () => {
  const { isAuthenticated, role } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const navLinks: PublicNavLink[] = [
    { name: t('nav.about'), href: '/#about', sectionId: 'about' },
    { name: t('nav.courses'), href: '/#courses', sectionId: 'courses' },
    { name: t('nav.howItWorks'), href: '/#how-it-works', sectionId: 'how-it-works' },
    { name: t('nav.verifyCertificate'), href: '/verify-certificate' },
    { name: t('nav.faq'), href: '/#faq', sectionId: 'faq' },
  ];

  const isActive = (link: PublicNavLink) => {
    if (link.sectionId) {
      return location.pathname === '/' && location.hash === `#${link.sectionId}`;
    }
    return location.pathname === link.href || location.pathname.startsWith(`${link.href}/`);
  };

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    link: PublicNavLink
  ) => {
    setMobileMenuOpen(false);
    if (!link.sectionId) return;

    e.preventDefault();
    if (location.pathname === '/') {
      const target = document.getElementById(link.sectionId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        window.history.replaceState(null, '', `/#${link.sectionId}`);
        return;
      }
    }
    navigate(`/#${link.sectionId}`);
  };

  const portalPath =
    role === 'admin' || role === 'super_admin' || role === 'master_admin'
      ? '/admin/dashboard'
      : role === 'instructor'
      ? '/instructor/dashboard'
      : '/student/dashboard';

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-16 sm:min-h-[72px] py-2 flex items-center justify-between gap-3">
        {/* Brand Logo & Bilingual Header */}
        <Link
          to="/"
          className="flex items-center gap-2.5 sm:gap-3 group select-none min-w-0 pr-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-green rounded-lg"
        >
          <Logo variant="mark" size="md" className="hidden sm:inline-flex" />
          <Logo variant="mark" size="sm" className="sm:hidden" />
          <div className="leading-tight min-w-0">
            <span
              className="block font-sans text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-normal truncate"
              title={SITE_NAME}
            >
              {SITE_NAME}
            </span>
            <span
              lang="ta"
              translate="no"
              title={SITE_NAME_TA || t('nav.brandSub')}
              className="notranslate block font-tamil text-xs sm:text-sm font-normal text-brand-green dark:text-emerald-400 tracking-normal truncate"
            >
              {SITE_NAME_TA || t('nav.brandSub')}
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav aria-label={t('nav.primaryNav')} className="hidden lg:flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 min-w-0">
          {navLinks.map((link) => (
            <Link
              key={link.name}
              to={link.href}
              onClick={(e) => handleNavClick(e, link)}
              className={`hover-link text-sm font-semibold tracking-normal relative py-1 leading-snug whitespace-normal xl:whitespace-nowrap text-center rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-green ${
                isActive(link)
                  ? 'text-brand-green dark:text-emerald-400 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-brand-green after:rounded-full'
                  : 'text-slate-700 dark:text-slate-200'
              }`}
            >
              {link.name}
            </Link>
          ))}
        </nav>

        {/* Action Controls */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          <LanguageSwitcher variant="navbar" />

          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-xl text-slate-600 hover:bg-brand-green-tint/70 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-green"
            title={theme === 'dark' ? t('common.switchToLight') : t('common.switchToDark')}
            aria-label={theme === 'dark' ? t('common.switchToLight') : t('common.switchToDark')}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-brand-yellow" /> : <Moon className="w-4 h-4" />}
          </button>

          {isAuthenticated ? (
            <Link to={portalPath}>
              <Button variant="primary" size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
                {t('common.goToPortal')}
              </Button>
            </Link>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link to="/login">
                <Button variant="outline" size="sm">
                  {t('nav.login')}
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">
                  {t('nav.register')}
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile / Tablet Menu Toggle */}
        <div className="flex items-center gap-1.5 lg:hidden shrink-0">
          <LanguageSwitcher variant="navbar" compact />
          <button
            type="button"
            onClick={toggleTheme}
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center p-2 rounded-xl text-slate-600 dark:text-slate-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-green"
            title={theme === 'dark' ? t('common.switchToLight') : t('common.switchToDark')}
            aria-label={theme === 'dark' ? t('common.switchToLight') : t('common.switchToDark')}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-brand-yellow" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? t('common.closeMenu') : t('common.openMenu')}
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center p-2 rounded-xl text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-green"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 px-4 py-4 space-y-2">
          <nav aria-label={t('nav.mobileNav')} className="space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                onClick={(e) => handleNavClick(e, link)}
                className="hover-row flex items-center min-h-[44px] text-sm font-semibold tracking-normal py-2.5 px-3 rounded-xl text-slate-700 dark:text-slate-200"
              >
                {link.name}
              </Link>
            ))}
          </nav>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-2">
            {isAuthenticated ? (
              <Link to={portalPath} onClick={() => setMobileMenuOpen(false)}>
                <Button variant="primary" size="md" className="w-full">
                  {t('common.goToPortal')}
                </Button>
              </Link>
            ) : (
              <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5">
                <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="outline" size="md" className="w-full">
                    {t('nav.login')}
                  </Button>
                </Link>
                <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="primary" size="md" className="w-full">
                    {t('nav.register')}
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
