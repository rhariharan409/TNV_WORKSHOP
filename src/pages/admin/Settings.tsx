import React, { useEffect, useState } from 'react';
import { dataProvider } from '../../lib/dataProvider';
import { useLanguage } from '../../context/LanguageContext';
import { AdminSettings } from '../../types/database';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { RoleHierarchyPanel } from '../../components/admin/RoleHierarchyPanel';
import { Settings, Save, CheckCircle2, MessageCircle, CreditCard, Award, HelpCircle } from 'lucide-react';
import { isValidEmail } from '../../lib/utils';

export const AdminSettingsPage: React.FC = () => {
  const { t } = useLanguage();
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [supportPhone, setSupportPhone] = useState('');
  const [upiId, setUpiId] = useState('');
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [accountName, setAccountName] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [signatory, setSignatory] = useState('');
  const [signatoryTitle, setSignatoryTitle] = useState('Program Director');

  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    dataProvider.getAdminSettings().then((s) => {
      setSettings(s);
      setWhatsappUrl(s.whatsapp_group_url || '');
      setSupportEmail(s.support_email || '');
      setSupportPhone(s.support_phone || '');
      setUpiId(s.payment_upi_id || '');
      setQrCodeUrl(s.payment_qr_code_url || '');
      setAccountName(s.payment_account_name || '');
      setBankName(s.payment_bank_name || '');
      setAccountNumber(s.payment_account_number || '');
      setIfscCode(s.payment_ifsc || '');
      if (s.certificate_signatory) setSignatory(s.certificate_signatory);
      if (s.certificate_title) setSignatoryTitle(s.certificate_title);
    }).catch(err => {
      console.error('Error loading admin settings:', err);
    });
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (supportEmail && !isValidEmail(supportEmail)) {
      setErrorMessage(t('admin.settings.invalidEmail'));
      return;
    }
    setIsSaving(true);
    setErrorMessage(null);
    try {
      await dataProvider.updateAdminSettings({
        whatsapp_group_url: whatsappUrl,
        support_email: supportEmail,
        support_phone: supportPhone,
        payment_upi_id: upiId,
        payment_qr_code_url: qrCodeUrl,
        payment_account_name: accountName,
        payment_bank_name: bankName,
        payment_account_number: accountNumber,
        payment_ifsc: ifscCode,
        certificate_signatory: signatory,
        certificate_title: signatoryTitle,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err: any) {
      console.error('Failed to save settings:', err);
      setErrorMessage(err.message || 'Failed to save settings to database');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <Badge variant="brand">{t('admin.settings.badge')}</Badge>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
          {t('admin.settings.title')}
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          {t('admin.settings.subtitle')}
        </p>
      </div>

      {saved && (
        <div className="p-4 rounded-2xl bg-emerald-50 text-emerald-700 text-xs font-semibold flex items-center gap-2 border border-emerald-200 shadow-sm">
          <CheckCircle2 className="w-5 h-5" /> {t('admin.settings.savedMsg')}
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-2xl bg-rose-50 text-rose-700 text-xs font-semibold flex items-center gap-2 border border-rose-200 shadow-sm">
          <Settings className="w-5 h-5 text-rose-500" /> {errorMessage}
        </div>
      )}

      <form onSubmit={handleSaveSettings} className="space-y-6">
        {/* WhatsApp & Community Settings (Section 14) */}
        <Card wavy className="p-6 sm:p-8 space-y-5 border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center justify-center">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t('admin.settings.whatsappTitle')}
              </h2>
              <p className="text-xs text-slate-500">
                {t('admin.settings.whatsappDesc')}
              </p>
            </div>
          </div>

          <Input
            label={t('admin.settings.whatsappLabel')}
            placeholder="https://chat.whatsapp.com/..."
            value={whatsappUrl}
            onChange={(e) => setWhatsappUrl(e.target.value)}
            helperText={t('admin.settings.whatsappHelper')}
            required
          />
        </Card>

        {/* Manual Payment UPI Settings (Section 4) */}
        <Card wavy className="p-6 sm:p-8 space-y-5 border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400 flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t('admin.settings.paymentTitle')}
              </h2>
              <p className="text-xs text-slate-500">
                {t('admin.settings.paymentDesc')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('admin.settings.upiLabel')}
              placeholder={t('admin.settings.placeholderUpi')}
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              required
            />

            <Input
              label={t('admin.settings.accountNameLabel')}
              placeholder={t('admin.settings.placeholderAccountName')}
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
              required
            />

            <Input
              label={t('admin.settings.bankNameLabel')}
              placeholder={t('admin.settings.placeholderBankName')}
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
            />

            <Input
              label={t('admin.settings.accountNoLabel')}
              placeholder={t('admin.settings.placeholderAccountNo')}
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
            />

            <Input
              label={t('admin.settings.ifscLabel')}
              placeholder={t('admin.settings.placeholderIfsc')}
              value={ifscCode}
              onChange={(e) => setIfscCode(e.target.value)}
            />

            <Input
              label={t('admin.settings.qrUrlLabel')}
              placeholder="https://..."
              value={qrCodeUrl}
              onChange={(e) => setQrCodeUrl(e.target.value)}
            />
          </div>
        </Card>

        {/* Certificate Customization & Signatory (Section 15) */}
        <Card wavy className="p-6 sm:p-8 space-y-5 border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400 flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t('admin.settings.certTitle')}
              </h2>
              <p className="text-xs text-slate-500">
                {t('admin.settings.certDesc')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('admin.settings.signatoryNameLabel')}
              value={signatory}
              onChange={(e) => setSignatory(e.target.value)}
              required
            />

            <Input
              label={t('admin.settings.signatoryTitleLabel')}
              value={signatoryTitle}
              onChange={(e) => setSignatoryTitle(e.target.value)}
              required
            />
          </div>
        </Card>

        {/* Support Helpline Settings */}
        <Card wavy className="p-6 sm:p-8 space-y-5 border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400 flex items-center justify-center">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t('admin.settings.helplineTitle')}
              </h2>
              <p className="text-xs text-slate-500">
                {t('admin.settings.helplineDesc')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('admin.settings.supportEmailLabel')}
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              required
            />

            <Input
              label={t('admin.settings.supportPhoneLabel')}
              value={supportPhone}
              onChange={(e) => setSupportPhone(e.target.value)}
              required
            />
          </div>
        </Card>

        <div className="flex justify-end pt-2">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={isSaving}
            className="font-bold shadow-md"
            leftIcon={<Save className="w-4 h-4" />}
          >
            {t('admin.settings.saveBtn')}
          </Button>
        </div>
      </form>

      {/* RBAC Role Hierarchy Panel */}
      <RoleHierarchyPanel />
    </div>
  );
};
