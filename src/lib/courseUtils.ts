export const DEFAULT_COURSE_CATEGORIES: readonly string[] = [
  'Cloud Computing',
  'AI & Machine Learning',
  'DevOps & Security',
  'Full-Stack Engineering',
  'Embedded Systems',
];

export const MAX_THUMBNAIL_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB
export const ALLOWED_THUMBNAIL_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'] as const;
export const ALLOWED_THUMBNAIL_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export function isCourseDraft(
  course: { is_published?: boolean | null; status?: string | null } | null | undefined
): boolean {
  if (!course) return true;
  if (!course.is_published) return true;
  return String(course.status || '').trim().toLowerCase() === 'draft';
}

/**
 * Formats an integer number of hours into days and hours:
 * - 6  -> "6 hours"
 * - 24 -> "1 day"
 * - 30 -> "1 day 6 hours"
 * - 48 -> "2 days"
 * - 55 -> "2 days 7 hours"
 */
export function formatDuration(hoursInput: number): string {
  if (!Number.isFinite(hoursInput) || !Number.isInteger(hoursInput) || hoursInput <= 0) {
    return '0 hours';
  }
  const days = Math.floor(hoursInput / 24);
  const remHours = hoursInput % 24;

  const parts: string[] = [];
  if (days > 0) {
    parts.push(`${days} ${days === 1 ? 'day' : 'days'}`);
  }
  if (remHours > 0) {
    parts.push(`${remHours} ${remHours === 1 ? 'hour' : 'hours'}`);
  }
  return parts.join(' ');
}

export function parseIntegerHoursInput(
  raw: string | number | null | undefined
): { valid: boolean; hours: number | null; error?: string } {
  const str = String(raw ?? '').trim();
  if (!str) {
    return { valid: false, hours: null, error: 'Duration in whole hours is required.' };
  }
  if (!/^\d+$/.test(str)) {
    return {
      valid: false,
      hours: null,
      error: 'Enter integer hours only (no decimals or text, e.g. 6, 24, 30).',
    };
  }
  const num = Number(str);
  if (!Number.isSafeInteger(num) || num <= 0) {
    return { valid: false, hours: null, error: 'Duration must be at least 1 hour.' };
  }
  return { valid: true, hours: num };
}

/**
 * Formats a course's duration consistently across cards, enrollment, and course pages.
 */
export function formatCourseDurationDisplay(
  course: { duration_hours?: number | null; duration?: string | null } | null | undefined,
  fallback = '—'
): string {
  if (!course) return fallback;
  const numericHours = Number(course.duration_hours);
  if (Number.isInteger(numericHours) && numericHours > 0) {
    return formatDuration(numericHours);
  }
  const text = String(course.duration ?? '').trim();
  if (!text) return fallback;
  if (/^\d+$/.test(text)) {
    const parsed = Number(text);
    if (parsed > 0) return formatDuration(parsed);
  }
  return text;
}

