import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CreditCard,
  Search,
  Download,
  CheckCircle2,
  XCircle,
  Clock,
  ZoomIn,
  AlertTriangle,
  ShieldCheck,
  Image as ImageIcon,
  Calendar,
  Layers,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { usePermissions } from '../../context/PermissionsContext';
import { dataProvider } from '../../lib/dataProvider';
import { exportToCSV } from '../../lib/csvExport';
import { sanitizePaymentText } from '../../lib/upiLink';
import { formatDate } from '../../lib/utils';
import { BatchRefundQueueItem, Course, Payment } from '../../types/database';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Modal } from '../../components/ui/Modal';

type TabKey = 'pending' | 'approved' | 'rejected' | 'batch' | 'refunds';

function getExpectedRupees(p: Payment): number {
  if (p.expected_amount !== null && p.expected_amount !== undefined) {
    return Number(p.expected_amount) / 100;
  }
  return Number(p.amount || 0);
}

export const PaidCourseEnrollmentsPage: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const {
    can,
    isMasterAdmin,
    isSuperAdmin,
    isRestrictedAdmin,
    isInstructor,
  } = usePermissions();
  const [searchParams] = useSearchParams();
  const highlightedPaymentId = searchParams.get('payment') || '';
  const initialTabParam = searchParams.get('tab');

  const canApprove =
    isMasterAdmin ||
    isSuperAdmin ||
    (can('enrollments.approve') && !isInstructor);

  const [activeTab, setActiveTab] = useState<TabKey>(
    initialTabParam === 'batch'
      ? 'batch'
      : initialTabParam === 'refunds'
      ? 'refunds'
      : 'pending'
  );
  const [payments, setPayments] = useState<Payment[]>([]);
  const [batchPayments, setBatchPayments] = useState<Payment[]>([]);
  const [refundQueue, setRefundQueue] = useState<BatchRefundQueueItem[]>([]);
  const [refundFilter, setRefundFilter] = useState<'all' | 'refund_due' | 'refunded'>('all');
  const [refundTarget, setRefundTarget] = useState<BatchRefundQueueItem | null>(null);
  const [refundReferenceInput, setRefundReferenceInput] = useState('');
  const [refundNotesInput, setRefundNotesInput] = useState('');
  const [courses, setCourses] = useState<Course[]>([]);
  const [signedUrlMap, setSignedUrlMap] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');

  // Modals
  const [zoomedProof, setZoomedProof] = useState<{
    payment: Payment;
    url: string;
  } | null>(null);
  const [approveTarget, setApproveTarget] = useState<Payment | null>(null);
  const [receivedAmountInput, setReceivedAmountInput] = useState('');
  const [approveNotes, setApproveNotes] = useState('');
  const [approveModalError, setApproveModalError] = useState<string | null>(null);
  const [approveConfirmed, setApproveConfirmed] = useState(false);

  const [rejectTarget, setRejectTarget] = useState<Payment | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const loadData = async () => {
    if (!user?.id) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const adminId = isRestrictedAdmin ? user.id : undefined;
      const instructorId = isInstructor ? user.id : undefined;

      const [paymentRows, batchPaymentRows, refundRows, courseRows] = await Promise.all([
        dataProvider.getPaidCourseEnrollments(adminId, instructorId),
        dataProvider.getPaidBatchEnrollments(adminId, instructorId),
        dataProvider.adminGetBatchRefundQueue().catch(() => []),
        dataProvider.getCourses({
          adminId,
          isSuperAdmin: isMasterAdmin || isSuperAdmin,
          deliveryMode: 'all',
        }),
      ]);

      setPayments(paymentRows);
      setBatchPayments(batchPaymentRows);
      setRefundQueue(refundRows);
      if (isInstructor) {
        const instCourses = await dataProvider.getInstructorCourses(user.id, 'all');
        setCourses(instCourses);
      } else {
        setCourses(courseRows);
      }

      const allProofRows = [...paymentRows, ...batchPaymentRows];
      const urlPairs = await Promise.all(
        allProofRows
          .filter((p) => p.proof_path || p.payment_proof_url)
          .map(async (p) => {
            const path = p.proof_path || p.payment_proof_url;
            const url = await dataProvider.getSignedPaymentProofUrl(path, 3600);
            return [p.id, url] as const;
          })
      );

      const urlMap: Record<string, string> = {};
      urlPairs.forEach(([id, url]) => {
        if (url) urlMap[id] = url;
      });
      setSignedUrlMap(urlMap);

      if (highlightedPaymentId) {
        const batchTarget = batchPaymentRows.find((p) => p.id === highlightedPaymentId);
        const courseTarget = paymentRows.find((p) => p.id === highlightedPaymentId);
        if (batchTarget) {
          setActiveTab('batch');
        } else if (courseTarget) {
          if (courseTarget.status === 'approved' || courseTarget.status === 'verified') {
            setActiveTab('approved');
          } else if (courseTarget.status === 'rejected') {
            setActiveTab('rejected');
          } else {
            setActiveTab('pending');
          }
        }
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to load paid course enrollments.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.id, isRestrictedAdmin, isInstructor, isMasterAdmin, isSuperAdmin]);

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    payments.forEach((p) => {
      if (p.status === 'approved' || p.status === 'verified') approved++;
      else if (p.status === 'rejected') rejected++;
      else if (p.status === 'pending_review' || p.status === 'pending') pending++;
    });
    const refundDue = refundQueue.filter((r) => r.refund_status === 'refund_due').length;
    return { pending, approved, rejected, batch: batchPayments.length, refunds: refundDue };
  }, [payments, batchPayments, refundQueue]);

  const filteredRefunds = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return refundQueue.filter((r) => {
      if (refundFilter !== 'all' && r.refund_status !== refundFilter) return false;
      if (courseFilter !== 'all' && r.course_id !== courseFilter) return false;
      if (query) {
        const hay = `${r.student_name || ''} ${r.student_email || ''} ${r.batch_name || ''} ${r.reference_code || ''} ${r.utr || ''}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [refundQueue, refundFilter, courseFilter, searchTerm]);

  const filteredPayments = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    const sourceRows = activeTab === 'batch' ? batchPayments : payments;
    return sourceRows.filter((p) => {
      const matchesTab =
        activeTab === 'batch'
          ? Boolean(p.batch_id)
          : activeTab === 'pending'
          ? p.status === 'pending_review' || p.status === 'pending'
          : activeTab === 'approved'
          ? p.status === 'approved' || p.status === 'verified'
          : p.status === 'rejected';

      if (!matchesTab) return false;
      if (courseFilter !== 'all' && p.course_id !== courseFilter) return false;

      if (dateFilter) {
        const createdDate = (p.created_at || '').slice(0, 10);
        if (createdDate !== dateFilter) return false;
      }

      if (query) {
        const name = (p.student?.full_name || '').toLowerCase();
        const email = (p.student?.email || '').toLowerCase();
        const utrVal = (p.utr || p.transaction_reference || '').toLowerCase();
        const refVal = (p.reference_code || '').toLowerCase();
        const batchName = (p.batch?.name || '').toLowerCase();
        if (
          !name.includes(query) &&
          !email.includes(query) &&
          !utrVal.includes(query) &&
          !refVal.includes(query) &&
          !batchName.includes(query)
        ) {
          return false;
        }
      }

      return true;
    });
  }, [payments, batchPayments, activeTab, courseFilter, dateFilter, searchTerm]);

  const handleOpenZoom = async (payment: Payment) => {
    let url = signedUrlMap[payment.id];
    if (!url && (payment.proof_path || payment.payment_proof_url)) {
      url =
        (await dataProvider.getSignedPaymentProofUrl(
          payment.proof_path || payment.payment_proof_url,
          3600
        )) || '';
    }
    if (!url) {
      setErrorMsg(t('admin.paidEnroll.errScreenshotUnavailable'));
      return;
    }
    setZoomedProof({ payment, url });
  };

  const openApproveModal = (p: Payment) => {
    setApproveTarget(p);
    setReceivedAmountInput('');
    setApproveNotes('');
    setApproveModalError(null);
    setApproveConfirmed(false);
  };

  const handleConfirmApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approveTarget || !approveConfirmed) return;

    const parsedAmount = Number(receivedAmountInput);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setApproveModalError('Enter a valid positive amount seen in your bank statement.');
      return;
    }

    setIsProcessing(true);
    setApproveModalError(null);
    setErrorMsg(null);
    try {
      const cleanNotes = sanitizePaymentText(approveNotes, 500);
      if (approveTarget.batch_id) {
        await dataProvider.batchApprovePayment(
          approveTarget.id,
          parsedAmount,
          cleanNotes
        );
        setBannerMsg(
          t('admin.paid.batchApproved', {
            amount: parsedAmount.toLocaleString('en-IN'),
            ref: approveTarget.reference_code || 'payment',
            student: approveTarget.student?.full_name || t('common.student'),
          })
        );
      } else {
        await dataProvider.approvePayment(
          approveTarget.id,
          parsedAmount,
          cleanNotes
        );
        setBannerMsg(
          `Approved ₹${parsedAmount.toLocaleString('en-IN')} (${
            approveTarget.reference_code || 'payment'
          }) for ${approveTarget.student?.full_name || 'student'}. Course access unlocked.`
        );
      }
      setApproveTarget(null);
      await loadData();
    } catch (err: any) {
      setApproveModalError(err?.message || 'Approval failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSwitchApproveToReject = () => {
    if (!approveTarget) return;
    const target = approveTarget;
    setApproveTarget(null);
    setApproveModalError(null);
    setRejectTarget(target);
    setRejectReason(
      'Amount received in bank statement did not match the course fee. Please contact support or resubmit.'
    );
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizePaymentText(rejectReason, 500);
    if (!rejectTarget || !cleaned) return;
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      if (rejectTarget.batch_id) {
        await dataProvider.batchRejectPayment(rejectTarget.id, cleaned);
        setBannerMsg(
          t('admin.paid.batchRejected', {
            student: rejectTarget.student?.full_name || t('common.student'),
          })
        );
      } else {
        await dataProvider.rejectPaidCoursePayment(rejectTarget.id, cleaned);
        setBannerMsg(
          `Rejected payment for ${rejectTarget.student?.full_name || 'student'}. Student notified to resubmit.`
        );
      }
      setRejectTarget(null);
      setRejectReason('');
      await loadData();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Rejection failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmMarkRefunded = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTarget) return;
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      await dataProvider.adminMarkPaymentRefunded(
        refundTarget.payment_id,
        sanitizePaymentText(refundReferenceInput, 120),
        sanitizePaymentText(refundNotesInput, 500)
      );
      setBannerMsg(
        `Marked manual UPI refund completed for ${refundTarget.student_name} (₹${Number(refundTarget.amount_inr || 0).toLocaleString('en-IN')}). Student notified.`
      );
      setRefundTarget(null);
      setRefundReferenceInput('');
      setRefundNotesInput('');
      await loadData();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to mark payment refunded.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExportCsv = () => {
    if (activeTab === 'refunds') {
      const rows = filteredRefunds.map((r) => ({
        Student_Name: r.student_name,
        Email: r.student_email || 'N/A',
        Phone: r.student_phone || 'N/A',
        Batch: r.batch_name,
        Course: r.course_title,
        Amount_INR: Number(r.amount_inr || 0).toFixed(2),
        Reference_Code: r.reference_code || '',
        Original_UTR: r.utr || '',
        Refund_Status: r.refund_status.toUpperCase(),
        Trigger_Reason: r.trigger_reason || '',
        Refund_Reference: r.refund_reference || '',
        Refunded_At: r.refunded_at || '',
        Refunded_By: r.refunded_by_name || '',
      }));
      exportToCSV('TNV_Batch_Refund_Queue', rows);
      return;
    }
    const rows = filteredPayments.map((p) => ({
      Student_Name: p.student?.full_name || 'Student',
      Email: p.student?.email || 'N/A',
      Phone: p.student?.phone || 'N/A',
      Course: p.course?.title || 'Course',
      Batch: p.batch?.name || '',
      Reference_Code: p.reference_code || 'N/A',
      Expected_Amount_INR: getExpectedRupees(p).toFixed(2),
      Received_Amount_INR:
        p.received_amount !== null && p.received_amount !== undefined
          ? (Number(p.received_amount) / 100).toFixed(2)
          : '',
      UTR: p.utr || p.transaction_reference || 'N/A',
      Submitted_Date: p.created_at,
      Status: p.status.toUpperCase(),
      Approved_By: p.approver?.full_name || '',
      Approved_At: p.approved_at || p.verified_at || '',
      Rejection_Reason: p.rejection_reason || p.admin_notes || '',
    }));
    exportToCSV(`TNV_Paid_Course_Enrollments_${activeTab}`, rows);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <CreditCard className="w-7 h-7 text-[#1b6b3a]" />
            <span>{t('admin.paid.title')}</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {canApprove
              ? t('admin.paid.subtitleCanApprove')
              : t('admin.paid.subtitleViewOnly')}
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleExportCsv}
          disabled={activeTab === 'refunds' ? filteredRefunds.length === 0 : filteredPayments.length === 0}
          leftIcon={<Download className="w-4 h-4 text-[#1b6b3a]" />}
        >
          {t('admin.paid.exportCsv')}
        </Button>
      </div>

      {bannerMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            {bannerMsg}
          </span>
          <button onClick={() => setBannerMsg(null)} className="text-emerald-700 underline text-[11px]">
            {t('common.dismiss')}
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {(
          [
            { key: 'pending', label: t('admin.paid.tabPending'), count: counts.pending, icon: Clock },
            { key: 'approved', label: t('admin.paid.tabApproved'), count: counts.approved, icon: CheckCircle2 },
            { key: 'rejected', label: t('admin.paid.tabRejected'), count: counts.rejected, icon: XCircle },
            { key: 'batch', label: t('admin.paid.tabBatch'), count: counts.batch, icon: Layers },
            { key: 'refunds', label: 'Batch Refunds', count: counts.refunds, icon: RotateCcw },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                active
                  ? 'bg-[#1b6b3a] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ${
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <Card className="p-4 border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder={t('admin.paid.searchPlaceholder')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1b6b3a]"
            />
          </div>

          <Select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            options={[
              { value: 'all', label: t('admin.paid.allCourses') },
              ...courses.map((c) => ({ value: c.id, label: c.title })),
            ]}
          />

          <div className="relative flex items-center gap-2">
            <div className="relative flex-1">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1b6b3a]"
              />
            </div>
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter('')}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 px-2"
              >
                {t('common.clear')}
              </button>
            )}
          </div>
        </div>
      </Card>

      {/* Table or Refund Queue */}
      {activeTab === 'refunds' ? (
        <Card className="overflow-hidden border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Manual UPI Refund Queue
              </h2>
              <p className="text-[11px] text-slate-500">
                Paid enrollments from cancelled batches or admin removals are logged as refund_due in payment_audit. Process the UPI refund manually and record it below.
              </p>
            </div>
            <div className="flex gap-1.5">
              {(['all', 'refund_due', 'refunded'] as const).map((rf) => (
                <button
                  key={rf}
                  type="button"
                  onClick={() => setRefundFilter(rf)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize ${
                    refundFilter === rf
                      ? 'bg-[#1b6b3a] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {rf.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-4">Batch & Course</th>
                  <th className="py-3.5 px-4">Amount</th>
                  <th className="py-3.5 px-4">Original Ref / UTR</th>
                  <th className="py-3.5 px-4">Reason</th>
                  <th className="py-3.5 px-4">Refund Status</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      Loading refund queue...
                    </td>
                  </tr>
                ) : filteredRefunds.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      No batch refund entries match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredRefunds.map((item) => (
                    <tr key={item.payment_id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-900 dark:text-white block">
                          {item.student_name}
                        </span>
                        <span className="text-[11px] text-slate-500 block">
                          {item.student_email} {item.student_phone ? `• ${item.student_phone}` : ''}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-900 dark:text-white block">
                          {item.batch_name}
                        </span>
                        <span className="text-[11px] text-slate-500">{item.course_title}</span>
                      </td>
                      <td className="py-3.5 px-4 font-black text-slate-900 dark:text-white">
                        ₹{Number(item.amount_inr || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px]">
                        <span className="block font-bold text-[#1b6b3a] dark:text-emerald-400">
                          {item.reference_code || '—'}
                        </span>
                        <span className="text-slate-500">{item.utr || '—'}</span>
                      </td>
                      <td className="py-3.5 px-4 max-w-[220px]">
                        <span className="line-clamp-2">{item.trigger_reason || 'Batch cancelled / removed'}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        {item.refund_status === 'refunded' ? (
                          <div>
                            <Badge variant="success">Refunded</Badge>
                            {item.refund_reference && (
                              <span className="block text-[10px] font-mono text-slate-500 mt-1">
                                Ref: {item.refund_reference}
                              </span>
                            )}
                            {item.refunded_at && (
                              <span className="block text-[10px] text-slate-400">
                                {formatDate(item.refunded_at)}
                              </span>
                            )}
                          </div>
                        ) : (
                          <Badge variant="warning">Refund Due</Badge>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {item.refund_status === 'refund_due' && canApprove ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="primary"
                            className="bg-[#1b6b3a] text-white"
                            onClick={() => {
                              setRefundTarget(item);
                              setRefundReferenceInput('');
                              setRefundNotesInput('');
                            }}
                          >
                            Mark Refunded
                          </Button>
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            {item.refunded_by_name ? `By ${item.refunded_by_name}` : '—'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
      <Card className="overflow-hidden border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="py-3.5 px-4">{t('admin.paid.colStudent')}</th>
                <th className="py-3.5 px-4">{t('admin.paid.colContact')}</th>
                <th className="py-3.5 px-4">{t('admin.paid.colCourse')}</th>
                <th className="py-3.5 px-4">{t('admin.paid.colExpected')}</th>
                <th className="py-3.5 px-4">{t('admin.paid.colRefUtr')}</th>
                <th className="py-3.5 px-4">{t('admin.paid.colSubmitted')}</th>
                <th className="py-3.5 px-4 text-center">{t('admin.paid.colScreenshot')}</th>
                <th className="py-3.5 px-4">{t('admin.paid.colStatus')}</th>
                <th className="py-3.5 px-4">{t('admin.paid.colApprovedInfo')}</th>
                {(activeTab === 'pending' || activeTab === 'batch') && canApprove && (
                  <th className="py-3.5 px-4 text-right">{t('admin.paid.colActions')}</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
              {isLoading ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-slate-400">
                    {t('admin.paid.loading')}
                  </td>
                </tr>
              ) : filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    {t('admin.paid.empty', {
                      tab:
                        activeTab === 'pending'
                          ? t('admin.paid.tabPending')
                          : activeTab === 'approved'
                          ? t('admin.paid.tabApproved')
                          : activeTab === 'batch'
                          ? t('admin.paid.tabBatch')
                          : t('admin.paid.tabRejected'),
                    })}
                  </td>
                </tr>
              ) : (
                filteredPayments.map((p) => {
                  const thumbUrl = signedUrlMap[p.id];
                  const isHighlighted = highlightedPaymentId && p.id === highlightedPaymentId;
                  const expectedAmt = getExpectedRupees(p);

                  return (
                    <tr
                      key={p.id}
                      className={`hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors ${
                        isHighlighted ? 'bg-amber-50/60 dark:bg-amber-950/20' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-900 dark:text-white block">
                          {p.student?.full_name || t('common.student')}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="block text-slate-700 dark:text-slate-300">
                          {p.student?.email || '—'}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {p.student?.phone || t('admin.paid.noPhone')}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        {p.batch?.name && (
                          <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-[#14532d] dark:bg-emerald-950/50 dark:text-emerald-300 mb-1">
                            {p.batch.name}
                          </span>
                        )}
                        <span className="font-bold text-slate-900 dark:text-white block max-w-[180px] truncate">
                          {p.course?.title || t('common.course')}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-black text-slate-900 dark:text-white whitespace-nowrap">
                        ₹{expectedAmt.toLocaleString('en-IN')}
                      </td>

                      <td className="py-3.5 px-4 font-mono text-[11px] whitespace-nowrap">
                        {p.reference_code && (
                          <span className="block font-bold text-[#1b6b3a] dark:text-emerald-400">
                            {p.reference_code}
                          </span>
                        )}
                        <span className="text-slate-500">
                          {p.utr || (p.transaction_reference !== p.reference_code ? p.transaction_reference : '') || '—'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-slate-500">
                        {formatDate(p.created_at)}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        {thumbUrl ? (
                          <button
                            type="button"
                            onClick={() => handleOpenZoom(p)}
                            className="group relative inline-flex items-center justify-center rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 w-12 h-12 bg-slate-100"
                            title={t('admin.paidEnroll.titleZoomScreenshot')}
                          >
                            <img
                              src={thumbUrl}
                              alt="Payment proof"
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                              <ZoomIn className="w-4 h-4" />
                            </span>
                          </button>
                        ) : p.proof_path || p.payment_proof_url ? (
                          <button
                            type="button"
                            onClick={() => handleOpenZoom(p)}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1b6b3a] hover:underline"
                          >
                            <ImageIcon className="w-3.5 h-3.5" />
                            {t('common.view')}
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">{t('common.noFile')}</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={p.status} />
                      </td>

                      <td className="py-3.5 px-4 text-[11px]">
                        {p.status === 'rejected' ? (
                          <span className="text-rose-600 dark:text-rose-400">
                            {p.rejection_reason || p.admin_notes || t('status.rejected')}
                          </span>
                        ) : p.approved_at || p.verified_at ? (
                          <div>
                            <span className="font-bold text-slate-800 dark:text-slate-200 block">
                              {p.approver?.full_name || t('admin.paid.verifiedAdmin')}
                            </span>
                            <span className="text-slate-400">
                              {formatDate(p.approved_at || p.verified_at)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400">{t('admin.paid.awaitingReview')}</span>
                        )}
                      </td>

                      {(activeTab === 'pending' || activeTab === 'batch') && canApprove && (
                        <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                          {(p.status === 'pending_review' || p.status === 'pending') ? (
                            <>
                              <Button
                                type="button"
                                variant="primary"
                                size="sm"
                                onClick={() => openApproveModal(p)}
                                className="bg-[#1b6b3a] hover:bg-[#14532d] text-white font-bold"
                                leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                              >
                                {t('admin.paid.verifyApproveBtn')}
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setRejectTarget(p);
                                  setRejectReason('');
                                }}
                                className="border-rose-300 text-rose-600 hover:bg-rose-50"
                                leftIcon={<XCircle className="w-3.5 h-3.5" />}
                              >
                                {t('admin.paid.rejectBtn')}
                              </Button>
                            </>
                          ) : (
                            <span className="text-[11px] text-slate-400">—</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
      )}

      {/* Manual UPI Mark Refunded Modal */}
      <Modal
        isOpen={Boolean(refundTarget)}
        onClose={() => setRefundTarget(null)}
        title="Confirm Manual UPI Refund"
        description={
          refundTarget
            ? `${refundTarget.student_name} • ${refundTarget.batch_name} • ₹${Number(
                refundTarget.amount_inr || 0
              ).toLocaleString('en-IN')}`
            : ''
        }
        maxWidth="md"
      >
        {refundTarget && (
          <form onSubmit={handleConfirmMarkRefunded} className="space-y-4 text-xs">
            <Input
              label="UPI Refund Transaction / Reference ID (optional)"
              value={refundReferenceInput}
              onChange={(e) => setRefundReferenceInput(e.target.value)}
              placeholder="e.g. 501234567890"
            />
            <Input
              label="Admin Notes (optional)"
              value={refundNotesInput}
              onChange={(e) => setRefundNotesInput(e.target.value)}
              placeholder="e.g. Refunded via HDFC UPI to student's VPA"
            />
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button type="button" variant="outline" size="sm" onClick={() => setRefundTarget(null)}>
                {t('common.cancel')}
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isProcessing}
                className="bg-[#1b6b3a] text-white font-bold"
              >
                Mark Refunded & Notify Student
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Screenshot Zoom Modal */}
      <Modal
        isOpen={Boolean(zoomedProof)}
        onClose={() => setZoomedProof(null)}
        title={t('admin.paid.proofModalTitle', { name: zoomedProof?.payment.student?.full_name || t('common.student') })}
        description={
          zoomedProof
            ? `${zoomedProof.payment.course?.title || ''} • ₹${getExpectedRupees(
                zoomedProof.payment
              ).toLocaleString('en-IN')}${
                zoomedProof.payment.reference_code ? ` • Ref: ${zoomedProof.payment.reference_code}` : ''
              }${zoomedProof.payment.utr ? ` • UTR: ${zoomedProof.payment.utr}` : ''}`
            : ''
        }
        maxWidth="lg"
      >
        {zoomedProof && (
          <div className="space-y-4">
            <div className="rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center max-h-[70vh]">
              <img
                src={zoomedProof.url}
                alt="Zoomed payment proof"
                className="max-h-[70vh] w-auto object-contain"
              />
            </div>
            <div className="flex justify-end">
              <Button variant="outline" size="sm" onClick={() => setZoomedProof(null)}>
                {t('common.close')}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Hardened Bank-Statement Verification & Approve Modal */}
      <Modal
        isOpen={Boolean(approveTarget)}
        onClose={() => setApproveTarget(null)}
        title={t('admin.paid.approveModalTitle')}
        description={t('admin.paid.approveModalDesc')}
        maxWidth="md"
      >
        {approveTarget && (
          <form onSubmit={handleConfirmApprove} className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{t('admin.paid.bankWarning')}</span>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-1.5">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">{t('admin.students.colStudent')}:</span>
                <span className="font-bold text-slate-900 dark:text-white text-right">
                  {approveTarget.student?.full_name} ({approveTarget.student?.email})
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">{t('admin.paid.colCourse')}:</span>
                <span className="font-bold text-slate-900 dark:text-white text-right">
                  {approveTarget.course?.title}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">{t('admin.paid.expectedAmountLabel')}</span>
                <span className="font-black text-[#1b6b3a] text-sm">
                  ₹{getExpectedRupees(approveTarget).toFixed(2)} INR
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">{t('admin.paid.refCodeLabel')}</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {approveTarget.reference_code || '—'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">{t('admin.paid.utrLabel')}</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {approveTarget.utr || '—'}
                </span>
              </div>
            </div>

            {signedUrlMap[approveTarget.id] && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-900 p-2 flex items-center justify-center max-h-48 overflow-hidden">
                <img
                  src={signedUrlMap[approveTarget.id]}
                  alt="Submitted screenshot"
                  className="max-h-44 object-contain cursor-pointer"
                  onClick={() => handleOpenZoom(approveTarget)}
                />
              </div>
            )}

            <Input
              label={t('admin.paid.receivedAmountLabel')}
              type="number"
              step="0.01"
              min="0.01"
              placeholder={`e.g. ${getExpectedRupees(approveTarget).toFixed(2)}`}
              value={receivedAmountInput}
              onChange={(e) => {
                setReceivedAmountInput(e.target.value);
                setApproveModalError(null);
              }}
              required
            />

            <Input
              label={t('admin.paid.notesLabel')}
              placeholder={t('admin.paid.notesPlaceholder')}
              maxLength={500}
              value={approveNotes}
              onChange={(e) => setApproveNotes(e.target.value)}
            />

            {approveModalError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 space-y-2">
                <div className="flex items-start gap-2 font-semibold">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{approveModalError}</span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleSwitchApproveToReject}
                  className="border-rose-300 text-rose-700 hover:bg-rose-100"
                >
                  {t('admin.paid.rejectCorrectionBtn')}
                </Button>
              </div>
            )}

            <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 cursor-pointer">
              <input
                type="checkbox"
                checked={approveConfirmed}
                onChange={(e) => setApproveConfirmed(e.target.checked)}
                className="mt-0.5 rounded border-emerald-400 text-[#1b6b3a] focus:ring-[#1b6b3a]"
              />
              <span className="font-bold text-emerald-900 dark:text-emerald-200">
                {t('admin.paid.confirmCheckbox', { amount: getExpectedRupees(approveTarget).toLocaleString('en-IN') })}
              </span>
            </label>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button type="button" variant="outline" size="sm" onClick={() => setApproveTarget(null)}>
                {t('common.cancel')}
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={!approveConfirmed || !receivedAmountInput}
                isLoading={isProcessing}
                leftIcon={<ShieldCheck className="w-4 h-4" />}
                className="bg-[#1b6b3a] hover:bg-[#14532d] text-white font-bold"
              >
                {t('admin.paid.approveUnlockBtn')}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Reject Reason Modal */}
      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={t('admin.paid.rejectModalTitle')}
        description={t('admin.paid.rejectModalDesc')}
        maxWidth="md"
      >
        {rejectTarget && (
          <form onSubmit={handleConfirmReject} className="space-y-4 text-xs">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                {t('admin.paid.rejectReasonLabel')}
              </label>
              <textarea
                rows={3}
                maxLength={500}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder={t('admin.paid.rejectReasonPlaceholder')}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                required
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button type="button" variant="outline" size="sm" onClick={() => setRejectTarget(null)}>
                {t('common.cancel')}
              </Button>
              <Button
                type="submit"
                variant="danger"
                size="sm"
                isLoading={isProcessing}
                disabled={!rejectReason.trim()}
                className="bg-rose-600 hover:bg-rose-700 text-white font-bold"
              >
                {t('admin.paid.confirmRejectBtn')}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
