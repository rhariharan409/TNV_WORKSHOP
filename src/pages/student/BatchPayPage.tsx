import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Image as ImageIcon,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useServerClock } from '../../hooks/useServerClock';
import { dataProvider } from '../../lib/dataProvider';
import { formatBatchDateTime, formatCountdownDuration } from '../../lib/batchUtils';
import { sanitizePaymentText } from '../../lib/upiLink';
import type {
  AdminSettings,
  BatchDetailResponse,
  Payment,
  PaymentIntentResult,
} from '../../types/database';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';

export const BatchPayPage: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { user } = useAuth();
  const { t } = useLanguage();
  const { serverNowMs } = useServerClock();

  const [detail, setDetail] = useState<BatchDetailResponse | null>(null);
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [intent, setIntent] = useState<PaymentIntentResult | null>(null);
  const [latestPayment, setLatestPayment] = useState<Payment | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [utr, setUtr] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedPayment, setSubmittedPayment] = useState<Payment | null>(null);

  const loadCheckout = useCallback(async () => {
    if (!batchId) {
      setIsLoading(false);
      setLoadError('Missing batch ID.');
      return;
    }
    setIsLoading(true);
    setLoadError(null);
    setErrorMsg(null);
    try {
      const [batchDetail, adminSettings] = await Promise.all([
        dataProvider.getBatchDetailForStudent(batchId),
        dataProvider.getAdminSettings(),
      ]);
      setDetail(batchDetail);
      setSettings(adminSettings);
      setLatestPayment(batchDetail.latest_payment || null);

      const enrStatus = batchDetail.enrollment?.status;
      const payStatus = batchDetail.latest_payment?.status;
      const isAlreadyConfirmed = enrStatus === 'confirmed' || enrStatus === 'completed';
      const isUnderReview = payStatus === 'pending_review' || payStatus === 'pending';

      if (!isAlreadyConfirmed && !isUnderReview) {
        const createdIntent = await dataProvider.batchCreatePaymentIntent(batchId);
        setIntent(createdIntent);
      } else {
        setIntent(null);
      }
    } catch (err: any) {
      setLoadError(err?.message || 'Unable to start batch payment session.');
    } finally {
      setIsLoading(false);
    }
  }, [batchId]);

  useEffect(() => {
    loadCheckout();
  }, [loadCheckout]);

  useEffect(() => {
    return () => {
      if (proofPreviewUrl) URL.revokeObjectURL(proofPreviewUrl);
    };
  }, [proofPreviewUrl]);

  const handleCopy = (key: string, val?: string | null) => {
    if (!val) return;
    navigator.clipboard?.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setErrorMsg(null);
    if (!file) return;

    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const validType =
      ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type) ||
      ['jpg', 'jpeg', 'png', 'webp'].includes(ext);

    if (!validType) {
      setErrorMsg(t('student.paidPay.errFileType'));
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg(t('student.paidPay.errFileSize'));
      e.target.value = '';
      return;
    }
    if (proofPreviewUrl) URL.revokeObjectURL(proofPreviewUrl);
    setProofFile(file);
    setProofPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id || !intent?.payment_id) return;

    const cleanedUtr = sanitizePaymentText(utr, 20).replace(/\s+/g, '');
    if (!proofFile && !cleanedUtr) {
      setErrorMsg(t('student.paidPay.errNeedProofOrUtr'));
      return;
    }
    if (cleanedUtr && !/^\d{12}$/.test(cleanedUtr)) {
      setErrorMsg(t('student.paidPay.errUtrDigits'));
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      let proofPath: string | undefined;
      if (proofFile) {
        const uploaded = await dataProvider.uploadPaymentProofScreenshot(
          user.id,
          intent.payment_id,
          proofFile
        );
        proofPath = uploaded.path;
      }

      const updated = await dataProvider.batchSubmitPaymentProof(
        intent.payment_id,
        proofPath,
        cleanedUtr || undefined
      );
      setSubmittedPayment(updated);
      setLatestPayment(updated);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to submit batch payment proof.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center space-y-4">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#1b6b3a] border-t-transparent mx-auto" />
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
          {t('student.paidPay.preparing')}
        </p>
      </div>
    );
  }

  if (loadError || !detail) {
    return (
      <div className="max-w-md mx-auto py-16">
        <Card className="p-8 text-center space-y-4 border-slate-200 dark:border-slate-800">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {t('student.paidPay.errorTitle')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {loadError || 'Unable to load batch payment details.'}
          </p>
          <div className="flex flex-wrap gap-2 justify-center pt-2">
            <Button
              variant="primary"
              size="sm"
              onClick={loadCheckout}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              className="bg-[#1b6b3a] text-white"
            >
              {t('staff.live.retryBtn')}
            </Button>
            <Link to={`/student/batch-courses/${batchId || ''}`}>
              <Button variant="outline" size="sm">Back to Batch</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const { batch, course, enrollment } = detail;
  const holdCountdown = formatCountdownDuration(enrollment?.reserved_until, serverNowMs);
  const intentCountdown = formatCountdownDuration(intent?.expires_at, serverNowMs);

  const isConfirmed = enrollment?.status === 'confirmed' || enrollment?.status === 'completed';
  const isUnderReview =
    !isConfirmed &&
    (Boolean(submittedPayment) ||
      latestPayment?.status === 'pending_review' ||
      latestPayment?.status === 'pending');

  if (isConfirmed) {
    return (
      <div className="max-w-md mx-auto py-12">
        <Card className="p-8 text-center space-y-4 border-slate-200 dark:border-slate-800">
          <Badge variant="success">{t('batch.confirmed')}</Badge>
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            {t('batch.seatConfirmed')}
          </h2>
          <p className="text-xs text-slate-500">
            Your payment for {batch.name} ({course.title}) has been verified.
          </p>
          <Link to={`/student/batches/${batch.id}`} className="block">
            <Button variant="primary" size="md" className="w-full bg-[#1b6b3a] text-white">
              {t('batch.openBatchHome')}
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  if (isUnderReview) {
    const activeRef = submittedPayment?.reference_code || latestPayment?.reference_code;
    const activeAmt = Number(submittedPayment?.amount || latestPayment?.amount || batch.price || 0);
    return (
      <div className="max-w-lg mx-auto py-10">
        <Card className="p-8 text-center space-y-5 border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
            <Clock className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <Badge variant="warning">{t('status.under_review')}</Badge>
            <h1 className="text-xl font-black text-slate-900 dark:text-white">
              {t('student.paidPay.submittedTitle')}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Payment submitted for <strong>{batch.name}</strong> (₹{activeAmt.toLocaleString('en-IN')}
              {activeRef ? ` • ${activeRef}` : ''}). Verification is in progress.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
            <Link to={`/student/batch-courses/${batch.id}`}>
              <Button variant="outline" size="sm">View Batch Details</Button>
            </Link>
            <Link to="/student/my-batches">
              <Button variant="primary" size="sm" className="bg-[#1b6b3a] text-white">
                {t('sidebar.student.myBatches')}
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const authoritativeAmount = Number(intent?.amount ?? batch.price ?? course.price ?? 0);
  const upiLink = intent?.upi_link || '';
  const upiId = (settings?.payment_upi_id || '').trim();
  const rawOrgName = (settings?.payment_account_name || '').trim();
  const bankName = (settings?.payment_bank_name || '').trim();
  const accountNumber = (settings?.payment_account_number || '').trim();
  const ifscCode = (settings?.payment_ifsc || '').trim().toUpperCase();

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/student/batch-courses/${batch.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#1b6b3a]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to {batch.name}</span>
        </Link>

        {enrollment?.reserved_until && !holdCountdown.expired && (
          <Badge variant="warning">
            <span>{t('batch.seatHeldFor', { countdown: holdCountdown.label })}</span>
            <span className="sr-only">
              (expires at {formatBatchDateTime(enrollment.reserved_until, batch.timezone)})
            </span>
          </Badge>
        )}
      </div>

      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
          Batch Seat Payment
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          {batch.name} • {course.title} •{' '}
          <strong className="text-slate-900 dark:text-white">
            ₹{authoritativeAmount.toLocaleString('en-IN')} INR
          </strong>
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-6 p-6 space-y-5 border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-[#1b6b3a] text-white text-xs font-black flex items-center justify-center">
                1
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {t('student.paidPay.step1Title', { price: authoritativeAmount.toLocaleString('en-IN') })}
                </h2>
                <p className="text-[11px] text-slate-500">{t('student.paidPay.step1Subtitle')}</p>
              </div>
            </div>

            {intent?.expires_at && !intentCountdown.expired && (
              <span
                className="text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300"
                aria-label={`Payment intent expires in ${intentCountdown.label} (at ${formatBatchDateTime(intent.expires_at, batch.timezone)})`}
              >
                {intentCountdown.label}
              </span>
            )}
          </div>

          {intent?.reference_code && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs flex items-center justify-between gap-2">
              <span className="font-semibold text-amber-900 dark:text-amber-200">
                {t('student.paidPay.refBanner', { code: intent.reference_code })}
              </span>
              <button
                type="button"
                onClick={() => handleCopy('ref', intent.reference_code)}
                className="text-[11px] font-bold text-[#1b6b3a] hover:underline shrink-0"
              >
                {copiedKey === 'ref' ? t('shared.checkIn.copied') : t('shared.checkIn.copy')}
              </button>
            </div>
          )}

          {upiLink && !intentCountdown.expired && (
            <div className="md:hidden">
              <a
                href={upiLink}
                className="w-full py-3 px-4 rounded-xl bg-[#1b6b3a] hover:bg-[#14532d] text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-md transition-colors"
              >
                <Smartphone className="w-4 h-4" />
                <span>
                  {t('student.paidPay.payAnyUpiBtn', {
                    price: authoritativeAmount.toLocaleString('en-IN'),
                  })}
                </span>
              </a>
            </div>
          )}

          <div className="flex flex-col items-center justify-center p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3">
            {upiLink && !intentCountdown.expired ? (
              <div
                data-preserve-surface="true"
                className="p-2 bg-white rounded-2xl shadow-sm border border-slate-200"
              >
                <QRCodeSVG
                  value={upiLink}
                  size={240}
                  level="M"
                  marginSize={4}
                  bgColor="#FFFFFF"
                  fgColor="#000000"
                />
              </div>
            ) : (
              <div className="w-60 h-60 rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-xs text-slate-500 text-center p-4">
                {t('student.paidPay.qrExpiredPlaceholder')}
              </div>
            )}

            <span className="text-xl font-black text-[#1b6b3a] dark:text-emerald-400">
              ₹{authoritativeAmount.toLocaleString('en-IN')} INR
            </span>

            {upiId && (
              <div className="flex items-center gap-2 bg-white dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
                <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200">
                  {upiId}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy('upi', upiId)}
                  className="text-xs font-bold text-[#1b6b3a] hover:underline inline-flex items-center gap-1"
                >
                  {copiedKey === 'upi' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'upi' ? t('shared.checkIn.copied') : t('shared.checkIn.copy')}</span>
                </button>
              </div>
            )}
          </div>

          {(rawOrgName || bankName || accountNumber || ifscCode) && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200 mb-1">
                <Building2 className="w-3.5 h-3.5 text-[#1b6b3a]" />
                <span>{t('student.paidPay.bankDetailsHeading')}</span>
              </div>
              {rawOrgName && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">{t('student.paidPay.accountNameLabel')}</span>
                  <span className="font-bold text-slate-900 dark:text-white text-right">{rawOrgName}</span>
                </div>
              )}
              {bankName && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">{t('student.paidPay.bankLabel')}</span>
                  <span className="font-semibold text-right">{bankName}</span>
                </div>
              )}
              {accountNumber && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">{t('student.paidPay.accountNoLabel')}</span>
                  <span className="font-mono font-bold text-right">{accountNumber}</span>
                </div>
              )}
              {ifscCode && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">{t('student.paidPay.ifscLabel')}</span>
                  <span className="font-mono font-bold text-right">{ifscCode}</span>
                </div>
              )}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-6 p-6 border-slate-200 dark:border-slate-800">
          <form onSubmit={handleSubmitProof} className="space-y-5">
            <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
              <span className="w-6 h-6 rounded-full bg-[#1b6b3a] text-white text-xs font-black flex items-center justify-center">
                2
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {t('student.paidPay.step2Title')}
                </h2>
                <p className="text-[11px] text-slate-500">{t('student.paidPay.step2Subtitle')}</p>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                {t('student.paidPay.screenshotLabel')}
              </label>
              <label className="flex flex-col items-center justify-center gap-2 p-5 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-[#1b6b3a] cursor-pointer transition-colors bg-slate-50 dark:bg-slate-800/30">
                {proofPreviewUrl ? (
                  <img
                    src={proofPreviewUrl}
                    alt="Payment screenshot preview"
                    className="max-h-48 rounded-xl object-contain border border-slate-200"
                  />
                ) : (
                  <ImageIcon className="w-8 h-8 text-slate-400" />
                )}
                <span className="text-xs font-bold text-[#1b6b3a] inline-flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{proofFile ? proofFile.name : 'Choose JPG, PNG, or WebP (max 5 MB)'}</span>
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </label>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                {t('student.paidPay.utrInputLabel')}
              </label>
              <Input
                value={utr}
                onChange={(e) => setUtr(e.target.value)}
                placeholder="Enter 12-digit UPI UTR / reference number"
                maxLength={12}
                inputMode="numeric"
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full bg-[#1b6b3a] text-white"
              isLoading={isSubmitting}
              leftIcon={<ShieldCheck className="w-4 h-4" />}
            >
              {t('student.paidPay.submitProofBtn')}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
};
