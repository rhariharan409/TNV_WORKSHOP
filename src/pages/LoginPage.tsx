import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { AuthCardLayout } from '../components/common/AuthCardLayout';
import { Mail, Lock, Eye, EyeOff, CheckCircle2, ArrowRight, LogOut, UserCheck, ShieldCheck, GraduationCap } from 'lucide-react';
import { EMAIL_REGEX } from '../lib/utils';
import { RETURN_TO_STORAGE_KEY, sanitizeReturnToPath } from '../lib/courseBookUtils';
import { usePageTitle } from '../hooks/usePageTitle';

interface LoginPageProps {
  defaultMode?: 'signin' | 'signup';
}

export const LoginPage: React.FC<LoginPageProps> = ({ defaultMode = 'signin' }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, login, signInWithGoogle, logout, clearJustLoggedOut } = useAuth();
  const { t } = useLanguage();
  usePageTitle(t('nav.login'));

  const [mode, setMode] = useState<'signin' | 'signup'>(defaultMode);
  const [showPassword, setShowPassword] = useState(false);

  // Sign In State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const [searchParams] = useSearchParams();
  const returnToParam = sanitizeReturnToPath(searchParams.get('returnTo'));
  const stateFrom = sanitizeReturnToPath((location.state as any)?.from?.pathname);
  const from = returnToParam || stateFrom;

  // Sync mode if defaultMode changes
  useEffect(() => {
    setMode(defaultMode);
  }, [defaultMode]);

  const handleGoogleAuth = async () => {
    setError(null);
    setIsLoading(true);
    try {
      if (typeof window !== 'undefined') {
        if (from) {
          sessionStorage.setItem(RETURN_TO_STORAGE_KEY, from);
        } else {
          sessionStorage.removeItem(RETURN_TO_STORAGE_KEY);
        }
      }
    } catch {
      // ignore storage errors
    }
    const res = await signInWithGoogle();
    if (!res.success) {
      setIsLoading(false);
      setError(res.error || t('auth.googleInitError'));
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPass = password.trim();

    // Validate email with regex
    if (!trimmedEmail || !trimmedPass || !EMAIL_REGEX.test(trimmedEmail)) {
      setError(t('auth.invalidCredentials'));
      return;
    }

    setIsLoading(true);
    const res = await login(trimmedEmail, trimmedPass);
    setIsLoading(false);

    if (res.success) {
      const cleanEmail = trimmedEmail.toLowerCase();
      const isAdmin =
        res.role === 'admin' ||
        res.role === 'super_admin' ||
        res.role === 'master_admin' ||
        cleanEmail === 'masteradmin@gmail.com' ||
        cleanEmail === 'materadmin@gmail.com' ||
        cleanEmail === 'masteradmin' ||
        cleanEmail === 'materadmin';

      const isInstructor = res.role === 'instructor';

      if (isInstructor) {
        if (from && from.startsWith('/instructor')) {
          navigate(from, { replace: true });
        } else {
          navigate('/instructor/dashboard', { replace: true });
        }
      } else if (isAdmin) {
        navigate(from || '/admin/dashboard', { replace: true });
      } else if (from && !from.startsWith('/admin') && !from.startsWith('/instructor')) {
        navigate(from, { replace: true });
      } else {
        navigate('/student/dashboard', { replace: true });
      }
    } else {
      // Requirement 5: Always show the generic message "Invalid email or password"
      setError(t('auth.login.invalidCredentials'));
    }
  };

  const handleSwitchAccount = async () => {
    await logout();
    clearJustLoggedOut();
    setEmail('');
    setPassword('');
    setError(null);
  };

  const isUserAdmin =
    user?.role === 'master_admin' ||
    user?.role === 'super_admin' ||
    user?.role === 'admin' ||
    user?.email?.toLowerCase() === 'masteradmin@gmail.com' ||
    user?.email?.toLowerCase() === 'materadmin@gmail.com';

  const isUserInstructor = user?.role === 'instructor';

  return (
    <AuthCardLayout>
      {/* If user is ALREADY signed in: Provide 1-Click Fast Enter */}
      {user ? (
        <div className="text-center space-y-5 py-2">
          <div className="w-16 h-16 rounded-full bg-tnv-green-tint dark:bg-emerald-950/60 text-tnv-green flex items-center justify-center mx-auto shadow-sm ring-2 ring-tnv-green/15">
            {isUserAdmin ? (
              <ShieldCheck className="w-9 h-9 text-tnv-green dark:text-emerald-400" />
            ) : isUserInstructor ? (
              <GraduationCap className="w-9 h-9 text-tnv-green dark:text-emerald-400" />
            ) : (
              <UserCheck className="w-9 h-9 text-tnv-green dark:text-emerald-400" />
            )}
          </div>

          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-tnv-green-tint text-tnv-green-hover dark:bg-emerald-950/60 dark:text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5" /> {t('auth.activeSession')}
            </div>
            <h2 className="font-display text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-1">
              {user.full_name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono break-all">{user.email}</p>
            <p className="text-xs font-bold text-tnv-green dark:text-emerald-400 uppercase tracking-wider">
              {isUserAdmin
                ? t('auth.roleLeadAdmin')
                : isUserInstructor
                ? t('auth.roleFaculty')
                : t('auth.roleStudent')}
            </p>
          </div>

          <div className="space-y-3">
            <button
              onClick={() =>
                navigate(
                  isUserInstructor
                    ? from && from.startsWith('/instructor')
                      ? from
                      : '/instructor/dashboard'
                    : isUserAdmin
                    ? from || '/admin/dashboard'
                    : from && !from.startsWith('/admin') && !from.startsWith('/instructor')
                    ? from
                    : '/student/dashboard',
                  {
                    replace: true,
                  }
                )
              }
              className="w-full py-3.5 px-6 rounded-full bg-tnv-green hover:bg-tnv-green-hover text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 group active:scale-[0.98]"
            >
              <span>
                {isUserAdmin
                  ? t('auth.enterAdminConsole')
                  : isUserInstructor
                  ? t('auth.enterInstructorPortal')
                  : t('auth.enterStudentPortal')}
              </span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>

            <button
              type="button"
              onClick={handleSwitchAccount}
              className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors flex items-center justify-center gap-1.5 mx-auto"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t('auth.signInAnother')}</span>
            </button>
          </div>
        </div>
      ) : mode === 'signin' ? (
        /* Sign In Mode */
        <div className="space-y-5">
          <div className="text-center space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              {t('auth.signInHeading')}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {t('auth.signInSubtitle')}
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-semibold text-center">
              {error}
            </div>
          )}

          {/* 1. Continue with Google Button */}
          <button
            type="button"
            onClick={handleGoogleAuth}
            disabled={isLoading}
            className="w-full py-3.5 px-4 sm:px-6 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-tnv-green/40 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/60 text-slate-800 dark:text-white font-bold text-xs sm:text-sm shadow-sm transition-all flex items-center justify-center gap-3 active:scale-[0.98] disabled:opacity-60"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>{t('auth.continueWithGoogle')}</span>
          </button>

          {/* Divider */}
          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200 dark:border-slate-700"></div>
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white dark:bg-slate-900 px-3 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                {t('auth.orEmailDivider')}
              </span>
            </div>
          </div>

          <form onSubmit={handleSignIn} className="space-y-5">
            {/* Email / Username Input */}
            <div className="relative flex items-center">
              <Mail className="w-4 h-4 text-tnv-green dark:text-emerald-400 absolute left-4 pointer-events-none" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('auth.emailLabel')}
                required
                className="w-full h-11 pl-11 pr-4 bg-tnv-input dark:bg-slate-800/90 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 text-xs font-semibold rounded-2xl border border-transparent focus:border-tnv-green/30 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-tnv-green transition-all"
              />
            </div>

            {/* Password Input */}
            <div className="relative flex items-center">
              <Lock className="w-4 h-4 text-tnv-green dark:text-emerald-400 absolute left-4 pointer-events-none" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('auth.passwordLabel')}
                required
                className="w-full h-11 pl-11 pr-11 bg-tnv-input dark:bg-slate-800/90 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 text-xs font-semibold rounded-2xl border border-transparent focus:border-tnv-green/30 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-tnv-green transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 focus:outline-none"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* Forgot Password link */}
            <div className="text-right">
              <button
                type="button"
                onClick={() => alert(t('auth.forgotAlert'))}
                className="text-[11px] text-slate-500 dark:text-slate-400 hover:text-tnv-green dark:hover:text-emerald-400 font-medium"
              >
                {t('auth.forgotPassword')}
              </button>
            </div>

            {/* Sign In Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-6 rounded-full bg-tnv-green hover:bg-tnv-green-hover text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] disabled:opacity-60"
            >
              {isLoading ? t('common.loading') : t('auth.signInButton')}
            </button>
          </form>

          {/* Footer Switch to Sign Up */}
          <div className="text-center text-xs text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
            <span>{t('auth.newToPortal')} </span>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className="text-tnv-green dark:text-emerald-400 font-bold hover:underline"
            >
              {t('auth.createStudentAccount')}
            </button>
          </div>
        </div>
      ) : (
        /* Student Sign Up Mode - Exclusively Real Google Account */
        <div className="space-y-5">
          <div className="text-center space-y-1">
            <h1 className="font-display text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              {t('auth.enrollTitle')}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {t('auth.enrollSubtitle')}
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-semibold text-center">
              {error}
            </div>
          )}

          <div className="p-4 rounded-2xl bg-tnv-green-tint/80 dark:bg-emerald-950/40 border border-tnv-border dark:border-emerald-800 text-tnv-green-hover dark:text-emerald-300 text-xs space-y-2">
            <p className="font-bold flex items-center gap-1.5 text-xs">
              <ShieldCheck className="w-4 h-4 shrink-0 text-tnv-green dark:text-emerald-400" />
              {t('auth.verifiedGoogleRequired')}
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
              {t('auth.verifiedGoogleDesc')}
            </p>
          </div>

          <button
            type="button"
            onClick={handleGoogleAuth}
            disabled={isLoading}
            className="w-full py-3.5 px-4 sm:px-6 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-tnv-green/40 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/60 text-slate-800 dark:text-white font-bold text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-3 active:scale-[0.98] disabled:opacity-60"
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>{isLoading ? t('auth.connectingGoogle') : t('auth.continueWithGoogle')}</span>
          </button>

          <div className="text-center text-xs text-slate-500 dark:text-slate-400 font-medium">
            <span>{t('auth.alreadyRegistered')} </span>
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
              }}
              className="text-tnv-green dark:text-emerald-400 font-bold hover:underline"
            >
              {t('auth.backToSignIn')}
            </button>
          </div>
        </div>
      )}
    </AuthCardLayout>
  );
};
