import { readSheet } from 'read-excel-file/browser';
import writeXlsxFile, { type SheetData } from 'write-excel-file/browser';
import type { AttendanceStatus, LiveSession, Profile } from '../types/database';

export const MEET_IMPORT_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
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

export interface ParsedMeetRow {
  rowNumber: number;
  email: string;
  participantName: string;
  durationMinutes: number | null;
  durationLabel: string;
  joinedTimeLabel: string;
}

export interface MatchedMeetAttendanceRow extends ParsedMeetRow {
  student: Profile;
  suggestedStatus: AttendanceStatus;
}

export interface UnmatchedMeetAttendanceRow extends ParsedMeetRow {
  reason: string;
}

export interface MeetAttendanceParseResult {
  matched: MatchedMeetAttendanceRow[];
  unmatched: UnmatchedMeetAttendanceRow[];
  totalRows: number;
}

/**
 * Parse a Google Meet CSV text into 2D string cells (handles quoted commas & newlines).
 */
function parseCsvMatrix(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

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

/**
 * Convert duration text such as "45 min", "1 hr 12 min", "00:45:12", "45m", "45" to minutes.
 */
export function parseDurationToMinutes(raw: string): number | null {
  const s = (raw || '').trim().toLowerCase();
  if (!s) return null;

  // HH:MM:SS or MM:SS
  const colonMatch = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (colonMatch) {
    const a = Number(colonMatch[1]);
    const b = Number(colonMatch[2]);
    const c = Number(colonMatch[3] || 0);
    if (colonMatch[3] !== undefined) {
      return Math.round(a * 60 + b + c / 60);
    }
    return Math.round(a + b / 60);
  }

  let total = 0;
  let matchedAny = false;

  const hrMatch = s.match(/(\d+(?:\.\d+)?)\s*(?:hr|hrs|hour|hours|h)\b/);
  if (hrMatch) {
    total += Number(hrMatch[1]) * 60;
    matchedAny = true;
  }

  const minMatch = s.match(/(\d+(?:\.\d+)?)\s*(?:min|mins|minute|minutes|m)\b/);
  if (minMatch) {
    total += Number(minMatch[1]);
    matchedAny = true;
  }

  const secMatch = s.match(/(\d+(?:\.\d+)?)\s*(?:sec|secs|second|seconds|s)\b/);
  if (secMatch) {
    total += Number(secMatch[1]) / 60;
    matchedAny = true;
  }

  if (matchedAny) {
    return Math.round(total);
  }

  const plainNum = Number(s);
  if (!Number.isNaN(plainNum) && plainNum >= 0) {
    return Math.round(plainNum);
  }

  return null;
}

/**
 * Determine whether a joined timestamp label suggests > 15 minutes after session start.
 */
function isArrivalLate(joinedLabel: string, session?: LiveSession | null): boolean {
  if (!joinedLabel || !session?.start_time) return false;
  const m = joinedLabel.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?/i);
  if (!m) return false;

  let joinHour = Number(m[1]);
  const joinMin = Number(m[2]);
  const ampm = m[4]?.toLowerCase();
  if (ampm === 'pm' && joinHour < 12) joinHour += 12;
  if (ampm === 'am' && joinHour === 12) joinHour = 0;

  const [startH, startM] = session.start_time.split(':').map(Number);
  if (Number.isNaN(startH) || Number.isNaN(startM)) return false;

  const joinTotalMin = joinHour * 60 + joinMin;
  const startTotalMin = startH * 60 + startM;
  return joinTotalMin - startTotalMin > 15;
}

/**
 * Parse a Google Meet attendance CSV or XLSX file and match emails against enrolled course students.
 */