export function normalizeCategoryKey(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function findDuplicateCategory(
  existingCategories: readonly string[],
  candidate: string
): string | null {
  const candidateKey = normalizeCategoryKey(candidate);
  if (!candidateKey) return null;
  for (const cat of existingCategories) {
    if (normalizeCategoryKey(cat) === candidateKey) {
      return cat;
    }
  }
  return null;
}

export function validateThumbnailFile(file: {
  name: string;
  type?: string | null;
  size: number;
}): { valid: boolean; error?: string } {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const hasValidExt = (ALLOWED_THUMBNAIL_EXTENSIONS as readonly string[]).includes(ext);
  const mime = String(file.type || '').toLowerCase();
  const hasValidMime =
    !mime || (ALLOWED_THUMBNAIL_MIME_TYPES as readonly string[]).includes(mime);

  if (!hasValidExt || !hasValidMime) {
    return {
      valid: false,
      error: 'Invalid image format. Only JPG, PNG, and WEBP images are allowed.',
    };
  }
  if (file.size <= 0) {
    return { valid: false, error: 'Selected image file is empty.' };
  }
  if (file.size > MAX_THUMBNAIL_SIZE_BYTES) {
    return {
      valid: false,
      error: 'Image size exceeds the 2 MB limit. Please choose a smaller file.',
    };
  }
  return { valid: true };
}

export interface PublishValidationItem {
  key: string;
  step: 1 | 2 | 3 | 4 | 6;
  message: string;
}

export interface CoursePublishValidationResult {
  valid: boolean;
  fieldErrors: {
    title?: string;
    description?: string;
    category?: string;
    level?: string;
    duration?: string;
    instructorName?: string;
    price?: string;
    modules?: string;
    exam?: string;
  };
  missingItems: PublishValidationItem[];
}

export function validateCourseForPublish(input: {
  title: string;
  description: string;
  category: string;
  level: string;
  durationHoursInput: string;
  instructorName: string;
  isPaid: boolean;
  price: string;
  modules: Array<{ sessions: unknown[] }>;
  examTitle: string;
  examQuestionsCount: number;
}): CoursePublishValidationResult {
  const fieldErrors: CoursePublishValidationResult['fieldErrors'] = {};
  const missingItems: PublishValidationItem[] = [];

  if (!input.title.trim()) {
    fieldErrors.title = 'Course Name is required.';
    missingItems.push({ key: 'title', step: 1, message: 'Enter a Course Name (Step 1).' });
  }
  if (!input.description.trim()) {
    fieldErrors.description = 'Course Description is required.';
    missingItems.push({ key: 'description', step: 1, message: 'Enter a Course Description (Step 1).' });
  }
  if (!input.category.trim()) {
    fieldErrors.category = 'Category is required.';
    missingItems.push({ key: 'category', step: 1, message: 'Select or add a Category (Step 1).' });
  }
  if (!input.level.trim()) {
    fieldErrors.level = 'Target Level is required.';
    missingItems.push({ key: 'level', step: 1, message: 'Select a Target Level (Step 1).' });
  }

  const durCheck = parseIntegerHoursInput(input.durationHoursInput);
  if (!durCheck.valid) {
    fieldErrors.duration = durCheck.error;
    missingItems.push({
      key: 'duration',
      step: 1,
      message: durCheck.error || 'Enter a valid integer Course Duration in hours (Step 1).',
    });
  }

  if (!input.instructorName.trim()) {
    fieldErrors.instructorName = 'Instructor Name is required.';
    missingItems.push({ key: 'instructorName', step: 1, message: 'Enter an Instructor Name (Step 1).' });
  }

  const numericPrice = parseFloat(input.price) || 0;
  const isPaidCourse = input.isPaid || numericPrice > 0;
  if (input.isPaid && (!Number.isFinite(numericPrice) || numericPrice <= 0)) {
    fieldErrors.price = 'Paid course price must be greater than ₹0.';
    missingItems.push({ key: 'price', step: 1, message: 'Set a valid Paid Course Price > ₹0 (Step 1).' });
  }

  const totalSessions = (input.modules || []).reduce(
    (sum, m) => sum + (Array.isArray(m.sessions) ? m.sessions.length : 0),
    0
  );
  if (!input.modules || input.modules.length === 0) {
    fieldErrors.modules = 'Add at least 1 module before publishing.';
    missingItems.push({ key: 'modules', step: 2, message: 'Add at least 1 Module (Step 2).' });
  } else if (totalSessions === 0) {
    fieldErrors.modules = 'Add at least 1 session inside your modules before publishing.';
    missingItems.push({ key: 'sessions', step: 2, message: 'Add at least 1 Session inside a Module (Step 2).' });
  }

  if (isPaidCourse) {
    if (!input.examTitle.trim() || input.examQuestionsCount < 1) {
      fieldErrors.exam = 'Paid courses require an examination title and at least 1 question.';
      missingItems.push({
        key: 'exam',
        step: 3,
        message: 'Configure an Examination with a title and at least 1 question (Step 3).',
      });
    }
  } else if (input.examQuestionsCount > 0 && !input.examTitle.trim()) {
    fieldErrors.exam = 'Examination title is required when questions are added.';
    missingItems.push({
      key: 'exam',
      step: 3,
      message: 'Enter an Examination Title for your exam questions (Step 3).',
    });
  }

  return {
    valid: missingItems.length === 0,
    fieldErrors,
    missingItems,
  };
}
