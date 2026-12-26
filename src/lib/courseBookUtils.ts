import type { Course, CourseBookModuleSummary, UserRole } from '../types/database';

export const MAX_COURSE_BOOK_SPREADS = 8;
export const RETURN_TO_STORAGE_KEY = 'tnv_auth_return_to';

function isCourseDraftOrArchived(
  course: { is_published?: boolean | null; status?: string | null } | null | undefined
): boolean {
  if (!course) return true;
  if (course.is_published !== true) return true;
  const normalizedStatus = String(course.status || '').trim().toLowerCase();
  return normalizedStatus === 'draft' || normalizedStatus === 'archived';
}

export interface CourseBookSelectionResult {
  allSorted: Course[];
  featuredCourses: Course[];
  hasMoreCourses: boolean;
}

export interface CourseBookEnrollAction {
  kind: 'login' | 'enroll' | 'dashboard';
  label: string;
  to: string;
}

function getCourseRecencyMs(course: Partial<Course>): number {
  const raw = course.published_at || course.created_at || '';
  if (!raw) return 0;
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Sorts published, non-draft, non-archived courses by:
 * 1) enrolled_count descending
 * 2) module count descending (published modules count)
 * 3) session/content count descending
 * 4) published_at/created_at newest first
 * Keeps courses with 0 enrollments and returns at most MAX_COURSE_BOOK_SPREADS (8).
 */
export function sortCoursesForBook(
  courses: readonly Course[],
  maxSpreads: number = MAX_COURSE_BOOK_SPREADS,
  modulesByCourse?: Record<string, readonly CourseBookModuleSummary[]>
): CourseBookSelectionResult {
  const publishedOnly = (courses || []).filter((c) => !isCourseDraftOrArchived(c));

  const getModuleCount = (c: Course): number => {
    const fromMap = modulesByCourse?.[c.id];
    if (Array.isArray(fromMap)) return fromMap.length;
    return Math.max(0, Number(c.modules_count ?? c.modules?.length ?? 0) || 0);
  };

  const getSessionCount = (c: Course): number => {
    const fromMap = modulesByCourse?.[c.id];
    if (Array.isArray(fromMap)) {
      return fromMap.reduce((sum, m) => sum + Math.max(0, Number(m.session_count ?? 0) || 0), 0);
    }
    return Math.max(0, Number(c.sessions_count ?? 0) || 0);
  };

  const allSorted = [...publishedOnly].sort((a, b) => {
    const countA = Math.max(0, Number(a.enrolled_count ?? 0) || 0);
    const countB = Math.max(0, Number(b.enrolled_count ?? 0) || 0);
    if (countB !== countA) {
      return countB - countA;
    }

    const modB = getModuleCount(b);
    const modA = getModuleCount(a);
    if (modB !== modA) {
      return modB - modA;
    }

    const sessB = getSessionCount(b);
    const sessA = getSessionCount(a);
    if (sessB !== sessA) {
      return sessB - sessA;
    }

    const timeA = getCourseRecencyMs(a);
    const timeB = getCourseRecencyMs(b);
    if (timeB !== timeA) {
      return timeB - timeA;
    }

    return String(a.title || '').localeCompare(String(b.title || ''));
  });

  const cap = Math.max(1, maxSpreads);
  const featuredCourses = allSorted.slice(0, cap);

  return {
    allSorted,
    featuredCourses,
    hasMoreCourses: allSorted.length > cap,
  };
}

export function truncateWords(text: string | null | undefined, maxWords: number = 60): string {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  const words = clean.split(' ');
  if (words.length <= maxWords) return clean;
  return `${words.slice(0, maxWords).join(' ')}...`;
}

export function formatCourseBookLevel(level?: string | null): string {
  const raw = String(level || '').trim().toLowerCase();
  if (!raw || raw === 'all_levels') return 'All Levels';
  if (raw === 'beginner') return 'Beginner';
  if (raw === 'intermediate') return 'Intermediate';
  if (raw === 'advanced') return 'Advanced';
  return raw.charAt(0).toUpperCase() + raw.slice(1).replace(/_/g, ' ');
}

