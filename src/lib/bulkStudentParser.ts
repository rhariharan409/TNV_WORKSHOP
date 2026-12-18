import { readSheet } from 'read-excel-file/browser';
import writeXlsxFile, { type SheetData } from 'write-excel-file/browser';

export const BULK_STUDENT_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
export const BULK_STUDENT_MAX_ROWS = 500;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isInstructionOrCommentRow(row: string[]): boolean {
  const firstNonEmpty = (row.find((cell) => cell.trim() !== '') || '').trim();
  if (!firstNonEmpty) return false;
  const upper = firstNonEmpty.toUpperCase();
  return (
    firstNonEmpty.startsWith('#') ||
    firstNonEmpty.startsWith('//') ||
    upper.startsWith('FORMAT INSTRUCTIONS') ||
    upper.startsWith('[NOTE]')
  );
}

/**
 * Reuses the CSV matrix parser approach from meetAttendanceParser.ts
 * (handles quoted commas, escaped quotes, CRLF/LF, and BOM).
 */
export function parseStudentCsvMatrix(text: string): string[][] {
  const cleanText = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

export interface BulkStudentCandidateRow {
  rowNumber: number;
  fullName: string;
  email: string;
  phone?: string;
  collegeName?: string;
  department?: string;
  yearOfStudy?: string;
}

export interface BulkStudentValidatedRow extends BulkStudentCandidateRow {
  status: 'valid' | 'invalid';
  reason?: string;
}

export interface BulkStudentParseResult {
  rows: BulkStudentValidatedRow[];
  validRows: BulkStudentValidatedRow[];
  invalidRows: BulkStudentValidatedRow[];
  totalRows: number;
}

export interface BulkStudentExecutionResultItem {
  rowNumber: number;
  fullName: string;
  email: string;
  phone?: string;
  collegeName?: string;
  department?: string;
  yearOfStudy?: string;
  status: 'added' | 'failed';
  userId?: string;
  reason?: string;
}

function findHeaderRowAndCols(matrix: string[][]) {
  let headerIdx = -1;
  for (let i = 0; i < Math.min(matrix.length, 20); i++) {
    if (isInstructionOrCommentRow(matrix[i])) continue;
    const lowerRow = matrix[i].map((c) => c.toLowerCase().trim());
    const hasEmail = lowerRow.some(
      (c) =>
        c === 'email' ||
        c === 'e-mail' ||
        c === 'email address' ||
        c === 'student email' ||
        c === 'user email'
    );
    const hasName = lowerRow.some(
      (c) =>
        c === 'full name' ||
        c === 'fullname' ||
        c === 'name' ||
        c === 'student name' ||
        c === 'first name'
    );
    if (hasEmail || hasName) {
      headerIdx = i;
      break;
    }
  }

  if (headerIdx === -1) {
    throw new Error(
      'Could not locate required headers ("Full Name" and "Email"). Download and use the template.'
    );
  }

  const headers = matrix[headerIdx].map((h) => h.toLowerCase().trim());
  const emailCol = headers.findIndex(
    (h) =>
      h === 'email' ||
      h === 'e-mail' ||
      h === 'email address' ||
      h === 'student email' ||
      h === 'user email'
  );
  const fullNameCol = headers.findIndex(
    (h) =>
      h === 'full name' ||
      h === 'fullname' ||
      h === 'name' ||
      h === 'student name'
  );
  const firstNameCol = headers.findIndex((h) => h === 'first name' || h === 'firstname');
  const lastNameCol = headers.findIndex((h) => h === 'last name' || h === 'lastname');
  const phoneCol = headers.findIndex((h) => h.includes('phone') || h.includes('mobile'));
  const collegeCol = headers.findIndex((h) => h.includes('college') || h.includes('institution'));
  const deptCol = headers.findIndex((h) => h.includes('department') || h === 'dept');
  const yearCol = headers.findIndex((h) => h.includes('year'));

  if (emailCol === -1) {
    throw new Error('Missing required column "Email" in uploaded file.');
  }
  if (fullNameCol === -1 && firstNameCol === -1) {
    throw new Error('Missing required column "Full Name" in uploaded file.');
  }

  return {
    headerIdx,
    emailCol,
    fullNameCol,
    firstNameCol,
    lastNameCol,
    phoneCol,
    collegeCol,
    deptCol,
    yearCol,
  };
}

/**
 * Parses a 2D matrix into validated student candidate rows.
 * Validates: missing fields, invalid emails, duplicates within the file,
 * and emails that already exist (matched case-insensitively against `existingEmails`).
 */
export function parseAndValidateBulkStudentMatrix(
  matrix: string[][],
  existingEmails: Iterable<string> = []
): BulkStudentParseResult {
  if (!matrix || matrix.length === 0) {
    throw new Error('The uploaded file is empty.');
  }

  const cols = findHeaderRowAndCols(matrix);
  const existingSet = new Set(
    Array.from(existingEmails)
      .map((e) => (e || '').trim().toLowerCase())
      .filter(Boolean)
  );
  const seenEmailsInFile = new Map<string, number>();

  const rows: BulkStudentValidatedRow[] = [];

  for (let i = cols.headerIdx + 1; i < matrix.length; i++) {
    const rawRow = matrix[i];
    if (!rawRow || rawRow.every((c) => !c)) continue;
    if (isInstructionOrCommentRow(rawRow)) continue;

    const first = cols.firstNameCol >= 0 ? (rawRow[cols.firstNameCol] || '').trim() : '';
    const last = cols.lastNameCol >= 0 ? (rawRow[cols.lastNameCol] || '').trim() : '';
    const fullName =
      cols.fullNameCol >= 0
        ? (rawRow[cols.fullNameCol] || '').trim()
        : `${first} ${last}`.trim();
    const rawEmail = (rawRow[cols.emailCol] || '').trim();
    const normalizedEmail = rawEmail.toLowerCase();

    const phone = cols.phoneCol >= 0 ? (rawRow[cols.phoneCol] || '').trim() : '';
    const collegeName = cols.collegeCol >= 0 ? (rawRow[cols.collegeCol] || '').trim() : '';
    const department = cols.deptCol >= 0 ? (rawRow[cols.deptCol] || '').trim() : '';
    const yearOfStudy = cols.yearCol >= 0 ? (rawRow[cols.yearCol] || '').trim() : '';

    const candidate: BulkStudentValidatedRow = {
      rowNumber: i + 1,
      fullName,
      email: rawEmail,
      phone: phone || undefined,
      collegeName: collegeName || undefined,
      department: department || undefined,
      yearOfStudy: yearOfStudy || undefined,
      status: 'valid',
    };

    const missingFields: string[] = [];
    if (!fullName) missingFields.push('Full Name');
    if (!rawEmail) missingFields.push('Email');

    if (missingFields.length > 0) {
      candidate.status = 'invalid';
      candidate.reason = `Missing required field(s): ${missingFields.join(', ')}`;
    } else if (!EMAIL_REGEX.test(rawEmail)) {
      candidate.status = 'invalid';
      candidate.reason = `Invalid email format ("${rawEmail}")`;
    } else if (seenEmailsInFile.has(normalizedEmail)) {
      const firstSeenRow = seenEmailsInFile.get(normalizedEmail);
      candidate.status = 'invalid';
      candidate.reason = `Duplicate email in file (already listed at row ${firstSeenRow})`;
    } else {
      seenEmailsInFile.set(normalizedEmail, candidate.rowNumber);
      if (existingSet.has(normalizedEmail)) {
        candidate.status = 'invalid';
        candidate.reason = 'Account already exists (existing accounts are never overwritten)';
      }
    }

    rows.push(candidate);
  }

  if (rows.length === 0) {
    throw new Error('No student data rows found below the header row.');
  }

  if (rows.length > BULK_STUDENT_MAX_ROWS) {
    throw new Error(`Maximum ${BULK_STUDENT_MAX_ROWS} rows allowed per upload (found ${rows.length}).`);
  }

  const validRows = rows.filter((r) => r.status === 'valid');
  const invalidRows = rows.filter((r) => r.status === 'invalid');

  return {
    rows,
    validRows,
    invalidRows,
    totalRows: rows.length,
  };
}

/**
 * Re-evaluates existing parsed rows after server-side existing-email lookup.
 */
export function applyExistingEmailsToParsedRows(
  parseResult: BulkStudentParseResult,
  existingEmails: Iterable<string>
): BulkStudentParseResult {
  const existingSet = new Set(
    Array.from(existingEmails)
      .map((e) => (e || '').trim().toLowerCase())
      .filter(Boolean)
  );

  const updatedRows: BulkStudentValidatedRow[] = parseResult.rows.map((row) => {
    if (row.status === 'invalid') return row;
    if (existingSet.has(row.email.trim().toLowerCase())) {
      return {
        ...row,
        status: 'invalid',
        reason: 'Account already exists (existing accounts are never overwritten)',
      };
    }
    return row;
  });

  return {
    rows: updatedRows,
    validRows: updatedRows.filter((r) => r.status === 'valid'),
    invalidRows: updatedRows.filter((r) => r.status === 'invalid'),
    totalRows: updatedRows.length,
  };
}

/**
 * Reads a CSV or XLSX File into a 2D matrix (reusing meetAttendanceParser's browser parser pattern).
 */
export async function readBulkStudentFileToMatrix(file: File): Promise<string[][]> {
  if (file.size > BULK_STUDENT_MAX_BYTES) {
    throw new Error('File exceeds the 5 MB upload limit.');
  }

  const lowerName = file.name.toLowerCase();
  if (lowerName.endsWith('.xls') && !lowerName.endsWith('.xlsx')) {
    throw new Error('Legacy .xls files are not supported. Please save as .xlsx or .csv.');
  }

  if (lowerName.endsWith('.xlsx')) {
    const rawRows = await readSheet(file);
    return rawRows.map((row) =>
      row.map((cell: unknown) => (cell === null || cell === undefined ? '' : String(cell).trim()))
    );
  }

  if (lowerName.endsWith('.csv') || file.type === 'text/csv') {
    const text = await file.text();
    return parseStudentCsvMatrix(text);
  }

  throw new Error('Unsupported file format. Please upload a .csv or .xlsx file.');
}

function escapeCsvCell(value: unknown): string {
  const s = value === null || value === undefined ? '' : String(value);
  return `"${s.replace(/"/g, '""')}"`;
}

export function generateBulkStudentCSVTemplate(): string {
  const rows = [
    ['# FORMAT INSTRUCTIONS: Keep header row unchanged ("Full Name", "Email", "Phone", "College Name", "Department", "Year of Study"). Lines starting with # are ignored on upload.'],
    ['# Required columns: Full Name, Email. Duplicate or already-registered emails are skipped and never overwritten.'],
    ['Full Name', 'Email', 'Phone', 'College Name', 'Department', 'Year of Study'],
    ['Arjun Kumar', 'arjun.kumar@example.com', '9876543210', 'PSG College of Technology', 'CSE', '3rd Year'],
    ['Priya Sharma', 'priya.sharma@example.com', '9876543211', 'NIT Trichy', 'IT', '2nd Year'],
  ];
  return rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}

export function downloadBulkStudentCSVTemplate(
  filename = 'TNV_Bulk_Students_Template.csv'
): void {
  const csvContent = generateBulkStudentCSVTemplate();
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function downloadBulkStudentExcelTemplate(
  filename = 'TNV_Bulk_Students_Template.xlsx'
): Promise<void> {
  const headers = ['Full Name', 'Email', 'Phone', 'College Name', 'Department', 'Year of Study'];
  const sampleRows = [
    ['Arjun Kumar', 'arjun.kumar@example.com', '9876543210', 'PSG College of Technology', 'CSE', '3rd Year'],
    ['Priya Sharma', 'priya.sharma@example.com', '9876543211', 'NIT Trichy', 'IT', '2nd Year'],
  ];
  const sheetData: SheetData = [
    [{ value: '# FORMAT INSTRUCTIONS: Keep header row unchanged. Lines starting with # are ignored on upload.' }],
    [{ value: '# Required: Full Name, Email. Existing accounts are never overwritten.' }],
    headers.map((h) => ({ value: h, fontWeight: 'bold' as const })),
    ...sampleRows.map((row) => row.map((cell) => ({ value: cell }))),
  ];
  await writeXlsxFile(sheetData, {
    sheet: 'Students',
    columns: [
      { width: 24 },
      { width: 30 },
      { width: 16 },
      { width: 28 },
      { width: 18 },
      { width: 16 },
    ],
  }).toFile(filename);
}

export function generateFailedStudentsCSV(
  failedRows: Array<{
    rowNumber: number;
    fullName?: string;
    email?: string;
    phone?: string;
    collegeName?: string;
    department?: string;
    yearOfStudy?: string;
    reason?: string;
  }>
): string {
  const headers = [
    'Row Number',
    'Full Name',
    'Email',
    'Phone',
    'College Name',
    'Department',
    'Year of Study',
    'Failure Reason',
  ];
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...failedRows.map((r) =>
      [
        r.rowNumber,
        r.fullName || '',
        r.email || '',
        r.phone || '',
        r.collegeName || '',
        r.department || '',
        r.yearOfStudy || '',
        r.reason || 'Unknown error',
      ]
        .map(escapeCsvCell)
        .join(',')
    ),
  ];
  return lines.join('\r\n');
}

export function downloadFailedStudentsCSV(
  failedRows: Array<{
    rowNumber: number;
    fullName?: string;
    email?: string;
    phone?: string;
    collegeName?: string;
    department?: string;
    yearOfStudy?: string;
    reason?: string;
  }>,
  filename = `TNV_Bulk_Students_Failed_${new Date().toISOString().split('T')[0]}.csv`
): void {
  const csvContent = generateFailedStudentsCSV(failedRows);
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