export async function parseAndMatchMeetAttendanceFile(
  file: File,
  enrolledStudents: Profile[],
  session?: LiveSession | null
): Promise<MeetAttendanceParseResult> {
  if (file.size > MEET_IMPORT_MAX_BYTES) {
    throw new Error('File exceeds the 5 MB upload limit.');
  }

  const lowerName = file.name.toLowerCase();
  if (lowerName.endsWith('.xls') && !lowerName.endsWith('.xlsx')) {
    throw new Error('Legacy .xls files are not supported. Please save as .xlsx or .csv and upload again.');
  }

  let matrix: string[][];
  if (lowerName.endsWith('.xlsx')) {
    const rawRows = await readSheet(file);
    matrix = rawRows.map((row) =>
      row.map((cell: unknown) => (cell === null || cell === undefined ? '' : String(cell).trim()))
    );
  } else if (lowerName.endsWith('.csv') || file.type === 'text/csv') {
    const text = await file.text();
    matrix = parseCsvMatrix(text);
  } else {
    throw new Error('Unsupported file type. Please upload a Google Meet .csv or .xlsx attendance report.');
  }

  return parseMeetAttendanceMatrix(matrix, enrolledStudents, session);
}

/**
 * Pure parser for an extracted 2D matrix (shared by CSV/XLSX imports and unit tests).
 */
export function parseMeetAttendanceMatrix(
  matrix: string[][],
  enrolledStudents: Profile[],
  session?: LiveSession | null
): MeetAttendanceParseResult {
  if (matrix.length === 0) {
    throw new Error('The uploaded file is empty.');
  }

  // Google Meet exports often include 1-4 metadata lines or # instructions before the header row.
  let headerIdx = -1;
  for (let i = 0; i < Math.min(matrix.length, 20); i++) {
    if (isInstructionOrCommentRow(matrix[i])) continue;
    const lowerRow = matrix[i].map((c) => c.toLowerCase());
    if (
      lowerRow.some(
        (c) =>
          c === 'email' ||
          c === 'e-mail' ||
          c === 'email address' ||
          c === 'user email' ||
          c === 'participant email' ||
          c.includes('email')
      )
    ) {
      headerIdx = i;
      break;
    }
  }

  if (headerIdx === -1) {
    throw new Error(
      'Could not find an Email column in the Meet report. Ensure the file has an "Email" header.'
    );
  }

  const headers = matrix[headerIdx].map((h) => h.toLowerCase().trim());
  const emailCol = headers.findIndex((h) => h.includes('email') || h === 'e-mail');
  const firstNameCol = headers.findIndex((h) => h === 'first name' || h === 'firstname');
  const lastNameCol = headers.findIndex((h) => h === 'last name' || h === 'lastname');
  const nameCol = headers.findIndex(
    (h) =>
      h === 'name' ||
      h === 'full name' ||
      h === 'participant' ||
      h === 'participant name' ||
      h === 'student name'
  );
  const durationCol = headers.findIndex(
    (h) => h.includes('duration') || h.includes('time in call') || h.includes('minutes')
  );
  const joinedCol = headers.findIndex(
    (h) => h.includes('joined') || h.includes('arrival') || h === 'join time'
  );

  // Build email lookup from enrolled students
  const studentByEmail = new Map<string, Profile>();
  enrolledStudents.forEach((s) => {
    if (s.email) {
      studentByEmail.set(s.email.trim().toLowerCase(), s);
    }
  });

  const parsedByEmail = new Map<string, ParsedMeetRow>();
  const invalidOrUnmatchedRows: UnmatchedMeetAttendanceRow[] = [];

  for (let i = headerIdx + 1; i < matrix.length; i++) {
    const row = matrix[i];
    if (!row || row.every((c) => !c)) continue;
    if (isInstructionOrCommentRow(row)) continue;

    const rawEmail = (emailCol >= 0 ? row[emailCol] : '')?.trim() || '';
    const first = firstNameCol >= 0 ? row[firstNameCol] : '';
    const last = lastNameCol >= 0 ? row[lastNameCol] : '';
    const combinedName = `${first} ${last}`.trim() || (nameCol >= 0 ? row[nameCol] : '') || 'Unknown';
    const durationLabel = durationCol >= 0 ? row[durationCol] || '' : '';
    const durationMinutes = parseDurationToMinutes(durationLabel);
    const joinedTimeLabel = joinedCol >= 0 ? row[joinedCol] || '' : '';

    if (!rawEmail || !EMAIL_REGEX.test(rawEmail)) {
      invalidOrUnmatchedRows.push({
        rowNumber: i + 1,
        email: rawEmail || '—',
        participantName: combinedName,
        durationMinutes,
        durationLabel,
        joinedTimeLabel,
        reason: rawEmail
          ? `Invalid email format ("${rawEmail}")`
          : 'Missing email address',
      });
      continue;
    }

    if (durationLabel && durationMinutes === null) {
      invalidOrUnmatchedRows.push({
        rowNumber: i + 1,
        email: rawEmail,
        participantName: combinedName,
        durationMinutes: null,
        durationLabel,
        joinedTimeLabel,
        reason: `Malformed duration "${durationLabel}" (expected e.g. '45 min' or '00:45:00')`,
      });
      continue;
    }

    const key = rawEmail.toLowerCase();
    const existing = parsedByEmail.get(key);
    if (!existing || (durationMinutes ?? 0) > (existing.durationMinutes ?? 0)) {
      parsedByEmail.set(key, {
        rowNumber: i + 1,
        email: rawEmail,
        participantName: combinedName,
        durationMinutes,
        durationLabel,
        joinedTimeLabel,
      });
    }
  }

  const matched: MatchedMeetAttendanceRow[] = [];
  const unmatched: UnmatchedMeetAttendanceRow[] = [...invalidOrUnmatchedRows];

  parsedByEmail.forEach((parsed, emailKey) => {
    const student = studentByEmail.get(emailKey);
    if (!student) {
      unmatched.push({
        ...parsed,
        reason: 'Email not matched to an enrolled student in this course',
      });
      return;
    }

    let suggestedStatus: AttendanceStatus = 'present';
    if (parsed.durationMinutes !== null && parsed.durationMinutes < 2) {
      suggestedStatus = 'absent';
    } else if (isArrivalLate(parsed.joinedTimeLabel, session)) {
      suggestedStatus = 'late';
    }

    matched.push({
      ...parsed,
      student,
      suggestedStatus,
    });
  });

  return {
    matched,
    unmatched,
    totalRows: parsedByEmail.size + invalidOrUnmatchedRows.length,
  };
}