/**
 * Uses what_you_will_learn if present; otherwise derives 3-5 concise bullets
 * from description sentences and published module titles. Returns [] when
 * nothing meaningful exists so UI can hide the section heading cleanly.
 */
export function deriveCourseOutcomes(
  course: Pick<Course, 'what_you_will_learn' | 'description'>,
  modules: readonly Pick<CourseBookModuleSummary, 'title'>[] = []
): string[] {
  const explicit = Array.isArray(course.what_you_will_learn)
    ? course.what_you_will_learn.map((item) => String(item || '').trim()).filter(Boolean)
    : [];

  if (explicit.length > 0) {
    return explicit.slice(0, 5);
  }

  const derived: string[] = [];
  const seen = new Set<string>();
  const pushUnique = (candidate: string) => {
    const clean = candidate.replace(/^[-•*\d.)\s]+/, '').replace(/\s+/g, ' ').trim();
    if (clean.length < 4) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    derived.push(clean);
  };

  for (const mod of modules) {
    if (derived.length >= 4) break;
    if (mod?.title) {
      pushUnique(`Master ${mod.title.trim()}`);
    }
  }

  const desc = String(course.description || '').trim();
  if (desc) {
    const segments = desc
      .split(/[\n.;!?]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 8);
    for (const seg of segments) {
      if (derived.length >= 5) break;
      pushUnique(truncateWords(seg, 14));
    }
  }

  return derived.slice(0, 5);
}

/**
 * Validates that a returnTo URL is a safe relative internal path and not an auth page.
 */
export function sanitizeReturnToPath(rawReturnTo?: string | null): string | null {
  if (!rawReturnTo || typeof rawReturnTo !== 'string') return null;
  const trimmed = rawReturnTo.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return null;
  const pathname = trimmed.split('?')[0].split('#')[0];
  if (
    pathname === '/login' ||
    pathname === '/register' ||
    pathname === '/auth/callback'
  ) {
    return null;
  }
  return trimmed;
}

/**
 * Resolves the Enroll / Open dashboard button behavior on the Course Book:
 * - Unauthenticated -> /login?returnTo=/student/courses/:id/enroll
 * - Admin / Super Admin / Master Admin -> Open dashboard (/admin/dashboard)
 * - Instructor -> Open dashboard (/instructor/dashboard)
 * - Logged-in student -> /student/courses/:id/enroll
 */
export function getCourseBookEnrollAction(
  courseId: string,
  auth: {
    isAuthenticated: boolean;
    role?: UserRole | string | null;
    email?: string | null;
  }
): CourseBookEnrollAction {
  const courseEnrollPath = `/student/courses/${courseId}/enroll`;

  if (!auth.isAuthenticated) {
    return {
      kind: 'login',
      label: 'Enroll',
      to: `/login?returnTo=${encodeURIComponent(courseEnrollPath)}`,
    };
  }

  const normalizedRole = String(auth.role || '').trim().toLowerCase();
  const normalizedEmail = String(auth.email || '').trim().toLowerCase();
  const isAdmin =
    normalizedRole === 'admin' ||
    normalizedRole === 'super_admin' ||
    normalizedRole === 'master_admin' ||
    normalizedEmail === 'masteradmin@gmail.com' ||
    normalizedEmail === 'materadmin@gmail.com';

  if (isAdmin) {
    return {
      kind: 'dashboard',
      label: 'Open dashboard',
      to: '/admin/dashboard',
    };
  }

  if (normalizedRole === 'instructor') {
    return {
      kind: 'dashboard',
      label: 'Open dashboard',
      to: '/instructor/dashboard',
    };
  }

  return {
    kind: 'enroll',
    label: 'Enroll',
    to: courseEnrollPath,
  };
}
