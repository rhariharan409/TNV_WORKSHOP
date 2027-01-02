import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Lock, Eye, EyeOff, Phone, School, BookOpen, Calendar, CheckCircle2, ShieldCheck, ArrowRight } from 'lucide-react';
import { Logo } from '../../components/common/Logo';
import { usePageTitle } from '../../hooks/usePageTitle';

export const CompleteRegistration: React.FC = () => {
  const navigate = useNavigate();
  const { user, isLoading: isAuthLoading, refreshProfile } = useAuth();
  const { t } = useLanguage();
  usePageTitle(t('completeReg.title'));
  const [sessionUser, setSessionUser] = useState<any>(null);
  const [isVerifying, setIsVerifying] = useState(true);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState(user?.phone || '');
  const [college, setCollege] = useState(user?.college_name || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [year, setYear] = useState(user?.year_of_study || '3rd Year');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Protected: verify active session before redirecting
  useEffect(() => {
    let isMounted = true;
    const verifySession = async () => {
      if (!isSupabaseConfigured()) {
        if (isMounted) setIsVerifying(false);
        return;
      }
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (isMounted) {
          if (session?.user) {
            setSessionUser(session.user);
            if (!user) {
              refreshProfile();
            }
          } else if (!user && !isAuthLoading) {
            navigate('/login', { replace: true });
          }
        }
      } catch (e) {
        console.warn('Session verification notice:', e);
      } finally {
        if (isMounted) setIsVerifying(false);
      }
    };

    verifySession();
    return () => {
      isMounted = false;
    };
  }, [user, isAuthLoading, navigate, refreshProfile]);

  // Sync profile defaults when user or session loads
  useEffect(() => {
    const active = user || sessionUser;
    if (active) {
      if (!phone && active.phone) setPhone(active.phone);
      if (!college && (active.college_name || active.user_metadata?.college_name)) {
        setCollege(active.college_name || active.user_metadata?.college_name);
      }
      if (!department && (active.department || active.user_metadata?.department)) {
        setDepartment(active.department || active.user_metadata?.department);
      }
      if (active.year_of_study || active.user_metadata?.year_of_study) {
        setYear(active.year_of_study || active.user_metadata?.year_of_study);
      }
    }
  }, [user, sessionUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Password validation: min 8 chars, at least one uppercase, one lowercase, one number
    if (password.length < 8) {
      setError(t('completeReg.errMinLen'));
      return;
    }
    if (!/[A-Z]/.test(password)) {
      setError(t('completeReg.errUpper'));
      return;
    }
    if (!/[a-z]/.test(password)) {
      setError(t('completeReg.errLower'));
      return;
    }
    if (!/\d/.test(password)) {
      setError(t('completeReg.errDigit'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('completeReg.errMismatch'));
      return;
    }

    // Academic & contact fields validation
    if (!phone.trim() || phone.trim().length < 10) {
      setError(t('completeReg.errPhone'));
      return;
    }
    if (!college.trim()) {
      setError(t('completeReg.errCollege'));
      return;
    }
    if (!department.trim()) {
      setError(t('completeReg.errDept'));
      return;
    }
    if (!year.trim()) {
      setError(t('completeReg.errYear'));
      return;
    }

    const activeUserId = user?.id || sessionUser?.id;
    if (!activeUserId) {
      setError(t('completeReg.errNoSession'));
      return;
    }

    setIsSubmitting(true);

    try {
      if (isSupabaseConfigured() && activeUserId) {
        // 1. Update user password in Supabase Auth
        const { error: authErr } = await supabase.auth.updateUser({ password });
        if (authErr) {
          throw new Error(authErr.message || 'Failed to update account password.');
        }

        // 2. Upsert user's row in public.profiles with the details
        const emailToSave = user?.email || sessionUser?.email || '';
        const nameToSave = user?.full_name || sessionUser?.user_metadata?.full_name || sessionUser?.user_metadata?.name || 'TNV Student';

        const { error: profileErr } = await supabase
          .from('profiles')
          .upsert({
            id: activeUserId,
            email: emailToSave,
            full_name: nameToSave,
            role: 'student',
            phone: phone.trim(),
            college_name: college.trim(),
            department: department.trim(),
            year_of_study: year.trim(),
          }, { onConflict: 'id' });

        if (profileErr) {
          console.warn('Profile upsert warning:', profileErr.message);
        }

        // 3. Call supabase.rpc('mark_password_set')
        try {
          const { error: rpcErr } = await supabase.rpc('mark_password_set');
          if (rpcErr) {
            console.warn('mark_password_set RPC notice:', rpcErr);
          }
        } catch (rpcEx) {
          console.warn('mark_password_set exception:', rpcEx);
        }

        // 4. Refresh local profile cache
        await refreshProfile();
      }

      // 5. Navigate to student dashboard
      navigate('/student/dashboard', { replace: true });
    } catch (err: any) {
      console.error('Error in complete-registration:', err);
      setError(err.message || 'Failed to complete registration. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isAuthLoading || isVerifying) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f0f4f1]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-700"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f0f4f1] text-slate-800 font-sans selection:bg-brand-600 selection:text-white">
      {/* Main Form Center */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-xl bg-white rounded-[32px] shadow-2xl p-6 sm:p-10 space-y-6">
          <div className="text-center space-y-2">
            <div className="flex justify-center mb-2">
              <Logo variant="mark" size="lg" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {t('completeReg.title')}
            </h1>
            <p className="text-xs text-slate-500 font-medium max-w-md mx-auto">
              {t('completeReg.subtitle', { email: user?.email || sessionUser?.email || '' })}
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold text-center">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Password Section */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                {t('completeReg.createPasswordLabel')}
              </label>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-emerald-700 absolute left-4 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t('completeReg.createPasswordPlaceholder')}
                  required
                  className="w-full h-12 pl-11 pr-11 bg-[#eef3f8] text-slate-800 text-xs font-semibold rounded-2xl border-none focus:outline-none focus:ring-2 focus:ring-[#1b6b3a]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 text-slate-400 hover:text-slate-600 focus:outline-none"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                {t('completeReg.confirmPasswordLabel')}
              </label>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-emerald-700 absolute left-4 pointer-events-none" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={t('completeReg.confirmPasswordPlaceholder')}
                  required
                  className="w-full h-12 pl-11 pr-11 bg-[#eef3f8] text-slate-800 text-xs font-semibold rounded-2xl border-none focus:outline-none focus:ring-2 focus:ring-[#1b6b3a]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-4 text-slate-400 hover:text-slate-600 focus:outline-none"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Phone */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                {t('completeReg.phoneLabel')}
              </label>
              <div className="relative flex items-center">
                <Phone className="w-4 h-4 text-emerald-700 absolute left-4 pointer-events-none" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  required
                  className="w-full h-12 pl-11 pr-4 bg-[#eef3f8] text-slate-800 text-xs font-semibold rounded-2xl border-none focus:outline-none focus:ring-2 focus:ring-[#1b6b3a]"
                />
              </div>
            </div>

            {/* College & Department */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  {t('completeReg.collegeLabel')}
                </label>
                <div className="relative flex items-center">
                  <School className="w-4 h-4 text-emerald-700 absolute left-3.5 pointer-events-none" />
                  <input
                    type="text"
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                    placeholder={t('completeReg.collegePlaceholder')}
                    required
                    className="w-full h-12 pl-10 pr-3 bg-[#eef3f8] text-slate-800 text-xs font-semibold rounded-2xl border-none focus:outline-none focus:ring-2 focus:ring-[#1b6b3a]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  {t('completeReg.deptLabel')}
                </label>
                <div className="relative flex items-center">
                  <BookOpen className="w-4 h-4 text-emerald-700 absolute left-3.5 pointer-events-none" />
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder={t('completeReg.deptPlaceholder')}
                    required
                    className="w-full h-12 pl-10 pr-3 bg-[#eef3f8] text-slate-800 text-xs font-semibold rounded-2xl border-none focus:outline-none focus:ring-2 focus:ring-[#1b6b3a]"
                  />
                </div>
              </div>
            </div>

            {/* Year of Study */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                {t('completeReg.yearLabel')}
              </label>
              <div className="relative flex items-center">
                <Calendar className="w-4 h-4 text-emerald-700 absolute left-4 pointer-events-none" />
                <select
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full h-12 pl-11 pr-4 bg-[#eef3f8] text-slate-800 text-xs font-semibold rounded-2xl border-none focus:outline-none focus:ring-2 focus:ring-[#1b6b3a]"
                >
                  <option value="1st Year">{t('completeReg.year1')}</option>
                  <option value="2nd Year">{t('completeReg.year2')}</option>
                  <option value="3rd Year">{t('completeReg.year3')}</option>
                  <option value="Final Year">{t('completeReg.year4')}</option>
                  <option value="Postgraduate">{t('completeReg.yearPG')}</option>
                  <option value="Alumni / Professional">{t('completeReg.yearAlumni')}</option>
                </select>
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-3 text-center">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 px-8 rounded-full bg-[#1b6b3a] hover:bg-[#14532d] text-white font-bold text-sm shadow-lg shadow-emerald-900/10 transition-all flex items-center justify-center gap-2 active:scale-98 disabled:opacity-60"
              >
                <span>{isSubmitting ? t('completeReg.savingBtn') : t('completeReg.submitBtn')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};
