import writeXlsxFile, { type SheetData } from 'write-excel-file/browser';
import type { AdminBatchReportData } from '../types/database';

function formatReportDateTime(isoString?: string | null, timezone = 'Asia/Kolkata'): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: timezone || 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

export type BatchReportKind =
  | 'attendance_per_class'
  | 'credits_per_batch'
  | 'seats_and_payments'
  | 'waitlist'
  | 'schedule_export';

export type BatchReportFormat = 'csv' | 'xlsx';

export interface BatchReportBuildResult {
  sheetName: string;
  fileBaseName: string;
  headers: string[];
  rows: Array<Record<string, string | number | boolean | null | undefined>>;
}

function sanitizeFilename(input: string): string {
  return (input || 'batch_report')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64) || 'batch_report';
}

export function buildBatchReportRows(
  kind: BatchReportKind,
  report: AdminBatchReportData,
  options?: { liveSessionId?: string }
): BatchReportBuildResult {
  const tz = report.batch?.timezone || 'Asia/Kolkata';
  const batchSlug = sanitizeFilename(report.batch?.name || 'Batch');

  if (kind === 'attendance_per_class') {
    const filtered = (report.attendance_rows || []).filter((r) =>
      options?.liveSessionId && options.liveSessionId !== 'all'
        ? r.live_session_id === options.liveSessionId
        : true
    );
    const headers = [
      'Live Class',
      'Scheduled At',
      'Student Name',
      'Email',
      'Phone',
      'College',
      'Status',
      'Joined At',
      'Late Minutes',
      'Remarks',
    ];
    const rows = filtered.map((r) => ({
      'Live Class': r.class_title,
      'Scheduled At': formatReportDateTime(r.opens_at, tz),
      'Student Name': r.student_name || 'Student',
      Email: r.email || '',
      Phone: r.phone || '',
      College: r.college_name || '',
      Status: (r.status || 'not_marked').toUpperCase(),
      'Joined At': r.joined_at ? formatReportDateTime(r.joined_at, tz) : '',
      'Late Minutes': r.late_minutes ?? '',
      Remarks: r.remarks || '',
    }));
    return {
      sheetName: 'Attendance',
      fileBaseName: `TNV_${batchSlug}_Attendance_Sheet`,
      headers,
      rows,
    };
  }

  if (kind === 'credits_per_batch') {
    const headers = [
      'Student Name',
      'Email',
      'College',
      'Enrollment Status',
      'Earned Credits',
      'Effective Max Credits',
      'Pass Credits',
      'Attendance %',
      'Mandatory Unmet',
      'Result',
    ];
    const rows = (report.credit_rows || []).map((r) => ({
      'Student Name': r.student_name || 'Student',
      Email: r.email || '',
      College: r.college_name || '',
      'Enrollment Status': r.enrollment_status,
      'Earned Credits': Number(r.earned_credits ?? 0),
      'Effective Max Credits': Number(r.effective_max ?? 0),
      'Pass Credits': Number(r.pass_credits ?? report.batch?.pass_credits ?? 0),
      'Attendance %': Number(r.attendance_percent ?? 0),
      'Mandatory Unmet': Number(r.mandatory_unmet_count ?? 0),
      Result: r.passed ? 'PASSED' : 'NOT PASSED',
    }));
    return {
      sheetName: 'Credits',
      fileBaseName: `TNV_${batchSlug}_Credits_Sheet`,
      headers,
      rows,
    };
  }

  if (kind === 'seats_and_payments') {
    const headers = [
      'Row Type',
      'Student Name',
      'Email',
      'Phone',
      'Enrollment Status',
      'Payment Status',
      'Refund Status',
      'Reference Code',
      'UTR',
      'Expected (INR)',
      'Received (INR)',
      'Refund Ref',
      'Submitted At',
    ];
    const summaryRow = {
      'Row Type': `SEAT SUMMARY (${report.seat_summary.seats_used}/${report.seat_summary.seats_total} used, ${report.seat_summary.seats_available} open, ${report.seat_summary.waitlisted_count} waitlisted)`,
      'Student Name': report.batch?.name || '',
      Email: report.course?.title || '',
      Phone: report.batch?.is_paid ? `Paid INR ${Number(report.batch?.price || 0).toFixed(2)}` : 'Free',
      'Enrollment Status': report.batch?.status || '',
      'Payment Status': '',
      'Refund Status': '',
      'Reference Code': '',
      UTR: '',
      'Expected (INR)': '',
      'Received (INR)': '',
      'Refund Ref': '',
      'Submitted At': '',
    };
    const paymentRows = (report.payment_rows || []).map((p) => ({
      'Row Type': 'Payment',
      'Student Name': p.student_name || 'Student',
      Email: p.email || '',
      Phone: p.phone || '',
      'Enrollment Status': p.enrollment_status || '',
      'Payment Status': (p.payment_status || '').toUpperCase(),
      'Refund Status': p.refund_status ? p.refund_status.toUpperCase() : '',
      'Reference Code': p.reference_code || '',
      UTR: p.utr || '',
      'Expected (INR)': p.expected_amount_inr ?? '',
      'Received (INR)': p.received_amount_inr ?? '',
      'Refund Ref': p.refund_reference || '',
      'Submitted At': p.created_at ? formatReportDateTime(p.created_at, tz) : '',
    }));
    return {
      sheetName: 'Seats & Payments',
      fileBaseName: `TNV_${batchSlug}_Seats_And_Payments`,
      headers,
      rows: [summaryRow, ...paymentRows],
    };
  }

  if (kind === 'waitlist') {
    const headers = [
      'Waitlist Position',
      'Student Name',
      'Email',
      'Phone',
      'College',
      'Department',
      'Joined Waitlist At',
      'Status',
    ];
    const rows = (report.waitlist_rows || []).map((w) => ({
      'Waitlist Position': Number(w.position ?? 0),
      'Student Name': w.student_name || 'Student',
      Email: w.email || '',
      Phone: w.phone || '',
      College: w.college_name || '',
      Department: w.department || '',
      'Joined Waitlist At': formatReportDateTime(w.joined_waitlist_at, tz),
      Status: w.status || 'waitlisted',
    }));
    return {
      sheetName: 'Waitlist',
      fileBaseName: `TNV_${batchSlug}_Waitlist`,
      headers,
      rows,
    };
  }

  // schedule_export
  const headers = [
    'Order',
    'Type',
    'Title',
    'Opens At',
    'Closes At',
    'Credits Max',
    'Mandatory',
    'Meeting Link',
  ];
  const rows = (report.schedule_rows || []).map((s, idx) => ({
    Order: Number(s.sort_order ?? idx + 1),
    Type: String(s.kind || '').replace('_', ' ').toUpperCase(),
    Title: s.title || '',
    'Opens At': formatReportDateTime(s.opens_at, tz),
    'Closes At': s.closes_at ? formatReportDateTime(s.closes_at, tz) : '',
    'Credits Max': Number(s.credits_max ?? 0),
    Mandatory: s.is_mandatory ? 'Yes' : 'No',
    'Meeting Link': s.meeting_link || '',
  }));
  return {
    sheetName: 'Schedule',
    fileBaseName: `TNV_${batchSlug}_Schedule`,
    headers,
    rows,
  };
}

