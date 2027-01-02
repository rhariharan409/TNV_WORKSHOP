import React, { useEffect, useMemo, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { LandingPage } from '../../pages/LandingPage';
import { PublicNavbar } from './PublicNavbar';
import { Footer } from './Footer';

export function getPostLoginRedirectPath(role?: string | null, email?: string | null): string {
  const cleanEmail = (email || '').trim().toLowerCase();
  const isAdmin =
    role === 'admin' ||
    role === 'super_admin' ||
    role === 'master_admin' ||
    cleanEmail === 'masteradmin@gmail.com' ||
    cleanEmail === 'materadmin@gmail.com' ||
    cleanEmail === 'masteradmin' ||
    cleanEmail === 'materadmin';

  if (isAdmin) return '/admin/dashboard';
  if (role === 'instructor') return '/instructor/dashboard';
  return '/student/dashboard';
}

export const HomeGate: React.FC = () => {
  const { isAuthenticated, role, user, isLoading, justLoggedOut, clearJustLoggedOut } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();

  const hasCallbackParams = useMemo(() => {
    const searchParams = new URLSearchParams(location.search);
    const hashParams = new URLSearchParams(location.hash.replace(/^#/, ''));
    const hasCode = searchParams.has('code');
    const hasToken = hashParams.has('access_token') || hashParams.has('refresh_token');
    return hasCode || hasToken;
  }, [location.search, location.hash]);

  const [waitingForCallback, setWaitingForCallback] = useState<boolean>(hasCallbackParams);

  useEffect(() => {
    if (!hasCallbackParams) {
      setWaitingForCallback(false);
      return;
    }
    if (isAuthenticated) {
      setWaitingForCallback(false);
      return;
    }
    setWaitingForCallback(true);
    const timer = window.setTimeout(() => {
      setWaitingForCallback(false);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [hasCallbackParams, isAuthenticated]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated && justLoggedOut) {
      clearJustLoggedOut();
    }
  }, [isLoading, isAuthenticated, justLoggedOut, clearJustLoggedOut]);

  if (isLoading || (hasCallbackParams && !isAuthenticated && waitingForCallback)) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-brand-600 border-t-transparent"></div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">
            {t('common.verifyingCredentials')}
          </p>
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    const targetPath = getPostLoginRedirectPath(role, user?.email);
    return <Navigate to={targetPath} replace />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors">
      <PublicNavbar />
      <main className="flex-1">
        <LandingPage />
      </main>
      <Footer />
    </div>
  );
};
