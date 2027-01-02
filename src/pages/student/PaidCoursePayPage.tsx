import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  Check,
  Smartphone,
  Upload,
  AlertCircle,
  ShieldCheck,
  Building2,
  Image as ImageIcon,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { localizeCourse } from '../../lib/localization';
import { dataProvider } from '../../lib/dataProvider';
import { sanitizePaymentText } from '../../lib/upiLink';
import {
  AdminSettings,
  Course,
  CourseEnrollment,
  Payment,
  PaymentIntentResult,
} from '../../types/database';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';

const APPROVED_ENROLLMENT_STATUSES = new Set(['active', 'approved', 'completed', 'enrolled']);

export const PaidCoursePayPage: React.FC = () => {
  const { id: courseId } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const navigate = useNavigate();

  const [course, setCourse] = useState<Course | null>(null);
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [enrollment, setEnrollment] = useState<CourseEnrollment | null>(null);
  const [latestPayment, setLatestPayment] = useState<Payment | null>(null);
  const [intent, setIntent] = useState<PaymentIntentResult | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [utr, setUtr] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedPayment, setSubmittedPayment] = useState<Payment | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const loadCheckout = useCallback(async () => {
    if (!courseId) {
      setIsLoading(false);
      setLoadError(t('student.paidEnroll.missingCourseId'));
      return;
    }

    setIsLoading(true);
    setLoadError(null);
    setErrorMsg(null);
    try {
      const [fetchedCourse, adminSettings] = await Promise.all([
        dataProvider.getCourseById(courseId),
        dataProvider.getAdminSettings(),
      ]);

      if (!fetchedCourse) {
        setLoadError(t('student.paidEnroll.courseNotFound'));
        return;
      }

      if (!fetchedCourse.is_paid) {
        navigate(`/student/courses/${fetchedCourse.id}/enroll`, { replace: true });
        return;
      }

      setCourse(fetchedCourse);
      setSettings(adminSettings);

      if (!user?.id) return;

      const statusRes = await dataProvider.getStudentCoursePaymentStatus(
        fetchedCourse.id,
        user.id
      );
      setEnrollment(statusRes.enrollment);
      setLatestPayment(statusRes.latestPayment);

      const isAlreadyApproved =
        Boolean(
          statusRes.enrollment?.status &&
            APPROVED_ENROLLMENT_STATUSES.has(statusRes.enrollment.status)
        ) ||
        statusRes.latestPayment?.status === 'approved' ||
        statusRes.latestPayment?.status === 'verified';

      const isUnderReview =
        !isAlreadyApproved &&
        (statusRes.enrollment?.status === 'payment_verification_pending' ||
          statusRes.latestPayment?.status === 'pending_review' ||
          statusRes.latestPayment?.status === 'pending');

      if (!isAlreadyApproved && !isUnderReview) {
        const createdIntent = await dataProvider.createPaymentIntent(fetchedCourse.id);
        setIntent(createdIntent);
      } else {
        setIntent(null);
      }
    } catch (err: any) {
      setLoadError(err?.message || 'Unable to initialize payment checkout. Please retry.');
    } finally {
      setIsLoading(false);
    }
  }, [courseId, user?.id, navigate]);

  useEffect(() => {
    loadCheckout();
  }, [loadCheckout]);

  useEffect(() => {
    return () => {
      if (proofPreviewUrl) {
        URL.revokeObjectURL(proofPreviewUrl);
      }
    };
  }, [proofPreviewUrl]);

  // Countdown tick for intent expiry
  useEffect(() => {
    if (!intent?.expires_at) return;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [intent?.expires_at]);

  const upiId = (settings?.payment_upi_id || '').trim();
  const rawOrgName = (settings?.payment_account_name || '').trim();
  const bankName = (settings?.payment_bank_name || '').trim();
  const accountNumber = (settings?.payment_account_number || '').trim();
  const ifscCode = (settings?.payment_ifsc || '').trim().toUpperCase();
  const cleanAccountDigits = accountNumber.match(/\d{9,18}/)?.[0] || '';

  const expiresMs = intent?.expires_at ? new Date(intent.expires_at).getTime() : 0;
  const remainingSec = expiresMs > 0 ? Math.max(0, Math.ceil((expiresMs - nowMs) / 1000)) : null;
  const isIntentExpired = Boolean(intent?.expires_at && remainingSec === 0);

  const formatRemaining = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const handleRefreshForUpdatedPrice = async () => {
    if (!intent?.payment_id || !course?.id) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      await dataProvider.cancelOpenPaymentIntent(intent.payment_id);
      const freshIntent = await dataProvider.createPaymentIntent(course.id);
      setIntent(freshIntent);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not refresh payment intent for updated price.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyValue = (key: string, val: string) => {
    if (!val) return;
    navigator.clipboard?.writeText(val);
    if (key === 'upi') {
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 1800);
    } else {
      setCopiedField(key);
      setTimeout(() => setCopiedField(null), 1800);
    }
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

    if (proofPreviewUrl) {
      URL.revokeObjectURL(proofPreviewUrl);
    }
    setProofFile(file);
    setProofPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!course || !user?.id || !intent?.payment_id) return;

    if (isIntentExpired) {
      setErrorMsg(t('student.paidPay.errExpired'));
      return;
    }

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
        // Upload to private bucket payment-proofs under {user_id}/{payment_id}/...
        const uploaded = await dataProvider.uploadPaymentProofScreenshot(
          user.id,
          intent.payment_id,
          proofFile
        );
        proofPath = uploaded.path;
      }

      const updated = await dataProvider.submitPaymentProof(
        intent.payment_id,
        proofPath,
        cleanedUtr || undefined
      );

      setSubmittedPayment(updated);
      setLatestPayment(updated);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to submit payment proof. Please try again.');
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

  if (loadError || !course) {
    return (
      <div className="max-w-md mx-auto py-16">
        <Card className="p-8 text-center space-y-4 border-slate-200 dark:border-slate-800">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {t('student.paidPay.errorTitle')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {loadError || t('student.paidEnroll.courseNotFound')}
          </p>
          <div className="flex flex-col sm:flex-row gap-2 justify-center pt-2">
            <Button
              variant="primary"
              size="sm"
              onClick={loadCheckout}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              className="bg-[#1b6b3a] text-white"
            >
              {t('staff.live.retryBtn')}
            </Button>
            <Link to="/student/available-courses">
              <Button variant="outline" size="sm">
                {t('sidebar.student.availableCourses')}
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const displayCourse = localizeCourse(course, language);

  const isApproved =
    Boolean(enrollment?.status && APPROVED_ENROLLMENT_STATUSES.has(enrollment.status)) ||
    latestPayment?.status === 'approved' ||
    latestPayment?.status === 'verified';

  const isUnderReview =
    !isApproved &&
    (Boolean(submittedPayment) ||
      enrollment?.status === 'payment_verification_pending' ||
      latestPayment?.status === 'pending_review' ||
      latestPayment?.status === 'pending');

  const isRejected =
    !isApproved &&
    !isUnderReview &&
    (enrollment?.status === 'rejected' || latestPayment?.status === 'rejected');

  if (isApproved) {
    return (
      <div className="max-w-md mx-auto py-12">
        <Card className="p-8 text-center space-y-4 border-slate-200 dark:border-slate-800">
          <Badge variant="success">{t('status.approved')}</Badge>
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            {t('student.paidPay.courseUnlocked')}
          </h2>
          <p className="text-xs text-slate-500">
            {t('student.paidPay.approvedDesc', { title: displayCourse.title })}
          </p>
          <Link to={`/student/courses/${course.id}`} className="block">
            <Button variant="primary" size="md" className="w-full bg-[#1b6b3a] text-white">
              {t('student.courses.continueLearning')}
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  if (isUnderReview) {
    const activeRef = submittedPayment?.reference_code || latestPayment?.reference_code;
    const activeAmt = Number(submittedPayment?.amount || latestPayment?.amount || course.price || 0);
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
              {t('student.paidPay.submittedDesc', { title: displayCourse.title })} (₹
              {activeAmt.toLocaleString('en-IN')}
              {activeRef ? ` • ${activeRef}` : ''})
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
            <Link to={`/student/courses/${course.id}/enroll`}>
              <Button variant="outline" size="sm" className="w-full sm:w-auto">
                {t('student.paidPay.viewDetailsBtn')}
              </Button>
            </Link>
            <Link to="/student/available-courses">
              <Button variant="primary" size="sm" className="w-full sm:w-auto bg-[#1b6b3a] text-white">
                {t('student.paidPay.exploreOthersBtn')}
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const authoritativeAmount = Number(intent?.amount ?? course.price ?? 0);
  const currentCoursePrice = Number(course.price ?? 0);
  const hasCoursePriceChanged =
    Boolean(intent) &&
    currentCoursePrice > 0 &&
    Math.round(authoritativeAmount * 100) !== Math.round(currentCoursePrice * 100);
  const upiLink = intent?.upi_link || '';

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/student/courses/${course.id}/enroll`}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#1b6b3a]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t('student.paidPay.backOverview')}</span>
        </Link>

        <Badge variant={isRejected ? 'destructive' : 'warning'}>
          {isRejected ? t('student.paidPay.retryAvailable') : t('status.awaiting_proof')}
        </Badge>
      </div>

      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
          {t('student.paidPay.pageTitle')}
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          {displayCourse.title} • {t('student.paidPay.amountPayable')}{' '}
          <strong className="text-slate-900 dark:text-white">
            ₹{authoritativeAmount.toLocaleString('en-IN')} INR
          </strong>
        </p>
      </div>

      {isRejected && latestPayment?.rejection_reason && (
        <Card className="p-4 border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold block">{t('student.paidEnroll.prevRejected')}</span>
            <span>{latestPayment.rejection_reason}</span>
          </div>
        </Card>
      )}

      {hasCoursePriceChanged && !isIntentExpired && (
        <Card className="p-4 border-amber-300 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>
              {t('student.paidPay.priceChangedMsg', {
                newPrice: currentCoursePrice.toLocaleString('en-IN'),
                oldPrice: authoritativeAmount.toLocaleString('en-IN'),
              })}
            </span>
          </div>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleRefreshForUpdatedPrice}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            className="bg-[#1b6b3a] text-white shrink-0"
          >
            {t('student.paidPay.generateNewQr', { price: currentCoursePrice.toLocaleString('en-IN') })}
          </Button>
        </Card>
      )}

      {isIntentExpired && (
        <Card className="p-4 border-amber-300 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 shrink-0" />
            <span>
              {t('student.paidPay.expiredMsg')}
            </span>
          </div>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={loadCheckout}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            className="bg-[#1b6b3a] text-white shrink-0"
          >
            {t('student.paidPay.refreshQrRef')}
          </Button>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* STEP 1: SERVER-GENERATED QR CODE & DEEP LINK */}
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
                <p className="text-[11px] text-slate-500">
                  {t('student.paidPay.step1Subtitle')}
                </p>
              </div>
            </div>

            {remainingSec !== null && !isIntentExpired && (
              <span className="text-[11px] font-mono font-bold text-slate-500 shrink-0">
                {formatRemaining(remainingSec)}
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
                onClick={() => handleCopyValue('ref', intent.reference_code)}
                className="text-[11px] font-bold text-[#1b6b3a] hover:underline shrink-0"
              >
                {copiedField === 'ref' ? t('shared.checkIn.copied') : t('shared.checkIn.copy')}
              </button>
            </div>
          )}

          {/* Mobile-only UPI Deep Link Button */}
          {upiLink && !isIntentExpired && (
            <div className="md:hidden">
              <a
                href={upiLink}
                className="w-full py-3 px-4 rounded-xl bg-[#1b6b3a] hover:bg-[#14532d] text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-md transition-colors"
              >
                <Smartphone className="w-4 h-4" />
                <span>{t('student.paidPay.payAnyUpiBtn', { price: authoritativeAmount.toLocaleString('en-IN') })}</span>
              </a>
            </div>
          )}

          {/* Dynamic QR Code (Level M, 4-module white quiet zone, >= 240px) */}
          <div className="flex flex-col items-center justify-center p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3">
            {upiLink && !isIntentExpired ? (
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
                {isIntentExpired
                  ? t('student.paidPay.qrExpiredPlaceholder')
                  : t('student.paidPay.qrUnavailable')}
              </div>
            )}

            {import.meta.env.DEV && upiLink && (
              <p className="w-full text-[10px] font-mono text-slate-500 dark:text-slate-400 break-all bg-white dark:bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 select-all text-center">
                {upiLink}
              </p>
            )}

            <div className="text-center space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                {t('student.paidPay.serverLockedLabel')}
              </span>
              <span className="text-xl font-black text-[#1b6b3a] dark:text-emerald-400">
                ₹{authoritativeAmount.toLocaleString('en-IN')} INR
              </span>
            </div>

            {upiId && (
              <div className="flex items-center gap-2 bg-white dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
                <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200">
                  {upiId}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyValue('upi', upiId)}
                  className="text-xs font-bold text-[#1b6b3a] hover:underline inline-flex items-center gap-1"
                >
                  {copiedUpi ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedUpi ? t('shared.checkIn.copied') : t('shared.checkIn.copy')}</span>
                </button>
              </div>
            )}
          </div>

          {/* Official Bank Details from Admin Settings */}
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
                  <span className="font-semibold text-slate-800 dark:text-slate-200 text-right">{bankName}</span>
                </div>
              )}
              {accountNumber && (
                <div className="flex justify-between items-center gap-2">
                  <span className="text-slate-500">{t('student.paidPay.accountNoLabel')}</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-bold text-slate-900 dark:text-white text-right">{accountNumber}</span>
                    {cleanAccountDigits && (
                      <button
                        type="button"
                        onClick={() => handleCopyValue('acc', cleanAccountDigits)}
                        className="text-[11px] font-bold text-[#1b6b3a] hover:underline"
                      >
                        {copiedField === 'acc' ? t('shared.checkIn.copied') : t('shared.checkIn.copy')}
                      </button>
                    )}
                  </div>
                </div>
              )}
              {ifscCode && (
                <div className="flex justify-between items-center gap-2">
                  <span className="text-slate-500">{t('student.paidPay.ifscLabel')}</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-bold text-slate-900 dark:text-white text-right">{ifscCode}</span>
                    <button
                      type="button"
                      onClick={() => handleCopyValue('ifsc', ifscCode)}
                      className="text-[11px] font-bold text-[#1b6b3a] hover:underline"
                    >
                      {copiedField === 'ifsc' ? t('shared.checkIn.copied') : t('shared.checkIn.copy')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>

        {/* STEP 2: UPLOAD SCREENSHOT & OPTIONAL UTR */}
        <Card className="lg:col-span-6 p-6 space-y-5 border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
            <span className="w-6 h-6 rounded-full bg-[#1b6b3a] text-white text-xs font-black flex items-center justify-center">
              2
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {t('student.paidPay.step2Title')}
              </h2>
              <p className="text-[11px] text-slate-500">
                {t('student.paidPay.step2Subtitle')}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmitProof} className="space-y-4">
            {/* Screenshot Upload */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                {t('student.paidPay.screenshotLabel')}
              </label>
              <label className="flex flex-col items-center justify-center p-5 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 hover:border-[#1b6b3a] transition-colors cursor-pointer">
                {proofPreviewUrl ? (
                  <div className="space-y-2 text-center">
                    <img
                      src={proofPreviewUrl}
                      alt="Payment proof preview"
                      className="max-h-40 rounded-xl mx-auto object-contain border border-slate-200"
                    />
                    <span className="text-[11px] font-bold text-[#1b6b3a] block">
                      {t('student.paidPay.clickReplace', { name: proofFile?.name || '' })}
                    </span>
                  </div>
                ) : (
                  <>
                    <ImageIcon className="w-8 h-8 text-slate-400 mb-2" />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {t('student.paidPay.uploadScreenshotPrompt')}
                    </span>
                    <span className="text-[11px] text-slate-400 mt-0.5">
                      {t('student.paidPay.privateStorageHint')}
                    </span>
                  </>
                )}
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </label>
            </div>

            {/* Optional 12-digit UTR */}
            <Input
              label={t('student.paidPay.utrInputLabel')}
              placeholder="e.g. 412345678901"
              inputMode="numeric"
              maxLength={12}
              value={utr}
              onChange={(e) => setUtr(e.target.value.replace(/[^0-9]/g, '').slice(0, 12))}
              helperText={t('student.paidPay.utrHelper')}
            />

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/60 text-[11px] text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {t('student.paidPay.serverLockedBanner', {
                  price: authoritativeAmount.toLocaleString('en-IN'),
                  code: intent?.reference_code || '',
                })}
              </span>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isSubmitting}
              disabled={isIntentExpired || !intent?.payment_id || (!proofFile && utr.trim().length === 0)}
              leftIcon={<Upload className="w-4 h-4" />}
              className="w-full bg-[#1b6b3a] hover:bg-[#14532d] text-white font-extrabold"
            >
              {t('student.paidPay.submitProofBtn')}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
};