export function buildCsvContentFromReport(built: BatchReportBuildResult): string {
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const headerLine = built.headers.map(esc).join(',');
  const dataLines = built.rows.map((row) => built.headers.map((h) => esc(row[h])).join(','));
  return [headerLine, ...dataLines].join('\n');
}

export async function exportBatchReport(
  kind: BatchReportKind,
  format: BatchReportFormat,
  report: AdminBatchReportData,
  options?: { liveSessionId?: string }
): Promise<number> {
  const built = buildBatchReportRows(kind, report, options);
  const stamp = new Date().toISOString().split('T')[0];

  if (format === 'csv') {
    const csv = '\uFEFF' + buildCsvContentFromReport(built);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${built.fileBaseName}_${stamp}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return built.rows.length;
  }

  const sheetData: SheetData = [
    built.headers.map((h) => ({ value: h, fontWeight: 'bold' as const })),
    ...built.rows.map((row) =>
      built.headers.map((h) => {
        const val = row[h];
        if (typeof val === 'number') return { value: val };
        if (typeof val === 'boolean') return { value: val ? 'Yes' : 'No' };
        return { value: val === null || val === undefined ? '' : String(val) };
      })
    ),
  ];

  await writeXlsxFile(sheetData, {
    sheet: built.sheetName.slice(0, 31),
    columns: built.headers.map((h) => ({
      width: Math.min(40, Math.max(14, h.length + 6)),
    })),
  }).toFile(`${built.fileBaseName}_${stamp}.xlsx`);

  return built.rows.length;
}