export function parseMeetAttendanceCSVText(
  text: string,
  enrolledStudents: Profile[],
  session?: LiveSession | null
): MeetAttendanceParseResult {
  const cleanText = text.replace(/^\uFEFF/, '');
  const matrix = parseCsvMatrix(cleanText);
  return parseMeetAttendanceMatrix(matrix, enrolledStudents, session);
}

export function generateMeetAttendanceCSVTemplate(): string {
  const rows = [
    ['# FORMAT INSTRUCTIONS: Keep header row unchanged ("Email", "Participant Name", "Duration", "Time Joined"). Lines starting with # are ignored on upload.'],
    ['# Duration accepts "45 min", "1 hr 10 min", or "00:45:00". Replace sample emails below with enrolled student emails before saving.'],
    ['Email', 'Participant Name', 'Duration', 'Time Joined'],
    ['arjun.kumar@example.com', 'Arjun Kumar', '45 min', '10:00 AM'],
    ['priya.sharma@example.com', 'Priya Sharma', '50 min', '10:02 AM'],
  ];
  return rows
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\r\n');
}

export function downloadMeetAttendanceCSVTemplate(
  filename = 'TNV_Meet_Attendance_Template.csv'
): void {
  const csvContent = generateMeetAttendanceCSVTemplate();
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function downloadMeetAttendanceExcelTemplate(
  filename = 'TNV_Meet_Attendance_Template.xlsx'
): Promise<void> {
  const headers = ['Email', 'Participant Name', 'Duration', 'Time Joined'];
  const sampleRows = [
    ['arjun.kumar@example.com', 'Arjun Kumar', '45 min', '10:00 AM'],
    ['priya.sharma@example.com', 'Priya Sharma', '50 min', '10:02 AM'],
  ];
  const sheetData: SheetData = [
    [{ value: '# FORMAT INSTRUCTIONS: Keep header row below unchanged. Rows starting with # are ignored on upload.' }],
    [{ value: "# Duration accepts '45 min', '1 hr 10 min', or '00:45:00'. Replace sample emails with enrolled student emails." }],
    headers.map((h) => ({ value: h, fontWeight: 'bold' as const })),
    ...sampleRows.map((row) => row.map((cell) => ({ value: cell }))),
  ];
  await writeXlsxFile(sheetData, {
    sheet: 'Attendance',
    columns: [{ width: 32 }, { width: 24 }, { width: 16 }, { width: 16 }],
  }).toFile(filename);
}
