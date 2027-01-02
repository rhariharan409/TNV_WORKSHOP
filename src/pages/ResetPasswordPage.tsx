import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { KeyRound, CheckCircle2 } from 'lucide-react';

export const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) return setError(t('resetPwd.minChars'));
    if (password !== confirmPassword) return setError(t('resetPwd.mismatch'));

    setIsLoading(true);
    setError(null);

    if (isSupabaseConfigured()) {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setError(error.message);
        setIsLoading(false);
        return;
      }
    }

    setIsLoading(false);
    setSuccess(true);
    setTimeout(() => navigate('/login'), 2000);
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <Card wavy className="shadow-2xl">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400 mb-2">
            <KeyRound className="h-6 w-6" />
          </div>
          <CardTitle className="text-xl font-bold">{t('resetPwd.title')}</CardTitle>
          <CardDescription className="text-xs">
            {t('resetPwd.subtitle')}
          </CardDescription>
        </CardHeader>

        <CardContent>
          {success ? (
            <div className="text-center space-y-3 py-4">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <p className="text-xs font-semibold text-emerald-600">{t('resetPwd.successMsg')}</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && <div className="p-3 rounded-lg bg-rose-50 text-rose-700 text-xs">{error}</div>}
              <Input
                label={t('resetPwd.newLabel')}
                type="password"
                placeholder={t('resetPwd.newPlaceholder')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <Input
                label={t('resetPwd.confirmLabel')}
                type="password"
                placeholder={t('resetPwd.confirmPlaceholder')}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
              <Button type="submit" variant="primary" size="lg" className="w-full" isLoading={isLoading}>
                {t('resetPwd.submitBtn')}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
