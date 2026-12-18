import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { dataProvider } from '../../lib/dataProvider';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { CheckCircle2, Trophy, AlertCircle } from 'lucide-react';

export const ProfilePage: React.FC = () => {
  const { user, refreshProfile } = useAuth();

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
        <Badge variant="brand">Academic Record</Badge>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
          Student Profile & Credentials
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Your official academic details are used for certificate generation and college attendance validation.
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
              {user?.role ? user.role.replace(/_/g, ' ') : 'Student'}
            </span>
          </div>
        </div>

        {saved && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> Profile details saved successfully.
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
              label="Full Name (Printed on Certificate)"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
            <Input
              label="Phone Number (WhatsApp Channel)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="College / Institute Name"
              value={collegeName}
              onChange={(e) => setCollegeName(e.target.value)}
              required
            />
            <Input
              label="Department / Degree"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              required
            />
          </div>

          <Input
            label="Year of Study"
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
                <span>Show me on leaderboard</span>
              </label>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Other students will see your first name and last initial only.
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
            Save Profile Information
          </Button>
        </form>
      </Card>
    </div>
  );
};
