import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { getLocalizedRoleLabel } from '../../lib/localization';
import { dataProvider } from '../../lib/dataProvider';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { CheckCircle2, Trophy, AlertCircle } from 'lucide-react';

export const ProfilePage: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const { t } = useLanguage();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [collegeName, setCollegeName] = useState(user?.college_name || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [yearOfStudy, setYearOfStudy] = useState(user?.year_of_study || '');
  const [showOnLeaderboard, setShowOnLeaderboard] = useState<boolean>(
    user?.show_on_leaderboard ?? true
  );
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setFullName(user.full_name || '');
    setPhone(user.phone || '');
    setCollegeName(user.college_name || '');
    setDepartment(user.department || '');
    setYearOfStudy(user.year_of_study || '');
    setShowOnLeaderboard(user.show_on_leaderboard ?? true);
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      await dataProvider.updateOwnProfile(user.id, {
        full_name: fullName.trim(),
        phone: phone.trim(),
        college_name: collegeName.trim(),
        department: department.trim(),
        year_of_study: yearOfStudy.trim(),
        show_on_leaderboard: showOnLeaderboard,
      });
      await refreshProfile();
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      setSaveError(err.message || 'Failed to save profile details.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <Badge variant="brand">{t('student.profile.badge')}</Badge>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
          {t('student.profile.title')}
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          {t('student.profile.subtitle')}
        </p>
      </div>

      <Card wavy className="p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600 text-white font-black text-2xl shadow-md">
            {user?.full_name?.charAt(0) || 'S'}
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">{user?.full_name}</h2>
            <p className="text-xs text-slate-500">{user?.email}</p>
            <span className="inline-block mt-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              {user?.role ? getLocalizedRoleLabel(user.role, t) : t('role.student')}
            </span>
          </div>
        </div>

        {saved && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> {t('student.profile.savedMsg')}
          </div>
        )}

        {saveError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4" /> {saveError}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('student.profile.fullNameLabel')}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
            <Input
              label={t('student.profile.phoneLabel')}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('student.profile.collegeLabel')}
              value={collegeName}
              onChange={(e) => setCollegeName(e.target.value)}
              required
            />
            <Input
              label={t('student.profile.deptLabel')}
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              required
            />
          </div>

          <Input
            label={t('student.profile.yearLabel')}
            value={yearOfStudy}
            onChange={(e) => setYearOfStudy(e.target.value)}
            required
          />

          {/* Leaderboard Visibility Toggle */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <label
                htmlFor="show-on-leaderboard-toggle"
                className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 cursor-pointer"
              >
                <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
                <span>{t('student.profile.leaderboardLabel')}</span>
              </label>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {t('student.profile.leaderboardDesc')}
              </p>
            </div>

            <input
              id="show-on-leaderboard-toggle"
              type="checkbox"
              checked={showOnLeaderboard}
              onChange={(e) => setShowOnLeaderboard(e.target.checked)}
              className="mt-1 h-5 w-5 rounded border-slate-300 text-[#1b6b3a] focus:ring-[#1b6b3a] cursor-pointer shrink-0"
            />
          </div>

          <Button type="submit" variant="primary" size="md" isLoading={isSaving}>
            {t('student.profile.saveBtn')}
          </Button>
        </form>
      </Card>
    </div>
  );
};
