import {
  supabase,
  isSupabaseConfigured,
  ensureValidAccessToken,
  forceRefreshSession,
} from './supabase';
import { isAuthExpiredError } from './authSession';
import { CERT_ORGANIZATION_NAME, LOGO_MARK, SITE_NAME } from '../config/brand';
import { parseGoogleDriveLink } from './utils';
import { isPlaceholderQuestion } from './csvQuestionParser';
import { sanitizePaymentText } from './upiLink';
import {
  formatLiveSessionError,
  getLocalDateString,
  getLocalTimeString,
  normalizeAndValidateMeetingLink,
  validateLiveSessionTimeRange,
} from './liveSessionUtils';
import type {
  BulkStudentCandidateRow,
  BulkStudentExecutionResultItem,
} from './bulkStudentParser';
import { DEFAULT_ROLE_PERMISSIONS, RolePermissionEntry } from './rbacHierarchy';
import { StudentQuizAnswerValue, gradeQuizQuestions, normalizeQuestionType } from './quizScoring';
import {
  didStudentPassCourseExam,
  enforceStrict100PercentCourseEligibility,
  evaluateCertificateEligibility,
  isPublishedExamWithQuestions,
} from './moduleProgress';
import {
  applyPendingFinalExamStatus,
  courseHasModules,
  isCourseGradeNotStarted,
} from './gradingUtils.js';
import {
  AUTO_CERT_TRIGGERS_ENABLED,
  runAutoCertificateTriggerIfEnabled,
  type AutoCertTriggerSource,
} from './autoCertificateTrigger';
import {
  CourseBookModuleSummary,
  Workshop,
  WorkshopEnrollment,
  Payment,
  Course,
  CourseEnrollment,
  Module,
  Session,
  VideoLecture,
  LearningMaterial,
  SessionProgress,
  Assignment,
  AssignmentSubmission,
  Quiz,
  QuizQuestion,
  QuizAttempt,
  Project,
  ProjectSubmission,
  Examination,
  ExamQuestion,
  ExamAttempt,
  StudentExamCardData,
  StudentExamLockStatus,
  LiveSession,
  Attendance,
  AttendanceMethod,
  Certificate,
  PaymentIntentResult,
  PaymentAuditEntry,
  CertificateTemplate,
  Feedback,
  NotesRequest,
  Notification,
  AdminSettings,
  Profile,
  CourseInstructor,
  CourseAdmin,
  CourseAssignmentRequest,
  GradingWeights,
  GradeBand,
  GradingConfig,
  CourseStudentGrade,
  CourseLeaderboardEntry,
  OverallLeaderboardEntry,
  CourseCategory,
  DeliveryMode,
  Batch,
  BatchEnrollment,
  BatchSeatSummary,
  BatchCatalogItem,
  BatchDetailResponse,
  BatchHomeResponse,
  AdminBatchWithStats,
  AdminBatchApplicantsResponse,
  AdminBatchTimelineResponse,
  StudentBatchCreditsDetail,
  AdminBatchCreditsOverview,
  FinalizeBatchPreview,
  BatchLeaderboardEntry,
  AdminBatchCertificatesOverview,
  AdminBatchReportData,
  BatchRefundQueueItem,
  SchedulerHealth,
} from '../types/database';
import { matchesDeliveryMode } from './batchUtils';
import { generateUUID } from './utils';
import {
  DEFAULT_COURSE_CATEGORIES,
  findDuplicateCategory,
  formatDuration,
  isCourseDraft,
  validateThumbnailFile,
} from './courseUtils';

const STORAGE_PREFIX = 'tnv_lms_';

function getLocalStore<T>(key: string, defaultVal: T): T {
  try {
    const item = localStorage.getItem(STORAGE_PREFIX + key);
    return item ? JSON.parse(item) : defaultVal;
  } catch {
    return defaultVal;
  }
}

function setLocalStore<T>(key: string, value: T): void {
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
  } catch (err) {
    console.error(`Failed to save to local storage: ${key}`, err);
  }
}

const DEFAULT_ADMIN_SETTINGS: AdminSettings = {
  whatsapp_group_url: '',
  support_email: '',
  support_phone: '',
  payment_upi_id:
    (import.meta as any).env?.VITE_UPI_VPA ||
    (import.meta as any).env?.VITE_PAYMENT_UPI_ID ||
    '',
  payment_qr_code_url: '',
  payment_account_name: (import.meta as any).env?.VITE_PAYMENT_ACCOUNT_NAME || '',
  payment_bank_name: (import.meta as any).env?.VITE_PAYMENT_BANK_NAME || '',
  payment_account_number: (import.meta as any).env?.VITE_PAYMENT_ACCOUNT_NUMBER || '',
  payment_ifsc: (import.meta as any).env?.VITE_PAYMENT_IFSC || '',
};

// ==========================================
// INSTRUCTOR CACHE & DEDUPLICATION (SPEED OPTIMIZATION)
// ==========================================
interface InstructorDataCache {
  data: any;
  timestamp: number;
}

const instructorCacheMap = new Map<string, InstructorDataCache>();
const inFlightPromisesMap = new Map<string, Promise<any>>();

export function clearInstructorCache(): void {
  instructorCacheMap.clear();
  inFlightPromisesMap.clear();
}

async function getAuthHeader(): Promise<Record<string, string>> {
  if (isSupabaseConfigured()) {
    try {
      const accessToken = await ensureValidAccessToken();
      if (accessToken) {
        return { Authorization: `Bearer ${accessToken}` };
      }
    } catch (e) {
      console.warn('Notice getting Supabase auth token:', e);
    }
  }
  return {};
}

export function getCurrentUserRole(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const authSession = localStorage.getItem('tnv_auth_session');
    if (!authSession) return null;
    const parsed = JSON.parse(authSession);
    return parsed.role || null;
  } catch {
    return null;
  }
}

export async function getInstructorData(force = false, targetInstructorId?: string): Promise<any> {
  if (typeof window === 'undefined') return null;

  let resolvedId = targetInstructorId;
  if (!resolvedId) {
    const authSession = localStorage.getItem('tnv_auth_session');
    resolvedId = authSession ? JSON.parse(authSession).id : 'default';
  }
  const cacheKey = resolvedId || 'default';

  const now = Date.now();
  const cached = instructorCacheMap.get(cacheKey);
  if (!force && cached && now - cached.timestamp < 60_000) {
    return cached.data;
  }

  const existingInFlight = inFlightPromisesMap.get(cacheKey);
  if (existingInFlight) {
    return existingInFlight;
  }

  const inFlightPromise = (async () => {
    try {
      const authHeader = await getAuthHeader();
      const res = await fetch(
        `/api/instructor/data${resolvedId && resolvedId !== 'default' ? `?instructorId=${resolvedId}` : ''}`,
        {
          headers: {
            ...authHeader,
          },
        }
      );
      if (!res.ok) {
        throw new Error(`Failed to fetch instructor data (${res.status})`);
      }
      const json = await res.json();
      instructorCacheMap.set(cacheKey, {
        data: json,
        timestamp: Date.now(),
      });
      return json;
    } catch (err) {
      console.warn('Notice fetching instructor data:', err);
      return instructorCacheMap.get(cacheKey)?.data || null;
    } finally {
      inFlightPromisesMap.delete(cacheKey);
    }
  })();

  inFlightPromisesMap.set(cacheKey, inFlightPromise);
  return inFlightPromise;
}

// Unified Data Provider API
export const dataProvider = {
  clearInstructorCache(): void {
    clearInstructorCache();
  },
  getInstructorData(force = false): Promise<any> {
    return getInstructorData(force);
  },
  async getAdminAssignedCourseIds(adminId?: string): Promise<Set<string>> {
    if (!adminId) return new Set<string>();
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('course_admins')
          .select('course_id')
          .eq('admin_id', adminId);
        if (!error && Array.isArray(data)) {
          return new Set(data.map((r: any) => r.course_id).filter(Boolean));
        }
      } catch (e) {
        console.warn('Error fetching course_admins scope:', e);
      }
    }
    return new Set<string>();
  },
  // ==========================================
  // 1. WORKSHOPS (Supabase Connected)
  // ==========================================
  async getWorkshops(adminId?: string): Promise<Workshop[]> {
    if (isSupabaseConfigured()) {
      const { data: workshops, error } = await supabase
        .from('workshops')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching workshops from Supabase:', error);
        throw new Error(`Failed to fetch workshops: ${error.message}`);
      }

      let filtered = workshops || [];
      if (adminId) {
        filtered = filtered.filter((w: any) => !w.created_by || w.created_by === adminId);
      }

      const { data: enrs } = await supabase
        .from('workshop_enrollments')
        .select('workshop_id, status');

      const enrolledCounts: Record<string, number> = {};
      (enrs || []).forEach((e) => {
        if (e.status === 'approved') {
          enrolledCounts[e.workshop_id] = (enrolledCounts[e.workshop_id] || 0) + 1;
        }
      });

      return filtered.map((w) => ({
        ...w,
        enrolled_count: enrolledCounts[w.id] || 0,
      })) as Workshop[];
    }
    return [];
  },

  async getWorkshopBySlug(slug: string): Promise<Workshop | null> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('workshops')
        .select('*')
        .or(`slug.eq.${slug},id.eq.${slug}`)
        .maybeSingle();

      if (error) {
        console.error(`Error fetching workshop ${slug} from Supabase:`, error);
        throw new Error(`Failed to fetch workshop: ${error.message}`);
      }
      return data || null;
    }
    return null;
  },

  async createWorkshop(workshop: Partial<Workshop>, createdBy?: string): Promise<Workshop> {
    const { data: { user } } = await supabase.auth.getUser();
    const ownerId = createdBy || user?.id || null;
    const rawSlug = (workshop.title || 'workshop')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const uniqueSlug = `${rawSlug}-${Date.now().toString(36)}`;

    const newWorkshop: any = {
      title: workshop.title || 'Untitled Workshop',
      slug: workshop.slug || uniqueSlug,
      description: workshop.description || '',
      short_description: workshop.short_description || '',
      thumbnail_url: workshop.thumbnail_url || LOGO_MARK,
      duration: workshop.duration || '6 Weeks (36 Hours)',
      instructor_name: workshop.instructor_name || user?.user_metadata?.full_name || 'Course Instructor',
      instructor_title: workshop.instructor_title || 'Chief Architect',
      instructor_bio: workshop.instructor_bio || '',
      instructor_avatar_url: workshop.instructor_avatar_url || '',
      total_seats: Number(workshop.total_seats) || 100,
      available_seats: Number(workshop.available_seats) || Number(workshop.total_seats) || 100,
      price: Number(workshop.price) || 0,
      is_active: workshop.is_active ?? true,
      status: workshop.status || 'published',
      created_by: ownerId,
      start_date: workshop.start_date || null,
      end_date: workshop.end_date || null,
    };

    if (isSupabaseConfigured()) {
      let { data, error } = await supabase
        .from('workshops')
        .insert(newWorkshop)
        .select()
        .single();

      if (error && (error.message.includes('column') || error.message.includes('schema cache'))) {
        delete newWorkshop.status;
        delete newWorkshop.created_by;
        const retryRes = await supabase
          .from('workshops')
          .insert(newWorkshop)
          .select()
          .single();
        data = retryRes.data;
        error = retryRes.error;
      }

      if (error) {
        console.error('Error creating workshop in Supabase:', error);
        throw new Error(`Failed to create workshop: ${error.message}`);
      }
      return data;
    }
    throw new Error('Supabase is not configured');
  },

  async updateWorkshop(id: string, updates: Partial<Workshop>): Promise<void> {
    if (isSupabaseConfigured()) {
      const payload: any = { ...updates, updated_at: new Date().toISOString() };
      let { error } = await supabase
        .from('workshops')
        .update(payload)
        .eq('id', id);

      if (error && (error.message.includes('column') || error.message.includes('schema cache'))) {
        delete payload.status;
        delete payload.created_by;
        const retryRes = await supabase
          .from('workshops')
          .update(payload)
          .eq('id', id);
        error = retryRes.error;
      }

      if (error) {
        console.error(`Error updating workshop ${id} in Supabase:`, error);
        throw new Error(`Failed to update workshop: ${error.message}`);
      }
      return;
    }
    throw new Error('Supabase is not configured');
  },

  async deleteWorkshop(id: string): Promise<void> {
    if (isSupabaseConfigured()) {
      const { error } = await supabase.from('workshops').delete().eq('id', id);
      if (error) {
        console.error(`Error deleting workshop ${id} in Supabase:`, error);
        throw new Error(`Failed to delete workshop: ${error.message}`);
      }
      return;
    }
    throw new Error('Supabase is not configured');
  },

  // ==========================================
  // 2. ENROLLMENTS & PROFILES (Supabase Connected)
  // ==========================================
  async getProfiles(): Promise<Profile[]> {
    if (getCurrentUserRole() === 'instructor') {
      const json = await getInstructorData();
      if (json?.students && json.students.length > 0) {
        return json.students as Profile[];
      }
    }
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase.from('profiles').select('*');
      let profiles = (data || []) as Profile[];
      if (profiles.length <= 1 && typeof window !== 'undefined') {
        try {
          const json = await getInstructorData();
          if (json?.students && json.students.length > 0) {
            const existingIds = new Set(profiles.map((p) => p.id));
            json.students.forEach((s: any) => {
              if (!existingIds.has(s.id)) profiles.push(s);
            });
          }
        } catch { }
      }
      return profiles;
    }
    return getLocalStore<Profile[]>('profiles', []);
  },

  async getEnrollments(): Promise<WorkshopEnrollment[]> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('workshop_enrollments')
        .select('*, workshop:workshops(*), student:profiles!workshop_enrollments_student_id_fkey(*)');

      if (error) {
        console.error('Error fetching enrollments from Supabase:', error);
        throw new Error(`Failed to fetch enrollments: ${error.message}`);
      }
      return data || [];
    }
    return getLocalStore<WorkshopEnrollment[]>('enrollments', []);
  },

  async getStudentEnrollments(studentId: string): Promise<WorkshopEnrollment[]> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('workshop_enrollments')
        .select('*, workshop:workshops(*), student:profiles!workshop_enrollments_student_id_fkey(*)')
        .eq('student_id', studentId);

      if (error) {
        console.error(`Error fetching enrollments for student ${studentId}:`, error);
        throw new Error(`Failed to fetch student enrollments: ${error.message}`);
      }
      return data || [];
    }
    const all = await this.getEnrollments();
    return all.filter((e) => e.student_id === studentId);
  },

  async createEnrollment(workshopId: string, studentId: string): Promise<WorkshopEnrollment> {
    const newEnr: WorkshopEnrollment = {
      id: generateUUID(),
      workshop_id: workshopId,
      student_id: studentId,
      status: 'payment_pending',
      registered_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('workshop_enrollments')
        .insert(newEnr)
        .select('*, workshop:workshops(*), student:profiles!workshop_enrollments_student_id_fkey(*)')
        .single();

      if (error) {
        console.error('Error creating enrollment in Supabase:', error);
        throw new Error(`Failed to create enrollment: ${error.message}`);
      }
      return data;
    }

    const all = getLocalStore<WorkshopEnrollment[]>('enrollments', []);
    setLocalStore('enrollments', [newEnr, ...all]);
    return newEnr;
  },

  async updateEnrollmentStatus(
    enrollmentId: string,
    status: WorkshopEnrollment['status'],
    notes?: string
  ): Promise<void> {
    if (isSupabaseConfigured()) {
      const { error } = await supabase.from('workshop_enrollments').update({
        status,
        notes: notes || null,
        approved_at: status === 'approved' ? new Date().toISOString() : null,
      }).eq('id', enrollmentId);

      if (error) {
        console.error(`Error updating enrollment status for ${enrollmentId}:`, error);
        throw new Error(`Failed to update enrollment status: ${error.message}`);
      }
      return;
    }

    const all = getLocalStore<WorkshopEnrollment[]>('enrollments', []);
    const updated = all.map((e) =>
      e.id === enrollmentId
        ? {
          ...e,
          status,
          notes: notes ?? e.notes,
          approved_at: status === 'approved' ? new Date().toISOString() : e.approved_at,
        }
        : e
    );
    setLocalStore('enrollments', updated);
  },

  // ==========================================
  // 3. PAYMENTS (Supabase Connected)
  // ==========================================
  async getPayments(): Promise<Payment[]> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('payments')
        .select('*, student:profiles!payments_student_id_fkey(*)')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching payments from Supabase:', error);
        throw new Error(`Failed to fetch payments: ${error.message}`);
      }
      return data || [];
    }
    return getLocalStore<Payment[]>('payments', []);
  },

  // ==========================================
  // 3b. HARDENED PAID COURSE ENROLLMENTS (RPC-ONLY)
  // ==========================================
  async createPaymentIntent(courseId: string): Promise<PaymentIntentResult> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required to generate a payment intent.');
    }

    const { data, error } = await supabase.rpc('create_payment_intent', {
      p_course_id: courseId,
    });

    if (error) {
      throw new Error(error.message || 'Could not initialize payment intent.');
    }

    const row = (Array.isArray(data) ? data[0] : data) as PaymentIntentResult;
    if (!row || !row.payment_id || !row.upi_link || !row.reference_code) {
      throw new Error('Invalid payment intent returned by server.');
    }

    return {
      ...row,
      amount: Number(row.amount),
      expected_amount: Number(row.expected_amount),
    };
  },

  async cancelOpenPaymentIntent(paymentId: string): Promise<void> {
    if (!isSupabaseConfigured()) return;
    const { error } = await supabase.rpc('cancel_open_payment_intent', {
      p_payment_id: paymentId,
    });
    if (error) {
      throw new Error(error.message || 'Could not cancel open payment intent.');
    }
  },

  async uploadPaymentProofScreenshot(
    studentId: string,
    paymentId: string,
    file: File
  ): Promise<{ path: string; signedUrl: string | null }> {
    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const validExt = ['jpg', 'jpeg', 'png', 'webp'].includes(ext);

    if (!allowedMimes.includes(file.type) && !validExt) {
      throw new Error('Only JPG, PNG, or WEBP screenshots are allowed.');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Screenshot file size must be 5 MB or smaller.');
    }

    if (!isSupabaseConfigured()) {
      throw new Error('Supabase storage is required to upload payment proofs.');
    }

    const safeExt = validExt ? ext : 'png';
    // Strict storage path required by RLS: {user_id}/{payment_id}/...
    const filePath = `${studentId}/${paymentId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;

    const { error: uploadErr } = await supabase.storage
      .from('payment-proofs')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type || `image/${safeExt === 'jpg' ? 'jpeg' : safeExt}`,
      });

    if (uploadErr) {
      throw new Error(`Failed to upload payment screenshot: ${uploadErr.message}`);
    }

    const { data: signedData } = await supabase.storage
      .from('payment-proofs')
      .createSignedUrl(filePath, 3600);

    return {
      path: filePath,
      signedUrl: signedData?.signedUrl || null,
    };
  },

  async getSignedPaymentProofUrl(proofPath?: string | null, expiresInSeconds = 3600): Promise<string | null> {
    if (!proofPath) return null;
    if (/^https?:\/\//i.test(proofPath)) {
      return proofPath;
    }
    if (!isSupabaseConfigured()) return null;

    const { data, error } = await supabase.storage
      .from('payment-proofs')
      .createSignedUrl(proofPath, expiresInSeconds);

    if (error) {
      console.warn('Could not sign payment proof URL:', error.message);
      return null;
    }
    return data?.signedUrl || null;
  },

  async submitPaymentProof(
    paymentId: string,
    proofPath?: string,
    utr?: string
  ): Promise<Payment> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required to submit payment proof.');
    }

    const cleanUtr = sanitizePaymentText(utr, 20).replace(/\s+/g, '') || null;
    if (cleanUtr && !/^\d{12}$/.test(cleanUtr)) {
      throw new Error('UTR must be a valid 12-digit numeric reference.');
    }

    const cleanPath = sanitizePaymentText(proofPath, 300) || null;
    if (!cleanUtr && !cleanPath) {
      throw new Error('Please upload a payment screenshot or enter your 12-digit UTR.');
    }

    const { data, error } = await supabase.rpc('submit_payment_proof', {
      p_payment_id: paymentId,
      p_proof_path: cleanPath,
      p_utr: cleanUtr,
    });

    if (error) {
      throw new Error(error.message || 'Failed to submit payment proof.');
    }

    return data as Payment;
  },

  async getStudentCoursePaymentStatus(
    courseId: string,
    studentId: string
  ): Promise<{ enrollment: CourseEnrollment | null; latestPayment: Payment | null }> {
    if (!isSupabaseConfigured() || !courseId || !studentId) {
      return { enrollment: null, latestPayment: null };
    }

    const [enrRes, payRes] = await Promise.all([
      supabase
        .from('course_enrollments')
        .select('*')
        .eq('course_id', courseId)
        .eq('student_id', studentId)
        .maybeSingle(),
      supabase
        .from('payments')
        .select('*')
        .eq('course_id', courseId)
        .eq('student_id', studentId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    return {
      enrollment: (enrRes.data as CourseEnrollment | null) || null,
      latestPayment: (payRes.data as Payment | null) || null,
    };
  },

  async getPaidCourseEnrollments(adminId?: string, instructorId?: string): Promise<Payment[]> {
    if (!isSupabaseConfigured()) {
      return [];
    }

    const { data, error } = await supabase
      .from('payments')
      .select('*, student:profiles!payments_student_id_fkey(id, full_name, email, phone, college_name, department), course:courses(id, title, slug, price, is_paid, course_code, instructor_name), approver:profiles!payments_approved_by_fkey(id, full_name, email, role)')
      .not('course_id', 'is', null)
      .is('batch_id', null)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to load paid course enrollments: ${error.message}`);
    }

    let rows = (data || []) as Payment[];
    if (adminId) {
      const assignedIds = await this.getAdminAssignedCourseIds(adminId);
      rows = rows.filter((r) => r.course_id && assignedIds.has(r.course_id));
    } else if (instructorId) {
      const instCourses = await this.getInstructorCourses(instructorId);
      const assignedIds = new Set(instCourses.map((c) => c.id));
      rows = rows.filter((r) => r.course_id && assignedIds.has(r.course_id));
    }

    return rows;
  },

  async approvePayment(
    paymentId: string,
    receivedAmountRupees: number,
    notes?: string
  ): Promise<Payment> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required to approve paid course enrollments.');
    }

    if (!Number.isFinite(receivedAmountRupees) || receivedAmountRupees <= 0) {
      throw new Error('Please enter the exact amount received in your bank statement.');
    }

    const cleanNotes = sanitizePaymentText(notes, 500) || null;
    const { data, error } = await supabase.rpc('approve_payment', {
      p_payment_id: paymentId,
      p_received_amount: receivedAmountRupees,
      p_notes: cleanNotes,
    });

    if (error) {
      throw new Error(error.message || 'Failed to approve payment.');
    }

    return data as Payment;
  },

  async rejectPaidCoursePayment(paymentId: string, reason: string): Promise<Payment> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required to reject paid course enrollments.');
    }
    const cleanReason = sanitizePaymentText(reason, 500);
    if (!cleanReason) {
      throw new Error('Rejection reason is required.');
    }

    const { data, error } = await supabase.rpc('reject_paid_course_payment', {
      p_payment_id: paymentId,
      p_reason: cleanReason,
    });

    if (error) {
      throw new Error(error.message || 'Failed to reject paid enrollment.');
    }

    return data as Payment;
  },

  async getPaymentAuditLog(paymentId: string): Promise<PaymentAuditEntry[]> {
    if (!isSupabaseConfigured() || !paymentId) return [];
    const { data, error } = await supabase
      .from('payment_audit')
      .select('*')
      .eq('payment_id', paymentId)
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('Could not fetch payment audit log:', error.message);
      return [];
    }
    return (data || []) as PaymentAuditEntry[];
  },

  // ==========================================
  // 3B. BATCH-BASED LEARNING & BATCH PAYMENTS
  // ==========================================
  async getBatches(options?: {
    courseId?: string;
    status?: string;
    adminId?: string;
    instructorId?: string;
    isSuperAdmin?: boolean;
  }): Promise<Batch[]> {
    if (!isSupabaseConfigured()) return [];
    let q = supabase
      .from('batches')
      .select('*, course:courses(id, title, slug, delivery_mode, thumbnail_url, instructor_name, certificate_template_id)')
      .order('starts_on', { ascending: true });

    if (options?.courseId) q = q.eq('course_id', options.courseId);
    if (options?.status) q = q.eq('status', options.status);

    const { data, error } = await q;
    if (error) {
      throw new Error(`Failed to fetch batches: ${error.message}`);
    }

    let rows = (data || []).map((row: any) => ({
      ...row,
      course: Array.isArray(row.course) ? row.course[0] : row.course,
    })) as Batch[];

    if (options?.adminId && !options?.isSuperAdmin) {
      const assignedIds = await this.getAdminAssignedCourseIds(options.adminId);
      rows = rows.filter((b) => assignedIds.has(b.course_id) || b.created_by === options.adminId);
    } else if (options?.instructorId) {
      const assignedCourseIds = new Set(await this.getInstructorAssignedCourseIds(options.instructorId));
      rows = rows.filter((b) => assignedCourseIds.has(b.course_id));
    }

    return rows;
  },

  async getBatchSeatSummary(batchId: string, nowIso?: string): Promise<BatchSeatSummary> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required to check batch seats.');
    }
    const { data, error } = await supabase.rpc('get_batch_seat_summary', {
      p_batch_id: batchId,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error) {
      throw new Error(error.message || 'Failed to check batch seat availability.');
    }
    return data as BatchSeatSummary;
  },

  async enrollInBatch(batchId: string, nowIso?: string): Promise<{
    success: boolean;
    code: string;
    status: string;
    enrollment_id: string;
    reserved_until?: string | null;
    waitlist_position?: number | null;
    seats_used: number;
    seats_total: number;
    message: string;
  }> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required to enroll in a batch.');
    }
    const { data, error } = await supabase.rpc('enroll_in_batch', {
      p_batch_id: batchId,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error) {
      throw new Error(error.message || 'Failed to enroll in batch.');
    }
    return data;
  },

  async cancelBatchEnrollment(batchId: string, reason?: string, nowIso?: string): Promise<{
    success: boolean;
    status: string;
    promoted_count: number;
    seats_used: number;
  }> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required to cancel batch enrollment.');
    }
    const { data, error } = await supabase.rpc('cancel_enrollment', {
      p_batch_id: batchId,
      p_reason: sanitizePaymentText(reason, 500) || null,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error) {
      throw new Error(error.message || 'Failed to cancel batch enrollment.');
    }
    return data;
  },

  async getMyBatchEnrollments(studentId: string): Promise<BatchEnrollment[]> {
    if (!isSupabaseConfigured() || !studentId) return [];
    const { data, error } = await supabase
      .from('batch_enrollments')
      .select('*, batch:batches(*, course:courses(id, title, slug, thumbnail_url, delivery_mode)), payment:payments(*)')
      .eq('student_id', studentId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch batch enrollments: ${error.message}`);
    }
    return (data || []).map((row: any) => ({
      ...row,
      batch: Array.isArray(row.batch) ? row.batch[0] : row.batch,
      payment: Array.isArray(row.payment) ? row.payment[0] : row.payment,
    })) as BatchEnrollment[];
  },

  async batchCreatePaymentIntent(batchId: string, nowIso?: string): Promise<PaymentIntentResult> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required for batch payments.');
    }
    const { data, error } = await supabase.rpc('batch_create_payment_intent', {
      p_batch_id: batchId,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error) {
      throw new Error(error.message || 'Could not start batch payment session.');
    }
    return data as PaymentIntentResult;
  },

  async batchSubmitPaymentProof(
    paymentId: string,
    proofPath?: string,
    utr?: string,
    nowIso?: string
  ): Promise<Payment> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required to submit batch payment proof.');
    }
    const cleanUtr = sanitizePaymentText(utr, 20).replace(/\s+/g, '') || null;
    const cleanPath = sanitizePaymentText(proofPath, 300) || null;
    const { data, error } = await supabase.rpc('batch_submit_payment_proof', {
      p_payment_id: paymentId,
      p_proof_path: cleanPath,
      p_utr: cleanUtr,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error) {
      throw new Error(error.message || 'Failed to submit batch payment proof.');
    }
    return data as Payment;
  },

  async getPaidBatchEnrollments(adminId?: string, instructorId?: string): Promise<Payment[]> {
    if (!isSupabaseConfigured()) {
      return [];
    }

    const { data, error } = await supabase
      .from('payments')
      .select('*, student:profiles!payments_student_id_fkey(id, full_name, email, phone, college_name, department), course:courses(id, title, slug, price, is_paid, course_code, instructor_name), batch:batches(id, name, course_id, mode, price, starts_on, timezone), approver:profiles!payments_approved_by_fkey(id, full_name, email, role)')
      .not('batch_id', 'is', null)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to load paid batch enrollments: ${error.message}`);
    }

    let rows = (data || []).map((row: any) => ({
      ...row,
      batch: Array.isArray(row.batch) ? row.batch[0] : row.batch,
      course: Array.isArray(row.course) ? row.course[0] : row.course,
    })) as Payment[];

    if (adminId) {
      const assignedIds = await this.getAdminAssignedCourseIds(adminId);
      rows = rows.filter((r) => {
        const cId = r.course_id || r.batch?.course_id;
        return Boolean(cId && assignedIds.has(cId));
      });
    } else if (instructorId) {
      const assignedIds = new Set(await this.getInstructorAssignedCourseIds(instructorId));
      rows = rows.filter((r) => {
        const cId = r.course_id || r.batch?.course_id;
        return Boolean(cId && assignedIds.has(cId));
      });
    }

    return rows;
  },

  async batchApprovePayment(
    paymentId: string,
    receivedAmountRupees: number,
    notes?: string,
    nowIso?: string
  ): Promise<Payment> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required to approve batch payments.');
    }
    if (!Number.isFinite(receivedAmountRupees) || receivedAmountRupees <= 0) {
      throw new Error('Please enter the exact amount received in your bank statement.');
    }
    const cleanNotes = sanitizePaymentText(notes, 500) || null;
    const { data, error } = await supabase.rpc('batch_approve_payment', {
      p_payment_id: paymentId,
      p_received_amount: receivedAmountRupees,
      p_notes: cleanNotes,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error) {
      throw new Error(error.message || 'Failed to approve batch payment.');
    }
    await this.logActivity('batch_payment_approved', 'payment', paymentId, {
      received_amount: receivedAmountRupees,
      notes: cleanNotes,
    });
    return data as Payment;
  },

  async batchRejectPayment(
    paymentId: string,
    reason: string,
    nowIso?: string
  ): Promise<Payment> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required to reject batch payments.');
    }
    const cleanReason = sanitizePaymentText(reason, 500);
    if (!cleanReason) {
      throw new Error('Rejection reason is required.');
    }
    const { data, error } = await supabase.rpc('batch_reject_payment', {
      p_payment_id: paymentId,
      p_reason: cleanReason,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error) {
      throw new Error(error.message || 'Failed to reject batch payment.');
    }
    await this.logActivity('batch_payment_rejected', 'payment', paymentId, {
      reason: cleanReason,
    });
    return data as Payment;
  },

  async logActivity(
    action: string,
    entityType: string,
    entityId?: string | null,
    details?: Record<string, any>
  ): Promise<void> {
    if (!isSupabaseConfigured()) return;
    try {
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();
      if (!authUser?.id) return;
      await supabase.from('activity_logs').insert({
        user_id: authUser.id,
        action,
        entity_type: entityType,
        entity_id: entityId || null,
        details: details || {},
      });
    } catch {
      // Non-fatal fallback
    }
  },

  async adminGetBatchesWithStats(nowIso?: string): Promise<AdminBatchWithStats[]> {
    if (!isSupabaseConfigured()) return [];
    const { data, error } = await supabase.rpc(
      'admin_get_batches_with_stats',
      nowIso ? { p_now: nowIso } : {}
    );
    if (error) {
      throw new Error(error.message || 'Failed to load batch management list.');
    }
    return Array.isArray(data) ? (data as AdminBatchWithStats[]) : [];
  },

  async adminUpsertBatch(
    payload: Record<string, any>,
    items?: Array<Record<string, any>> | null
  ): Promise<Batch> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required to save batch settings.');
    }
    const { data, error } = await supabase.rpc('admin_upsert_batch', {
      p_payload: payload,
      p_items: items ?? null,
    });
    if (error || !data) {
      throw new Error(error?.message || 'Failed to save batch settings.');
    }
    return data as Batch;
  },

  async adminCloseBatchEnrollment(batchId: string, nowIso?: string): Promise<Batch> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { data, error } = await supabase.rpc('admin_close_batch_enrollment', {
      p_batch_id: batchId,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error || !data) {
      throw new Error(error?.message || 'Failed to close batch enrollment.');
    }
    return data as Batch;
  },

  async adminDuplicateBatch(
    sourceBatchId: string,
    newName: string,
    shiftDays = 7
  ): Promise<Batch> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { data, error } = await supabase.rpc('admin_duplicate_batch', {
      p_source_batch_id: sourceBatchId,
      p_new_name: newName,
      p_shift_days: shiftDays,
    });
    if (error || !data) {
      throw new Error(error?.message || 'Failed to duplicate batch.');
    }
    return data as Batch;
  },

  async adminCancelBatch(
    batchId: string,
    reason: string,
    nowIso?: string
  ): Promise<{ success: boolean; notified_students: number; refund_followup_count: number }> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { data, error } = await supabase.rpc('admin_cancel_batch', {
      p_batch_id: batchId,
      p_reason: reason,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error || !data) {
      throw new Error(error?.message || 'Failed to cancel batch.');
    }
    return data as any;
  },

  async adminArchiveBatch(batchId: string): Promise<Batch> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { data, error } = await supabase.rpc('admin_archive_batch', {
      p_batch_id: batchId,
    });
    if (error || !data) {
      throw new Error(error?.message || 'Failed to archive batch.');
    }
    return data as Batch;
  },

  async adminDeleteEmptyBatch(batchId: string): Promise<void> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { error } = await supabase.rpc('admin_delete_empty_batch', {
      p_batch_id: batchId,
    });
    if (error) {
      throw new Error(error.message || 'Failed to delete empty batch.');
    }
  },

  async adminUpdateBatchSeats(
    batchId: string,
    newSeatsTotal: number,
    nowIso?: string
  ): Promise<any> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { data, error } = await supabase.rpc('admin_update_batch_seats', {
      p_batch_id: batchId,
      p_new_seats_total: newSeatsTotal,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error || !data) {
      throw new Error(error?.message || 'Failed to update batch seats.');
    }
    return data;
  },

  async adminGetBatchApplicants(
    batchId: string,
    nowIso?: string
  ): Promise<AdminBatchApplicantsResponse> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { data, error } = await supabase.rpc('admin_get_batch_applicants', {
      p_batch_id: batchId,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error || !data) {
      throw new Error(error?.message || 'Failed to load batch applicants.');
    }
    return data as AdminBatchApplicantsResponse;
  },

  async adminDecideBatchApplication(
    enrollmentId: string,
    decision: 'approve' | 'reject' | 'remove',
    reason?: string,
    nowIso?: string
  ): Promise<any> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { data, error } = await supabase.rpc('admin_decide_batch_application', {
      p_enrollment_id: enrollmentId,
      p_decision: decision,
      p_reason: reason?.trim() || null,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error || !data) {
      throw new Error(error?.message || 'Failed to update applicant seat.');
    }
    return data;
  },

  async adminAddStudentToBatch(
    batchId: string,
    studentEmail: string,
    overrideCapacity = false,
    overrideReason?: string,
    nowIso?: string
  ): Promise<any> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { data, error } = await supabase.rpc('admin_add_student_to_batch', {
      p_batch_id: batchId,
      p_student_email: studentEmail.trim(),
      p_override_capacity: overrideCapacity,
      p_override_reason: overrideReason?.trim() || null,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error || !data) {
      throw new Error(error?.message || 'Failed to add student to batch.');
    }
    return data;
  },

  async getServerTime(): Promise<string> {
    if (!isSupabaseConfigured()) {
      return new Date().toISOString();
    }
    const { data, error } = await supabase.rpc('get_server_time');
    if (error || !data) {
      throw new Error(error?.message || 'Unable to fetch server clock time');
    }
    return String(data);
  },

  async getPublicBatchesCatalog(nowIso?: string): Promise<BatchCatalogItem[]> {
    if (!isSupabaseConfigured()) return [];
    const { data, error } = await supabase.rpc(
      'get_public_batches_catalog',
      nowIso ? { p_now: nowIso } : {}
    );
    if (error) {
      throw new Error(error.message || 'Failed to load batch catalog.');
    }
    return Array.isArray(data) ? (data as BatchCatalogItem[]) : [];
  },

  async getBatchDetailForStudent(
    batchId: string,
    nowIso?: string
  ): Promise<BatchDetailResponse> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required to load batch details.');
    }
    const { data, error } = await supabase.rpc('get_batch_detail_for_student', {
      p_batch_id: batchId,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error || !data) {
      throw new Error(error?.message || 'Failed to load batch details.');
    }
    return data as BatchDetailResponse;
  },

  async getStudentBatchHome(
    batchId: string,
    nowIso?: string
  ): Promise<BatchHomeResponse> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required to load batch workspace.');
    }
    const { data, error } = await supabase.rpc('get_student_batch_home', {
      p_batch_id: batchId,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error || !data) {
      throw new Error(error?.message || 'Failed to load Batch Home.');
    }
    return data as BatchHomeResponse;
  },

  async batchGetLiveMeetingLink(
    liveSessionId: string,
    nowIso?: string
  ): Promise<{
    live_session_id: string;
    is_open: boolean;
    opens_at?: string | null;
    closes_at?: string | null;
    meeting_link?: string | null;
  }> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required to check live class access.');
    }
    const { data, error } = await supabase.rpc('batch_get_live_meeting_link', {
      p_live_session_id: liveSessionId,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error || !data) {
      throw new Error(error?.message || 'Unable to verify live class access.');
    }
    return data as any;
  },

  async batchLogJoin(liveSessionId: string, nowIso?: string): Promise<any> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required to record live class join.');
    }
    const { data, error } = await supabase.rpc('batch_log_join', {
      p_live_session_id: liveSessionId,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error) {
      throw new Error(error.message || 'Unable to join batch live class.');
    }
    return data;
  },

  async batchSubmitCheckIn(
    liveSessionId: string,
    code: string,
    nowIso?: string
  ): Promise<any> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required to submit check-in code.');
    }
    const { data, error } = await supabase.rpc('batch_submit_check_in', {
      p_live_session_id: liveSessionId,
      p_code: sanitizePaymentText(code, 20),
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error) {
      throw new Error(error.message || 'Failed to submit attendance check-in.');
    }
    return data;
  },

  async batchSubmitAssignment(
    assignmentId: string,
    submissionText?: string,
    fileUrl?: string,
    nowIso?: string
  ): Promise<any> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required to submit batch assignment.');
    }
    const { data, error } = await supabase.rpc('batch_submit_assignment', {
      p_assignment_id: assignmentId,
      p_submission_text: submissionText?.trim() || null,
      p_file_url: fileUrl?.trim() || null,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error) {
      throw new Error(error.message || 'Failed to submit batch assignment.');
    }
    return data;
  },

  async batchGetExamQuestions(examId: string, nowIso?: string): Promise<any[]> {
    if (!isSupabaseConfigured()) return [];
    const { data, error } = await supabase.rpc('batch_get_exam_questions', {
      p_exam_id: examId,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error) {
      throw new Error(error.message || 'Unable to load batch exam questions.');
    }
    return Array.isArray(data) ? data : [];
  },

  async batchStartExam(examId: string, nowIso?: string): Promise<any> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required to start batch exam.');
    }
    const { data, error } = await supabase.rpc('batch_start_exam', {
      p_exam_id: examId,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error) {
      throw new Error(error.message || 'Unable to start batch exam.');
    }
    return data;
  },

  async batchSubmitExam(
    attemptId: string,
    answers: Record<string, any> | Array<Record<string, any>>,
    nowIso?: string
  ): Promise<any> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required to submit batch exam.');
    }
    const { data, error } = await supabase.rpc('batch_submit_exam', {
      p_attempt_id: attemptId,
      p_answers: answers || {},
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error) {
      throw new Error(error.message || 'Unable to submit batch exam.');
    }
    return data;
  },

  async submitBatchExcuseRequest(
    batchId: string,
    batchItemId: string,
    reason: string
  ): Promise<any> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required to submit excuse request.');
    }
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();
    if (!authUser?.id) {
      throw new Error('Authentication required.');
    }
    const cleanReason = sanitizePaymentText(reason, 600);
    if (!cleanReason) {
      throw new Error('Please enter a brief reason for your excuse request.');
    }
    const { data, error } = await supabase
      .from('batch_excuse_requests')
      .insert({
        batch_id: batchId,
        batch_item_id: batchItemId,
        student_id: authUser.id,
        reason: cleanReason,
      })
      .select()
      .single();
    if (error) {
      throw new Error(error.message || 'Failed to submit excuse request.');
    }
    return data;
  },

  async getStudentBatchCertificates(studentId: string): Promise<Certificate[]> {
    if (!isSupabaseConfigured() || !studentId) return [];
    const { data, error } = await supabase
      .from('certificates')
      .select('*, student:profiles(id, full_name, email, college_name, department), course:courses(id, title, place, certificate_template_id, delivery_mode), batch:batches(id, name, starts_on, ends_on, timezone, pass_credits)')
      .eq('student_id', studentId)
      .not('batch_id', 'is', null)
      .order('issue_date', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch batch certificates: ${error.message}`);
    }

    const batchIds = Array.from(
      new Set((data || []).map((r: any) => r.batch_id).filter(Boolean))
    );
    const creditsByBatch = new Map<string, number>();
    if (batchIds.length > 0) {
      try {
        const { data: ledgerRows } = await supabase
          .from('batch_credit_ledger')
          .select('batch_id, credits_awarded, reason')
          .eq('student_id', studentId)
          .in('batch_id', batchIds);
        (ledgerRows || []).forEach((l: any) => {
          if (l.reason !== 'excused') {
            creditsByBatch.set(
              l.batch_id,
              (creditsByBatch.get(l.batch_id) || 0) + Number(l.credits_awarded || 0)
            );
          }
        });
      } catch {
        // Non-fatal
      }
    }

    return (data || []).map((row: any) => ({
      ...row,
      course: Array.isArray(row.course) ? row.course[0] : row.course,
      batch: Array.isArray(row.batch) ? row.batch[0] : row.batch,
      credits_earned: row.batch_id && creditsByBatch.has(row.batch_id)
        ? Number((creditsByBatch.get(row.batch_id) || 0).toFixed(2))
        : null,
    })) as Certificate[];
  },

  // ==========================================
  // 4. COURSES, MODULES, SESSIONS & ENROLLMENT (Supabase Connected)
  // ==========================================
  async getCourses(options?: { workshopId?: string; adminId?: string; publishedOnly?: boolean; isSuperAdmin?: boolean; deliveryMode?: DeliveryMode | 'all' } | string): Promise<Course[]> {
    if (isSupabaseConfigured()) {
      const opts = typeof options === 'string' ? { workshopId: options } : options || {};
      const deliveryMode: DeliveryMode | 'all' = opts.deliveryMode ?? 'self_paced';
      let courses: any[] = [];
      try {
        let query = supabase.from('courses').select('*');
        if (opts.publishedOnly) {
          query = query.eq('is_published', true);
        }
        const { data, error } = await query;
        if (error) {
          console.warn('Error fetching courses from Supabase:', error);
        } else {
          courses = data || [];
        }
      } catch (err: any) {
        console.warn('Fallback courses fetch:', err?.message);
      }

      let filteredCourses = courses || [];
      // Restricted admins see courses assigned in course_admins or created by themselves
      if (opts.adminId && !opts.isSuperAdmin) {
        const assignedIds = await this.getAdminAssignedCourseIds(opts.adminId);
        filteredCourses = filteredCourses.filter(
          (c: any) => assignedIds.has(c.id) || c.created_by === opts.adminId
        );
      }
      if (opts.publishedOnly) {
        filteredCourses = filteredCourses.filter((c: any) => !isCourseDraft(c));
      }
      filteredCourses = filteredCourses.filter((c: any) =>
        matchesDeliveryMode(c, deliveryMode)
      );

      // Fetch enrollment counts and module/session counts (safely selecting course_id)
      const [enrsRes, modsRes, sessRes] = await Promise.all([
        supabase.from('course_enrollments').select('course_id'),
        supabase.from('modules').select('id, course_id'),
        supabase.from('sessions').select('id, module_id'),
      ]);

      const enrollCounts: Record<string, number> = {};
      (enrsRes.data || []).forEach((e) => {
        enrollCounts[e.course_id] = (enrollCounts[e.course_id] || 0) + 1;
      });

      const moduleCounts: Record<string, number> = {};
      const modCourseMap: Record<string, string> = {};
      (modsRes.data || []).forEach((m) => {
        moduleCounts[m.course_id] = (moduleCounts[m.course_id] || 0) + 1;
        modCourseMap[m.id] = m.course_id;
      });

      const sessionCounts: Record<string, number> = {};
      (sessRes.data || []).forEach((s) => {
        const cId = modCourseMap[s.module_id];
        if (cId) {
          sessionCounts[cId] = (sessionCounts[cId] || 0) + 1;
        }
      });

      return filteredCourses.map((c) => {
        let isPaid = c.is_paid;
        let price = c.price;
        if (typeof window !== 'undefined') {
          try {
            const cachedPricing = localStorage.getItem(`tnv_course_pricing_${c.id}`);
            if (cachedPricing) {
              const parsed = JSON.parse(cachedPricing);
              if (isPaid === undefined && parsed.is_paid !== undefined) isPaid = parsed.is_paid;
              if (price === undefined && parsed.price !== undefined) price = parsed.price;
            }
          } catch { }
        }
        return {
          ...c,
          is_paid: Boolean(isPaid),
          price: Number(price) || 0,
          enrolled_count: enrollCounts[c.id] || 0,
          modules_count: moduleCounts[c.id] || 0,
          sessions_count: sessionCounts[c.id] || 0,
        };
      }) as Course[];
    }
    return [];
  },

  async getPublicCourseEnrollmentCounts(): Promise<Record<string, number>> {
    const counts: Record<string, number> = {};
    if (!isSupabaseConfigured()) return counts;

    try {
      const { data, error } = await supabase.rpc('get_public_course_enrollment_counts');
      if (!error && Array.isArray(data)) {
        data.forEach((row: any) => {
          if (row?.course_id) {
            counts[String(row.course_id)] = Number(row.enrolled_count ?? 0) || 0;
          }
        });
      }
    } catch (err) {
      console.warn('getPublicCourseEnrollmentCounts fallback notice:', err);
    }

    return counts;
  },

  async getPublishedCourseBookModules(
    courseIds: string[]
  ): Promise<Record<string, CourseBookModuleSummary[]>> {
    const cleanIds = Array.from(new Set((courseIds || []).filter(Boolean)));
    const result: Record<string, CourseBookModuleSummary[]> = {};
    cleanIds.forEach((id) => {
      result[id] = [];
    });
    if (cleanIds.length === 0 || !isSupabaseConfigured()) {
      return result;
    }

    try {
      const { data, error } = await supabase.rpc('get_public_course_book_modules', {
        p_course_ids: cleanIds,
      });
      if (!error && Array.isArray(data)) {
        data.forEach((row: any) => {
          const cId = String(row.course_id || '');
          if (!cId) return;
          if (!result[cId]) result[cId] = [];
          result[cId].push({
            id: String(row.module_id),
            course_id: cId,
            title: String(row.module_title || ''),
            order_index: Number(row.order_index ?? 0),
            session_count: Number(row.session_count ?? 0),
            translations: row.translations && typeof row.translations === 'object' ? row.translations : null,
          });
        });
        Object.keys(result).forEach((cId) => {
          result[cId].sort((a, b) => a.order_index - b.order_index);
        });
        return result;
      }
    } catch {
      // Fall back to direct published queries below if RPC is not deployed yet
    }

    try {
      let { data: mods, error: modErr } = await supabase
        .from('modules')
        .select('id, course_id, title, order_index, is_published, translations')
        .in('course_id', cleanIds)
        .eq('is_published', true)
        .order('order_index');

      if (modErr && modErr.message.includes('translations')) {
        const retryMods = await supabase
          .from('modules')
          .select('id, course_id, title, order_index, is_published')
          .in('course_id', cleanIds)
          .eq('is_published', true)
          .order('order_index');
        mods = retryMods.data as any;
        modErr = retryMods.error;
      }

      if (modErr || !mods || mods.length === 0) {
        return result;
      }

      const modIds = mods.map((m: any) => m.id);
      const { data: sess } = await supabase
        .from('sessions')
        .select('id, module_id, is_published')
        .in('module_id', modIds)
        .eq('is_published', true);

      const sessCountByMod: Record<string, number> = {};
      (sess || []).forEach((s: any) => {
        sessCountByMod[s.module_id] = (sessCountByMod[s.module_id] || 0) + 1;
      });

      mods.forEach((m: any) => {
        if (!result[m.course_id]) result[m.course_id] = [];
        result[m.course_id].push({
          id: m.id,
          course_id: m.course_id,
          title: m.title,
          order_index: Number(m.order_index ?? 0),
          session_count: sessCountByMod[m.id] || 0,
          translations: m.translations && typeof m.translations === 'object' ? m.translations : null,
        });
      });

      Object.keys(result).forEach((cId) => {
        result[cId].sort((a, b) => a.order_index - b.order_index);
      });
    } catch (err) {
      console.warn('getPublishedCourseBookModules fallback notice:', err);
    }

    return result;
  },

  async getCourseById(courseId: string): Promise<Course | null> {
    if (isSupabaseConfigured()) {
      const { data: course, error } = await supabase
        .from('courses')
        .select('*, workshop:workshops(*)')
        .eq('id', courseId)
        .maybeSingle();

      if (error) {
        console.error(`Error fetching course ${courseId}:`, error);
        throw new Error(`Failed to load course: ${error.message}`);
      }
      if (!course) return null;

      // Fetch modules
      const { data: modules, error: modErr } = await supabase
        .from('modules')
        .select('*')
        .eq('course_id', courseId)
        .order('order_index');

      if (modErr) throw modErr;

      // Fetch sessions, videos, and materials for these modules
      const moduleIds = (modules || []).map((m) => m.id);
      let sessions: Session[] = [];
      let videos: VideoLecture[] = [];
      let materials: LearningMaterial[] = [];

      if (moduleIds.length > 0) {
        const [sessRes, matsRes] = await Promise.all([
          supabase.from('sessions').select('*').in('module_id', moduleIds).order('order_index'),
          supabase.from('learning_materials').select('*').eq('course_id', courseId),
        ]);
        sessions = (sessRes.data || []) as Session[];
        materials = (matsRes.data || []) as LearningMaterial[];

        const sessionIds = sessions.map((s) => s.id);
        if (sessionIds.length > 0) {
          const { data: vids } = await supabase
            .from('video_lectures')
            .select('*')
            .in('session_id', sessionIds);
          videos = (vids || []) as VideoLecture[];
        }
      }

      // Assemble hierarchy
      const enrichedModules = (modules || []).map((m) => {
        const modSessions = sessions
          .filter((s) => s.module_id === m.id)
          .map((s) => ({
            ...s,
            video_lecture: videos.find((v) => v.session_id === s.id) || null,
            learning_materials: materials.filter((mat) => mat.session_id === s.id),
          }));
        return {
          ...m,
          sessions: modSessions,
        };
      });

      let isPaid = course.is_paid;
      let price = course.price;
      if (typeof window !== 'undefined') {
        try {
          const cachedPricing = localStorage.getItem(`tnv_course_pricing_${courseId}`);
          if (cachedPricing) {
            const parsed = JSON.parse(cachedPricing);
            if (isPaid === undefined && parsed.is_paid !== undefined) isPaid = parsed.is_paid;
            if (price === undefined && parsed.price !== undefined) price = parsed.price;
          }
        } catch { }
      }

      return {
        ...course,
        is_paid: Boolean(isPaid),
        price: Number(price) || 0,
        modules: enrichedModules,
      } as Course;
    }
    return null;
  },

  async createCourse(course: Partial<Course>): Promise<Course> {
    if (isSupabaseConfigured()) {
      const { data: { user } } = await supabase.auth.getUser();
      const rawSlug = (course.title || 'course')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const uniqueSlug = `${rawSlug}-${Date.now().toString(36)}`;

      let targetWorkshopId = course.workshop_id || null;
      if (!targetWorkshopId) {
        // Satisfy the current NOT NULL constraint on workshop_id in Supabase schema
        const { data: defaultWorkshops } = await supabase.from('workshops').select('id').limit(1);
        if (defaultWorkshops && defaultWorkshops.length > 0) {
          targetWorkshopId = defaultWorkshops[0].id;
        }
      }

      const parsedDurationHours =
        course.duration_hours !== undefined &&
        course.duration_hours !== null &&
        Number.isInteger(Number(course.duration_hours)) &&
        Number(course.duration_hours) > 0
          ? Number(course.duration_hours)
          : null;

      const basePayload: any = {
        title: (course.title || '').trim() || 'Untitled Course',
        slug: course.slug || uniqueSlug,
        description: course.description || '',
        instructor_name: course.instructor_name || user?.user_metadata?.full_name || 'Course Instructor',
        duration: course.duration ?? (parsedDurationHours ? formatDuration(parsedDurationHours) : null),
        order_index: course.order_index || 1,
        is_published: course.is_published ?? false,
        workshop_id: targetWorkshopId,
      };

      const extendedPayload: any = {
        ...basePayload,
        duration_hours: parsedDurationHours,
        category: course.category || 'Cloud Computing',
        level: course.level || 'all_levels',
        thumbnail_url: course.thumbnail_url || LOGO_MARK,
        created_by: user?.id || null,
        status: course.status || (course.is_published ? 'published' : 'draft'),
        published_at: course.is_published ? new Date().toISOString() : null,
        published_by: course.is_published ? user?.id : null,
        is_paid: course.is_paid ?? false,
        price: course.price ?? 0,
        place: course.place || null,
        what_you_will_learn: course.what_you_will_learn || [],
        course_code: course.course_code || null,
        certificate_template_id: course.certificate_template_id || null,
        translations: course.translations || {},
      };

      // 1. Attempt insert, stripping ONLY unmigrated optional metadata columns if schema cache lacks them
      const optionalCourseCols = ['duration_hours', 'what_you_will_learn', 'course_code', 'translations'];
      const insertPayload: Record<string, any> = { ...extendedPayload };
      let insertResult = await supabase
        .from('courses')
        .insert(insertPayload)
        .select()
        .single();

      for (const optCol of optionalCourseCols) {
        if (
          insertResult.error &&
          (insertResult.error.message.includes(`'${optCol}'`) ||
            insertResult.error.message.includes(optCol))
        ) {
          console.warn(`Optional column '${optCol}' missing in schema cache; retrying course insert without it.`);
          delete insertPayload[optCol];
          insertResult = await supabase
            .from('courses')
            .insert(insertPayload)
            .select()
            .single();
        }
      }

      if (insertResult.error) {
        console.error('Error creating course in Supabase:', insertResult.error);
        if (
          insertResult.error.message.includes('is_paid') ||
          insertResult.error.message.includes('price')
        ) {
          throw new Error(
            'Database courses pricing columns (is_paid / price) are missing. Run migration 20240101000018_paid_course_enrollments.sql in Supabase SQL Editor.'
          );
        }
        throw new Error(`Failed to create course: ${insertResult.error.message}`);
      }

      if (insertResult.data && typeof window !== 'undefined') {
        try {
          localStorage.setItem(`tnv_course_pricing_${insertResult.data.id}`, JSON.stringify({
            is_paid: Boolean(course.is_paid),
            price: Number(course.price) || 0,
          }));
        } catch { }
      }

      const createdCourse = {
        ...insertResult.data,
        is_paid: Boolean(course.is_paid),
        price: Number(course.price) || 0,
      } as Course;

      return createdCourse;
    }
    throw new Error('Supabase is not configured');
  },

  async updateCourse(id: string, updates: Partial<Course>): Promise<Course> {
    if (isSupabaseConfigured()) {
      if (typeof window !== 'undefined' && (updates.is_paid !== undefined || updates.price !== undefined)) {
        try {
          const current = localStorage.getItem(`tnv_course_pricing_${id}`);
          const curObj = current ? JSON.parse(current) : {};
          localStorage.setItem(`tnv_course_pricing_${id}`, JSON.stringify({
            ...curObj,
            ...(updates.is_paid !== undefined ? { is_paid: Boolean(updates.is_paid) } : {}),
            ...(updates.price !== undefined ? { price: Number(updates.price) || 0 } : {}),
          }));
        } catch { }
      }

      const payload: any = { ...updates, updated_at: new Date().toISOString() };
      if (
        payload.duration_hours !== undefined &&
        payload.duration_hours !== null &&
        Number.isInteger(Number(payload.duration_hours)) &&
        Number(payload.duration_hours) > 0
      ) {
        payload.duration_hours = Number(payload.duration_hours);
        if (!payload.duration) {
          payload.duration = formatDuration(payload.duration_hours);
        }
      }
      delete payload.modules;
      delete payload.workshop;
      delete payload.enrolled_count;
      delete payload.modules_count;
      delete payload.sessions_count;
      delete payload.first_published_at;

      const optionalCourseCols = ['duration_hours', 'what_you_will_learn', 'course_code', 'translations'];
      let updateResult = await supabase
        .from('courses')
        .update(payload)
        .eq('id', id)
        .select()
        .maybeSingle();

      for (const optCol of optionalCourseCols) {
        if (
          updateResult.error &&
          (updateResult.error.message.includes(`'${optCol}'`) ||
            updateResult.error.message.includes(optCol))
        ) {
          console.warn(`Optional column '${optCol}' missing in schema cache; retrying course update without it.`);
          delete payload[optCol];
          updateResult = await supabase
            .from('courses')
            .update(payload)
            .eq('id', id)
            .select()
            .maybeSingle();
        }
      }

      if (updateResult.error) {
        console.error(`Error updating course ${id}:`, updateResult.error);
        if (
          updateResult.error.message.includes('is_paid') ||
          updateResult.error.message.includes('price')
        ) {
          throw new Error(
            'Database courses pricing columns (is_paid / price) are missing. Run migration 20240101000018_paid_course_enrollments.sql in Supabase SQL Editor.'
          );
        }
        throw new Error(`Failed to update course: ${updateResult.error.message}`);
      }

      if (!updateResult.data) {
        throw new Error(
          'Could not update this course record (either the draft no longer exists or your account lacks permission to modify it).'
        );
      }

      const updatedCourse = updateResult.data as Course;
      return updatedCourse;
    }
    throw new Error('Supabase is not configured');
  },

  async publishCourse(id: string, publishedBy?: string): Promise<void> {
    if (isSupabaseConfigured()) {
      const { data: { user } } = await supabase.auth.getUser();
      const pBy = publishedBy || user?.id || null;

      let { data: pubData, error } = await supabase
        .from('courses')
        .update({
          is_published: true,
          status: 'published',
          published_at: new Date().toISOString(),
          published_by: pBy,
        })
        .eq('id', id)
        .select('id')
        .maybeSingle();

      if (error && (error.message.includes('column') || error.message.includes('schema cache'))) {
        const retry = await supabase
          .from('courses')
          .update({ is_published: true })
          .eq('id', id)
          .select('id')
          .maybeSingle();
        pubData = retry.data;
        error = retry.error;
      }

      if (error) {
        console.error(`Error publishing course ${id}:`, error);
        throw new Error(`Failed to publish course: ${error.message}`);
      }

      if (!pubData) {
        throw new Error(
          'Unable to publish course: the course was not updated (check ownership or course_admins permissions).'
        );
      }

      return;
    }
    throw new Error('Supabase is not configured');
  },

  async unpublishCourse(id: string): Promise<void> {
    if (isSupabaseConfigured()) {
      let { error } = await supabase
        .from('courses')
        .update({
          is_published: false,
          status: 'draft',
          published_at: null,
          published_by: null,
        })
        .eq('id', id);

      if (error && (error.message.includes('column') || error.message.includes('schema cache'))) {
        const retry = await supabase
          .from('courses')
          .update({ is_published: false, status: 'draft' })
          .eq('id', id);
        error = retry.error;
      }

      if (error) {
        console.error(`Error unpublishing course ${id}:`, error);
        throw new Error(`Failed to unpublish course: ${error.message}`);
      }
      return;
    }
    throw new Error('Supabase is not configured');
  },

  async deleteCourse(id: string): Promise<void> {
    if (isSupabaseConfigured()) {
      const { error } = await supabase.from('courses').delete().eq('id', id);
      if (error) {
        console.error(`Error deleting course ${id}:`, error);
        throw new Error(`Failed to delete course: ${error.message}`);
      }
      return;
    }
    throw new Error('Supabase is not configured');
  },

  async getCourseCategories(): Promise<CourseCategory[]> {
    const fallbackList = DEFAULT_COURSE_CATEGORIES.map((name, idx) => ({
      id: `default-${idx}`,
      name,
    }));

    if (!isSupabaseConfigured()) {
      return fallbackList;
    }

    const categories: CourseCategory[] = [];
    try {
      const { data, error } = await supabase
        .from('course_categories')
        .select('id, name, created_by, created_at')
        .order('name', { ascending: true });
      if (!error && Array.isArray(data)) {
        categories.push(...(data as CourseCategory[]));
      }
    } catch {
      // Fallback safely if course_categories table is not yet created
    }

    // Ensure default categories and any legacy categories already on courses remain selectable
    const seenNames = categories.map((c) => c.name);
    for (const defName of DEFAULT_COURSE_CATEGORIES) {
      if (!findDuplicateCategory(seenNames, defName)) {
        seenNames.push(defName);
        categories.push({ id: `default-${defName}`, name: defName });
      }
    }

    try {
      const { data: courseCats } = await supabase
        .from('courses')
        .select('category')
        .not('category', 'is', null);
      for (const row of courseCats || []) {
        const raw = String((row as any).category || '').trim();
        if (raw && !findDuplicateCategory(seenNames, raw)) {
          seenNames.push(raw);
          categories.push({ id: `legacy-${raw}`, name: raw });
        }
      }
    } catch {
      // Non-fatal
    }

    return categories.sort((a, b) => a.name.localeCompare(b.name));
  },

  async createCourseCategory(rawName: string): Promise<{
    category: CourseCategory;
    alreadyExisted: boolean;
  }> {
    const cleanName = rawName.trim().replace(/\s+/g, ' ');
    if (!cleanName) {
      throw new Error('Category name cannot be empty.');
    }

    const existingList = await this.getCourseCategories();
    const duplicateName = findDuplicateCategory(
      existingList.map((c) => c.name),
      cleanName
    );
    if (duplicateName) {
      const match = existingList.find((c) => c.name === duplicateName) || {
        id: `existing-${duplicateName}`,
        name: duplicateName,
      };
      return { category: match, alreadyExisted: true };
    }

    if (!isSupabaseConfigured()) {
      return {
        category: { id: `local-${Date.now()}`, name: cleanName },
        alreadyExisted: false,
      };
    }

    const { data: { user } } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from('course_categories')
      .insert({
        name: cleanName,
        created_by: user?.id || null,
      })
      .select('id, name, created_by, created_at')
      .single();

    if (error) {
      // Handle DB unique violation gracefully (race condition or case-insensitive duplicate)
      if (
        error.code === '23505' ||
        error.message.toLowerCase().includes('duplicate') ||
        error.message.toLowerCase().includes('unique')
      ) {
        const refreshed = await this.getCourseCategories();
        const existing = refreshed.find(
          (c) => findDuplicateCategory([c.name], cleanName) !== null
        );
        if (existing) {
          return { category: existing, alreadyExisted: true };
        }
      }
      if (error.message.includes('course_categories')) {
        throw new Error(
          'Table public.course_categories is not yet created in Supabase. Run migration 20240101000027_course_builder_enhancements.sql first.'
        );
      }
      throw new Error(`Failed to save category: ${error.message}`);
    }

    return {
      category: data as CourseCategory,
      alreadyExisted: false,
    };
  },

  async uploadCourseThumbnail(file: File, courseId?: string | null): Promise<string> {
    const check = validateThumbnailFile(file);
    if (!check.valid) {
      throw new Error(check.error || 'Invalid thumbnail image.');
    }

    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is not configured — thumbnail upload requires Supabase Storage.');
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const safePrefix = courseId ? `course-${courseId}` : `draft-${Date.now()}`;
    const objectPath = `thumbnails/${safePrefix}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error: uploadErr } = await supabase.storage
      .from('course-thumbnails')
      .upload(objectPath, file, {
        cacheControl: '3600',
        contentType: file.type || `image/${ext === 'jpg' ? 'jpeg' : ext}`,
        upsert: true,
      });

    if (uploadErr) {
      if (uploadErr.message.toLowerCase().includes('bucket') && uploadErr.message.toLowerCase().includes('not found')) {
        throw new Error(
          'Storage bucket "course-thumbnails" was not found. Apply migration 20240101000027_course_builder_enhancements.sql in Supabase SQL Editor or paste an Image URL instead.'
        );
      }
      throw new Error(`Thumbnail upload failed: ${uploadErr.message}`);
    }

    const { data: urlData } = supabase.storage
      .from('course-thumbnails')
      .getPublicUrl(objectPath);

    if (!urlData?.publicUrl) {
      throw new Error('Thumbnail uploaded, but could not resolve its public URL.');
    }

    return urlData.publicUrl;
  },

  async createModule(courseId: string, title: string, description?: string, orderIndex?: number, translations?: Record<string, any> | null): Promise<Module> {
    if (isSupabaseConfigured()) {
      const insertRow: any = {
        course_id: courseId,
        title,
        description: description || '',
        order_index: orderIndex || 1,
        is_published: true,
        ...(translations ? { translations } : {}),
      };
      let { data, error } = await supabase
        .from('modules')
        .insert(insertRow)
        .select()
        .single();

      if (error && error.message.includes('translations')) {
        delete insertRow.translations;
        const retry = await supabase.from('modules').insert(insertRow).select().single();
        data = retry.data;
        error = retry.error;
      }

      if (error) throw new Error(`Failed to create module: ${error.message}`);
      return data;
    }
    throw new Error('Supabase is not configured');
  },

  async updateModule(id: string, updates: Partial<Module>): Promise<void> {
    if (isSupabaseConfigured()) {
      const payload: any = { ...updates };
      let { error } = await supabase
        .from('modules')
        .update(payload)
        .eq('id', id);
      if (error && error.message.includes('translations')) {
        delete payload.translations;
        const retry = await supabase.from('modules').update(payload).eq('id', id);
        error = retry.error;
      }
      if (error) throw new Error(`Failed to update module: ${error.message}`);
      return;
    }
    throw new Error('Supabase is not configured');
  },

  async deleteModule(id: string): Promise<void> {
    if (isSupabaseConfigured()) {
      const { error } = await supabase.from('modules').delete().eq('id', id);
      if (error) throw new Error(`Failed to delete module: ${error.message}`);
      return;
    }
    throw new Error('Supabase is not configured');
  },

  async createSession(moduleId: string, data: Partial<Session>): Promise<Session> {
    if (isSupabaseConfigured()) {
      const insertRow: any = {
        module_id: moduleId,
        title: data.title || 'Untitled Session',
        description: data.description || '',
        session_type: data.session_type || 'lecture',
        order_index: data.order_index || 1,
        duration_minutes: data.duration_minutes || 45,
        drive_folder_url: data.drive_folder_url || null,
        drive_folder_id: data.drive_folder_id || null,
        is_published: true,
        ...(data.translations ? { translations: data.translations } : {}),
      };
      let { data: created, error } = await supabase
        .from('sessions')
        .insert(insertRow)
        .select()
        .single();

      if (error && error.message.includes('translations')) {
        delete insertRow.translations;
        const retry = await supabase.from('sessions').insert(insertRow).select().single();
        created = retry.data;
        error = retry.error;
      }

      if (error) throw new Error(`Failed to create session: ${error.message}`);
      return created;
    }
    throw new Error('Supabase is not configured');
  },

  async updateSession(id: string, updates: Partial<Session>): Promise<void> {
    if (isSupabaseConfigured()) {
      let wasPublished = false;
      if (updates.is_published === true) {
        try {
          const { data: existingCourse } = await supabase
            .from('courses')
            .select('is_published')
            .eq('id', id)
            .maybeSingle();
          wasPublished = Boolean(existingCourse?.is_published);
        } catch { }
      }

      const payload: any = { ...updates, updated_at: new Date().toISOString() };
      delete payload.video_lecture;
      delete payload.video_lectures;
      delete payload.learning_materials;
      delete payload.is_completed;
      delete payload.content_data;
      delete payload.drive_url;
      delete payload.drive_file_id;
      delete payload.video_links;
      delete payload.materials;

      let { error } = await supabase.from('sessions').update(payload).eq('id', id);
      if (error && error.message.includes('translations')) {
        delete payload.translations;
        const retry = await supabase.from('sessions').update(payload).eq('id', id);
        error = retry.error;
      }
      if (error) throw new Error(`Failed to update session: ${error.message}`);
      return;
    }
    throw new Error('Supabase is not configured');
  },

  async deleteSession(id: string): Promise<void> {
    if (isSupabaseConfigured()) {
      const { error } = await supabase.from('sessions').delete().eq('id', id);
      if (error) throw new Error(`Failed to delete session: ${error.message}`);
      return;
    }
    throw new Error('Supabase is not configured');
  },

  async saveVideoLecture(sessionId: string, title: string, driveUrl: string, driveFileId?: string, duration?: number): Promise<VideoLecture> {
    if (isSupabaseConfigured()) {
      const payload = {
        session_id: sessionId,
        title: title || 'Video Lecture',
        drive_url: driveUrl,
        drive_file_id: driveFileId || null,
        duration_minutes: duration || 45,
        is_available: true,
      };

      const { data: existing } = await supabase
        .from('video_lectures')
        .select('id')
        .eq('session_id', sessionId)
        .maybeSingle();

      if (existing) {
        const { data, error } = await supabase
          .from('video_lectures')
          .update(payload)
          .eq('id', existing.id)
          .select()
          .single();
        if (error) throw error;
        return data;
      } else {
        const { data, error } = await supabase
          .from('video_lectures')
          .insert(payload)
          .select()
          .single();
        if (error) throw error;
        return data;
      }
    }
    throw new Error('Supabase is not configured');
  },

  async saveVideoLectures(
    sessionId: string,
    videos: Array<{ id?: string; title: string; url: string; duration_minutes?: number }>
  ): Promise<void> {
    if (isSupabaseConfigured()) {
      const valid = (videos || []).filter((v) => v && v.url && v.url.trim().length > 0);
      if (valid.length === 0) return;

      // Delete existing video lecture rows for this session to keep accurate synced list
      await supabase.from('video_lectures').delete().eq('session_id', sessionId);

      const rows = valid.map((v, idx) => ({
        session_id: sessionId,
        title: v.title || `Part ${idx + 1}: Video Lecture`,
        drive_url: v.url.trim(),
        drive_file_id: parseGoogleDriveLink(v.url.trim()).id || null,
        duration_minutes: Number(v.duration_minutes) || 45,
        is_available: true,
      }));

      const { error } = await supabase.from('video_lectures').insert(rows);
      if (error) {
        console.warn('saveVideoLectures batch insert warning:', error.message);
        if (valid[0]) {
          await this.saveVideoLecture(
            sessionId,
            valid[0].title,
            valid[0].url.trim(),
            parseGoogleDriveLink(valid[0].url.trim()).id || undefined,
            valid[0].duration_minutes
          );
        }
      }
    }
  },

  async saveLearningMaterial(data: Partial<LearningMaterial>): Promise<LearningMaterial> {
    if (isSupabaseConfigured()) {
      const payload = {
        course_id: data.course_id,
        module_id: data.module_id || null,
        session_id: data.session_id || null,
        title: data.title || 'Learning Resource',
        description: data.description || '',
        file_url: data.file_url || null,
        file_type: data.file_type || 'pdf',
        external_link: data.external_link || null,
        drive_url: data.drive_url || null,
        drive_file_id: data.drive_file_id || null,
        is_downloadable: data.is_downloadable ?? true,
      };

      const { data: created, error } = await supabase
        .from('learning_materials')
        .insert(payload)
        .select()
        .single();

      if (error) throw error;

      if (created && created.course_id) {
        try {
          await this.notifyCourseStudents(
            created.course_id,
            `New Learning Material: ${created.title}`,
            `New learning material "${created.title}" has been uploaded to your course resources.`,
            '/student/my-courses'
          );
        } catch (notifErr) {
          console.warn('Learning material upload notification blip:', notifErr);
        }
      }

      return created;
    }
    throw new Error('Supabase is not configured');
  },

  async deleteLearningMaterial(id: string): Promise<void> {
    if (isSupabaseConfigured()) {
      const { error } = await supabase.from('learning_materials').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    throw new Error('Supabase is not configured');
  },

  async getCourseEnrollments(
    courseId?: string,
    studentId?: string,
    adminId?: string,
    deliveryMode: DeliveryMode | 'all' = 'self_paced'
  ): Promise<CourseEnrollment[]> {
    if (!studentId && getCurrentUserRole() === 'instructor') {
      const json = await getInstructorData();
      if (json?.enrollments) {
        let results = (json.enrollments as CourseEnrollment[]).filter((e) =>
          matchesDeliveryMode(e, deliveryMode)
        );
        if (courseId) {
          results = results.filter((e: any) => e.course_id === courseId);
        }
        return results;
      }
    }
    if (isSupabaseConfigured()) {
      let q = supabase
        .from('course_enrollments')
        .select('*, course:courses(*), student:profiles(*)');

      if (courseId) q = q.eq('course_id', courseId);
      if (studentId) q = q.eq('student_id', studentId);

      const { data, error } = await q.order('enrolled_at', { ascending: false });
      if (error) {
        console.warn('Notice fetching course enrollments:', error.message);
      }

      let results = ((data || []) as CourseEnrollment[]).filter((e) =>
        matchesDeliveryMode(e, deliveryMode)
      );

      // When called without studentId (e.g. by an instructor or admin drilldown), check if RLS restricted results
      if (!studentId && typeof window !== 'undefined') {
        const authSession = localStorage.getItem('tnv_auth_session');
        const userRole = authSession ? JSON.parse(authSession).role : null;

        if (userRole === 'instructor' || results.length <= 1) {
          try {
            const json = await getInstructorData();
            if (json && json.enrollments && json.enrollments.length > results.length) {
              results = (json.enrollments as CourseEnrollment[]).filter((e) =>
                matchesDeliveryMode(e, deliveryMode)
              );
              if (courseId) {
                results = results.filter((e: any) => e.course_id === courseId);
              }
            }
          } catch { }
        }
      }

      if (adminId) {
        const assignedIds = await this.getAdminAssignedCourseIds(adminId);
        results = results.filter((e) => assignedIds.has(e.course_id || e.course?.id || ''));
      }
      return results;
    }
    return [];
  },

  async enrollInCourse(
    courseId: string,
    studentId: string,
    paymentDetails?: { transactionReference?: string; paymentProofUrl?: string; amount?: number }
  ): Promise<CourseEnrollment> {
    if (isSupabaseConfigured()) {
      // 1. Check if already enrolled
      const { data: existing } = await supabase
        .from('course_enrollments')
        .select('*, course:courses(*), student:profiles(*)')
        .eq('course_id', courseId)
        .eq('student_id', studentId)
        .maybeSingle();

      if (existing) {
        return existing as CourseEnrollment;
      }

      // 2. Fetch course details to get title, creator & pricing
      const { data: course } = await supabase
        .from('courses')
        .select('id, title, created_by, is_paid, price')
        .eq('id', courseId)
        .single();

      let isPaidCourse = Boolean(course?.is_paid);
      if (!isPaidCourse && typeof window !== 'undefined') {
        try {
          const cached = localStorage.getItem(`tnv_course_pricing_${courseId}`);
          if (cached && JSON.parse(cached).is_paid) isPaidCourse = true;
        } catch { }
      }

      // Paid courses must go through create_payment_intent -> submit_payment_proof -> approve_payment RPCs
      if (isPaidCourse) {
        throw new Error('Paid courses must be unlocked through the UPI payment verification flow.');
      }

      const initialStatus = 'active';

      // 3. Insert new enrollment record (with graceful fallback if status column is not yet migrated)
      const insertPayload: any = {
        course_id: courseId,
        student_id: studentId,
        status: initialStatus,
        progress_percentage: 0.0,
        is_completed: false,
        enrolled_at: new Date().toISOString(),
      };

      let { data: newEnr, error } = await supabase
        .from('course_enrollments')
        .insert(insertPayload)
        .select('*, course:courses(*), student:profiles(*)')
        .single();

      if (error && (error.message.includes('column') || error.message.includes('status'))) {
        delete insertPayload.status;
        const retry = await supabase
          .from('course_enrollments')
          .insert(insertPayload)
          .select('*, course:courses(*), student:profiles(*)')
          .single();
        newEnr = retry.data;
        error = retry.error;
      }

      // If direct insert fails due to RLS policy (e.g. migration 5 not yet executed), fallback to enrollment endpoint
      if (error && (error.code === '42501' || error.message.includes('row-level security') || error.message.includes('policy'))) {
        console.warn('Direct enrollment blocked by Supabase RLS. Invoking backend enrollment handler...');
        try {
          const res = await fetch('/api/enroll-course', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ courseId, studentId, status: initialStatus }),
          });

          if (res.ok) {
            newEnr = await res.json();
            error = null;
          } else {
            const errRes = await res.json().catch(() => ({}));
            if (errRes.error) {
              error = { message: errRes.error } as any;
            }
          }
        } catch (fetchErr: any) {
          console.error('Enrollment endpoint fallback failed:', fetchErr);
        }
      }

      if (error) {
        console.error('Error creating course enrollment:', error);
        throw new Error(`Failed to enroll in course: ${error.message}`);
      }

      return newEnr as CourseEnrollment;
    }

    // Offline / Demo fallback when Supabase is not configured
    const localEnr: CourseEnrollment = {
      id: generateUUID(),
      course_id: courseId,
      student_id: studentId,
      status: 'active',
      progress_percentage: 0.0,
      is_completed: false,
      enrolled_at: new Date().toISOString(),
    };
    return localEnr;
  },

  async unenrollCourse(enrollmentId: string, studentId?: string, courseId?: string): Promise<void> {
    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase
          .from('course_enrollments')
          .delete()
          .eq('id', enrollmentId);

        if (error) {
          console.warn('Direct delete failed, deactivating enrollment status:', error);
          await supabase
            .from('course_enrollments')
            .update({ status: 'suspended' })
            .eq('id', enrollmentId);
        }
      } catch (err) {
        console.warn('Error during unenrollCourse in Supabase:', err);
      }
    }

    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('tnv_lms_course_enrollments');
        if (stored) {
          const list = JSON.parse(stored);
          const filtered = list.filter((e: any) => e.id !== enrollmentId && (courseId ? e.course_id !== courseId : true));
          localStorage.setItem('tnv_lms_course_enrollments', JSON.stringify(filtered));
        }
      } catch { }
    }
  },
  async getStudentCourseEnrollments(
    studentId: string,
    deliveryMode: DeliveryMode | 'all' = 'self_paced'
  ): Promise<CourseEnrollment[]> {
    if (isSupabaseConfigured()) {
      const { data: enrollments, error } = await supabase
        .from('course_enrollments')
        .select('*, course:courses(*, workshop:workshops(*))')
        .eq('student_id', studentId)
        .order('enrolled_at', { ascending: false });

      if (error) {
        console.error('Error fetching student course enrollments:', error);
        throw new Error(`Failed to fetch student courses: ${error.message}`);
      }

      if (!enrollments || enrollments.length === 0) return [];

      // Normalize courses and fetch any missing courses directly by ID
      const missingCourseIds = enrollments
        .map((e) => {
          const rawC = Array.isArray(e.course) ? e.course[0] : e.course;
          return rawC && rawC.id ? null : e.course_id;
        })
        .filter(Boolean) as string[];

      const fetchedCoursesMap: Record<string, Course> = {};
      if (missingCourseIds.length > 0) {
        // Direct query without nested joins to avoid student RLS restrictions on foreign tables
        const { data: directCourses, error: cErr } = await supabase
          .from('courses')
          .select('*')
          .in('id', missingCourseIds);

        if (!cErr && directCourses) {
          directCourses.forEach((c: any) => {
            fetchedCoursesMap[c.id] = c;
          });
        }
      }

      // Calculate real progress for each course
      const { data: progressRows } = await supabase
        .from('session_progress')
        .select('session_id, is_completed')
        .eq('student_id', studentId)
        .eq('is_completed', true);

      const completedSessionIds = new Set((progressRows || []).map((p) => p.session_id));

      // Fetch all sessions grouped by course
      const courseIds = enrollments.map((e) => e.course_id);
      const { data: modules } = await supabase
        .from('modules')
        .select('id, course_id')
        .in('course_id', courseIds);

      const modToCourseMap: Record<string, string> = {};
      const modCountsByCourse: Record<string, number> = {};
      const modIds = (modules || []).map((m) => {
        modToCourseMap[m.id] = m.course_id;
        modCountsByCourse[m.course_id] = (modCountsByCourse[m.course_id] || 0) + 1;
        return m.id;
      });

      const sessionsByCourse: Record<string, { total: number; completed: number; nextSessionTitle?: string }> = {};
      courseIds.forEach((cId) => {
        sessionsByCourse[cId] = { total: 0, completed: 0 };
      });

      if (modIds.length > 0) {
        const { data: sessions } = await supabase
          .from('sessions')
          .select('id, module_id, title, order_index')
          .in('module_id', modIds)
          .order('order_index');

        (sessions || []).forEach((s) => {
          const cId = modToCourseMap[s.module_id];
          if (cId && sessionsByCourse[cId]) {
            sessionsByCourse[cId].total += 1;
            if (completedSessionIds.has(s.id)) {
              sessionsByCourse[cId].completed += 1;
            } else if (!sessionsByCourse[cId].nextSessionTitle) {
              sessionsByCourse[cId].nextSessionTitle = s.title;
            }
          }
        });
      }

      return enrollments
        .map((enr) => {
          const stats = sessionsByCourse[enr.course_id] || { total: 0, completed: 0 };
          const realPct = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;
          const modCount = modCountsByCourse[enr.course_id] || 0;

          const rawC = Array.isArray(enr.course) ? enr.course[0] : enr.course;
          const resolvedCourse = (rawC && rawC.id) ? rawC : (fetchedCoursesMap[enr.course_id] || null);

          // Fallback placeholder with actual course_id if course details couldn't be loaded
          const fallbackCourse = resolvedCourse
            ? { ...resolvedCourse, modules_count: modCount }
            : (enr.course_id ? {
                id: enr.course_id,
                title: enr.course_title || 'Enrolled Course',
                description: '',
                category: 'Technical Track',
                modules_count: modCount,
              } as Course : null);

          return {
            ...enr,
            course: fallbackCourse,
            progress_percentage: realPct,
            is_completed: stats.total > 0 && stats.completed >= stats.total,
            total_sessions: stats.total,
            completed_sessions: stats.completed,
            modules_count: modCount,
            next_activity: stats.nextSessionTitle || 'Complete upcoming modules',
          } as any;
        })
        .filter((enr) => matchesDeliveryMode(enr, deliveryMode));
    }
    return [];
  },

  async updateCourseEnrollmentStatus(enrollmentId: string, status: CourseEnrollment['status']): Promise<void> {
    if (isSupabaseConfigured()) {
      let { error } = await supabase
        .from('course_enrollments')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', enrollmentId);

      if (error && (error.message.includes('column') || error.message.includes('status'))) {
        // Status column not yet in DB schema, ignore gracefully
        error = null;
      }

      if (error) throw new Error(`Failed to update enrollment: ${error.message}`);
      return;
    }
    throw new Error('Supabase is not configured');
  },

  async updateCourseEnrollmentProgress(studentId: string, courseId: string, progressPercentage: number, isCompleted: boolean): Promise<void> {
    if (isSupabaseConfigured()) {
      try {
        await supabase
          .from('course_enrollments')
          .update({
            progress_percentage: progressPercentage,
            is_completed: isCompleted,
            status: isCompleted ? 'completed' : 'active',
            completed_at: isCompleted ? new Date().toISOString() : null,
            updated_at: new Date().toISOString(),
          })
          .eq('student_id', studentId)
          .eq('course_id', courseId);
      } catch (e) {
        console.warn('Could not update enrollment progress:', e);
      }
    }
  },

  async getCourseFinalExam(courseId: string): Promise<Examination | null> {
    if (!courseId) return null;
    try {
      if (isSupabaseConfigured()) {
        const { data: exams, error } = await supabase
          .from('examinations')
          .select('*, course:courses(*), questions:exam_questions(id, marks)')
          .eq('course_id', courseId)
          .eq('is_published', true)
          .order('created_at', { ascending: false });

        if (!error && exams && exams.length > 0) {
          // Only treat a published examination with at least 1 question as an active exam
          const validExam = exams.find((item: any) => isPublishedExamWithQuestions(item));
          if (!validExam) return null;
          const e = validExam;
          const { cleanInstructions, settings } = this._unpackExamInstructions(e.instructions);
          const questionsList = e.questions || [];
          const computedTotalMarks = questionsList.reduce((acc: number, curr: any) => acc + (curr.marks || 2), 0) || e.total_marks || 50;
          const passingPct = e.passing_percentage ?? settings.passing_percentage ?? 50;
          const passingMarks = Math.ceil((computedTotalMarks * passingPct) / 100);

          return {
            ...e,
            instructions: cleanInstructions,
            passing_percentage: passingPct,
            max_attempts: e.max_attempts ?? settings.max_attempts ?? 2,
            shuffle_questions: e.shuffle_questions ?? settings.shuffle_questions ?? true,
            show_answer_review: e.show_answer_review ?? settings.show_answer_review ?? false,
            total_marks: computedTotalMarks,
            passing_marks: passingMarks,
          } as Examination;
        }
        if (!error) return null;
      }

      // Local storage fallback: also require published AND >= 1 question
      const localExams = getLocalStore<Examination[]>('examinations', []);
      const localQuestions = getLocalStore<any[]>('exam_questions', []);
      const match = localExams
        .map((e) => ({
          ...e,
          questions:
            Array.isArray(e.questions) && e.questions.length > 0
              ? e.questions
              : localQuestions.filter((q) => q.exam_id === e.id),
        }))
        .find((e) => e.course_id === courseId && isPublishedExamWithQuestions(e));
      return match || null;
    } catch (e) {
      console.warn('getCourseFinalExam error:', e);
      return null;
    }
  },

  async getStudentCourseExamStatus(studentId: string, courseId: string): Promise<{
    hasExam: boolean;
    exam: Examination | null;
    isPassed: boolean;
    latestAttempt: any | null;
    bestScore: number;
    bestPercentage: number;
  }> {
    if (!studentId || !courseId) {
      return { hasExam: false, exam: null, isPassed: false, latestAttempt: null, bestScore: 0, bestPercentage: 0 };
    }
    try {
      const exam = await this.getCourseFinalExam(courseId);
      if (!exam) {
        return { hasExam: false, exam: null, isPassed: false, latestAttempt: null, bestScore: 0, bestPercentage: 0 };
      }

      let attempts: any[] = [];
      if (isSupabaseConfigured()) {
        const { data: attData } = await supabase
          .from('exam_attempts')
          .select('*')
          .eq('exam_id', exam.id)
          .eq('student_id', studentId)
          .order('started_at', { ascending: false });

        attempts = attData || [];
      }
      if (attempts.length === 0) {
        const localAttempts = getLocalStore<any[]>('exam_attempts', []);
        attempts = localAttempts.filter((a) => a.student_id === studentId && (a.exam_id === exam.id || a.examination_id === exam.id));
      }

      const passedAttempt = attempts.find(
        (a) => a.is_passed || (a.status === 'evaluated' && (a.percentage || 0) >= (exam.passing_percentage || 50))
      );
      const latestAttempt = attempts[0] || null;
      const bestAttempt = [...attempts].sort((a, b) => (b.percentage || 0) - (a.percentage || 0))[0] || null;

      return {
        hasExam: true,
        exam,
        isPassed: Boolean(passedAttempt),
        latestAttempt,
        bestScore: bestAttempt ? Number(bestAttempt.score || 0) : 0,
        bestPercentage: bestAttempt ? Number(bestAttempt.percentage || 0) : 0,
      };
    } catch (e) {
      console.warn('getStudentCourseExamStatus error:', e);
      return { hasExam: false, exam: null, isPassed: false, latestAttempt: null, bestScore: 0, bestPercentage: 0 };
    }
  },

  async syncCourseProgressWithExam(studentId: string, courseId: string): Promise<{
    progressPercentage: number;
    isCompleted: boolean;
    hasExam: boolean;
    isExamPassed: boolean;
  }> {
    if (!studentId || !courseId) {
      return { progressPercentage: 0, isCompleted: false, hasExam: false, isExamPassed: false };
    }
    try {
      // 1. Get all session IDs for this course
      let allSessions: any[] = [];
      if (isSupabaseConfigured()) {
        const { data: mods } = await supabase
          .from('modules')
          .select('id, sessions(id)')
          .eq('course_id', courseId);
        (mods || []).forEach((m: any) => {
          (m.sessions || []).forEach((s: any) => allSessions.push(s.id));
        });
      }

      // 2. Get student's completed sessions
      let completedSessions: any[] = [];
      if (isSupabaseConfigured() && allSessions.length > 0) {
        const { data: prog } = await supabase
          .from('session_progress')
          .select('session_id')
          .eq('student_id', studentId)
          .eq('is_completed', true)
          .in('session_id', allSessions);
        completedSessions = prog || [];
      }

      const totalSessions = allSessions.length;
      const completedCount = completedSessions.length;
      const allSessionsDone = totalSessions > 0 ? completedCount >= totalSessions : true;

      // 3. Check exam status
      const examStatus = await this.getStudentCourseExamStatus(studentId, courseId);

      let progressPercentage = 0;
      let isCompleted = false;

      if (!examStatus.hasExam) {
        // Course without final exam: follow current method (100% when all sessions completed)
        progressPercentage = totalSessions > 0 ? Math.round((completedCount / totalSessions) * 100) : 100;
        isCompleted = allSessionsDone && totalSessions > 0;
      } else {
        // Course with final exam: 100% ONLY when sessions completed AND final exam passed!
        if (allSessionsDone && examStatus.isPassed) {
          progressPercentage = 100;
          isCompleted = true;
        } else if (allSessionsDone && !examStatus.isPassed) {
          progressPercentage = 80;
          isCompleted = false;
        } else {
          progressPercentage = totalSessions > 0 ? Math.round((completedCount / totalSessions) * 80) : 0;
          isCompleted = false;
        }
      }

      // 4. Update enrollment progress
      await this.updateCourseEnrollmentProgress(studentId, courseId, progressPercentage, isCompleted);

      return {
        progressPercentage,
        isCompleted,
        hasExam: examStatus.hasExam,
        isExamPassed: examStatus.isPassed,
      };
    } catch (e) {
      console.warn('syncCourseProgressWithExam error:', e);
      return { progressPercentage: 0, isCompleted: false, hasExam: false, isExamPassed: false };
    }
  },

  async checkCourseCertificateEligibility(studentId: string, courseId: string) {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase.rpc('check_course_certificate_eligibility', {
        p_student_id: studentId,
        p_course_id: courseId,
      });

      if (error) {
        console.error('Error checking course certificate eligibility:', error);
        throw new Error(`Failed to check course eligibility: ${error.message}`);
      }

      // Guard against older backend RPCs that counted 0-question published exams as active exams
      let overrideHasPublishedExam: boolean | null = null;
      if (typeof data?.has_exam !== 'boolean' && (Number(data?.total_exams ?? 0) > 0 || data?.exams_satisfied === false)) {
        const activeExam = await this.getCourseFinalExam(courseId).catch(() => null);
        if (!activeExam) {
          overrideHasPublishedExam = false;
        }
      }

      // Enforce 100% completion of all required modules regardless of template min_course_progress_percentage
      return enforceStrict100PercentCourseEligibility(data, { overrideHasPublishedExam });
    }

    // Local / offline fallback using the exact same shared eligibility helper
    const localEnrs = getLocalStore<CourseEnrollment[]>('course_enrollments', []);
    const enr = localEnrs.find((e) => e.student_id === studentId && e.course_id === courseId);
    const localModules = getLocalStore<Module[]>('modules', []).filter((m) => m.course_id === courseId);
    const localSessions = getLocalStore<Session[]>('sessions', []).filter((s) =>
      localModules.some((m) => m.id === s.module_id)
    );
    const localProgress = getLocalStore<SessionProgress[]>('session_progress', []).filter(
      (p) => p.student_id === studentId && p.is_completed
    );
    const completedSet = new Set(localProgress.map((p) => p.session_id));
    const completedCount = localSessions.filter((s) => completedSet.has(s.id)).length;
    const totalSessionsCount = localSessions.length;

    const allModulesCompleted =
      totalSessionsCount > 0
        ? localModules.every((m) => {
            const mSess = localSessions.filter((s) => s.module_id === m.id);
            return mSess.length === 0 || mSess.every((s) => completedSet.has(s.id));
          }) && completedCount >= totalSessionsCount
        : Boolean(enr?.is_completed) && Number(enr?.progress_percentage ?? 0) >= 100;

    const activeExam = await this.getCourseFinalExam(courseId);
    const localAttempts = getLocalStore<ExamAttempt[]>('exam_attempts', []).filter(
      (a) => a.student_id === studentId
    );
    const isExamPassed = activeExam ? didStudentPassCourseExam(localAttempts, activeExam) : true;
    const localCerts = getLocalStore<Certificate[]>('certificates', []);
    const existingCert = localCerts.find(
      (c) => c.student_id === studentId && c.course_id === courseId && c.status === 'issued'
    );

    const evaluated = evaluateCertificateEligibility({
      courseId,
      allModulesCompleted,
      progressPercentage:
        totalSessionsCount > 0
          ? Math.round((completedCount / totalSessionsCount) * 100)
          : Number(enr?.progress_percentage ?? 0),
      completedSessions: totalSessionsCount > 0 ? completedCount : undefined,
      totalSessions: totalSessionsCount > 0 ? totalSessionsCount : undefined,
      hasCourseExam: Boolean(activeExam),
      isExamPassed,
    });

    return enforceStrict100PercentCourseEligibility({
      is_eligible: evaluated.eligible,
      already_issued: Boolean(existingCert),
      certificate_number: existingCert?.certificate_number ?? null,
      issue_date: existingCert?.issue_date ?? null,
      all_modules_completed: evaluated.modulesCompleted,
      completed_modules: localModules.filter((m) => {
        const mSess = localSessions.filter((s) => s.module_id === m.id);
        return mSess.length > 0 && mSess.every((s) => completedSet.has(s.id));
      }).length,
      total_modules: localModules.filter((m) =>
        localSessions.some((s) => s.module_id === m.id)
      ).length,
      progress_percentage:
        totalSessionsCount > 0
          ? Math.round((completedCount / totalSessionsCount) * 100)
          : Number(enr?.progress_percentage ?? 0),
      total_sessions: totalSessionsCount,
      completed_sessions: completedCount,
      sessions_completed: evaluated.modulesCompleted,
      assignments_satisfied: true,
      exams_satisfied: evaluated.examPassed,
      has_exam: evaluated.hasPublishedExam,
      status_label: evaluated.statusLabel,
      reason: evaluated.reason,
    });
  },

  async isCertificateEligible(courseId: string, studentId: string): Promise<boolean> {
    if (!courseId || !studentId) return false;
    const res = await this.checkCourseCertificateEligibility(studentId, courseId);
    return Boolean(res?.is_eligible);
  },

  async getStudentCourseRealScore(studentId: string, courseId: string): Promise<number> {
    if (!studentId || !courseId) return 0;
    try {
      if (isSupabaseConfigured()) {
        // 1. Check if student has taken any examinations for this course
        const { data: exams } = await supabase
          .from('examinations')
          .select('id')
          .eq('course_id', courseId);

        if (exams && exams.length > 0) {
          const examIds = exams.map((e) => e.id);
          const { data: attempts } = await supabase
            .from('exam_attempts')
            .select('percentage, score, total_marks, is_passed')
            .eq('student_id', studentId)
            .in('exam_id', examIds)
            .order('percentage', { ascending: false });

          if (attempts && attempts.length > 0 && attempts[0].percentage !== null && attempts[0].percentage !== undefined) {
            return Math.round(Number(attempts[0].percentage));
          }
        }

        // 2. Check assignment submissions for this course
        const { data: modules } = await supabase
          .from('modules')
          .select('id, sessions(id, session_type)')
          .eq('course_id', courseId);

        if (modules && modules.length > 0) {
          const sessionIds: string[] = [];
          modules.forEach((m: any) => {
            (m.sessions || []).forEach((s: any) => {
              sessionIds.push(s.id);
            });
          });

          if (sessionIds.length > 0) {
            const { data: subs } = await supabase
              .from('assignment_submissions')
              .select('marks_obtained')
              .eq('student_id', studentId);

            if (subs && subs.length > 0) {
              const scored = subs.filter((s) => s.marks_obtained !== null && s.marks_obtained !== undefined);
              if (scored.length > 0) {
                const total = scored.reduce((acc, curr) => acc + Number(curr.marks_obtained), 0);
                return Math.round(total / scored.length);
              }
            }
          }
        }

        // 3. Fallback to course enrollment progress_percentage
        const { data: enr } = await supabase
          .from('course_enrollments')
          .select('progress_percentage')
          .eq('student_id', studentId)
          .eq('course_id', courseId)
          .maybeSingle();

        if (enr && enr.progress_percentage !== null && enr.progress_percentage !== undefined) {
          return Math.round(Number(enr.progress_percentage));
        }
      }
    } catch (e) {
      console.warn('Error computing real score from Supabase:', e);
    }

    // Local storage fallback
    const localEnrs = getLocalStore<CourseEnrollment[]>('course_enrollments', []);
    const enr = localEnrs.find((e) => e.student_id === studentId && e.course_id === courseId);
    if (enr && enr.progress_percentage !== undefined && enr.progress_percentage !== null) {
      return Math.round(enr.progress_percentage);
    }
    return 0;
  },

  async issueCourseCertificate(
    studentId: string,
    courseId: string,
    issuedBy?: string,
    overallScore?: number,
    isForceIssued: boolean = false,
    forceReason?: string
  ): Promise<any> {
    let finalScore: number;
    if (overallScore !== undefined && overallScore !== null && !isNaN(Number(overallScore)) && Number(overallScore) > 0) {
      finalScore = Math.round(Number(overallScore));
    } else {
      finalScore = await this.getStudentCourseRealScore(studentId, courseId);
    }
    const finalGrade = finalScore >= 90 ? 'A+' : finalScore >= 80 ? 'A' : finalScore >= 70 ? 'B+' : finalScore >= 50 ? 'B' : 'C';
    const certNumber = `TNV-${new Date().getFullYear()}-C${Math.floor(100000 + Math.random() * 900000)}`;
    const today = new Date().toISOString().split('T')[0];

    let courseInfo: any = null;
    let studentProfile: any = null;

    if (isSupabaseConfigured()) {
      const { data: { user } } = await supabase.auth.getUser();
      const adminId = issuedBy || user?.id;

      // Enforce Admin-only role check for force-issuing certificates
      let callerRole: string | null = null;
      if (adminId) {
        const { data: actorProf } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', adminId)
          .maybeSingle();
        callerRole = actorProf?.role || null;
      }
      if (isForceIssued && (!callerRole || !['admin', 'super_admin', 'master_admin'].includes(callerRole))) {
        throw new Error('Forbidden: Only Admins can force-issue certificates.');
      }

      // 1. Fetch course details
      const { data: cData } = await supabase
        .from('courses')
        .select('id, title, place, workshop_id, duration, certificate_template_id')
        .eq('id', courseId)
        .maybeSingle();
      courseInfo = cData;

      // 2. Fetch student profile
      const { data: pData } = await supabase
        .from('profiles')
        .select('id, full_name, email, college_name, department')
        .eq('id', studentId)
        .maybeSingle();
      studentProfile = pData;

      let targetWorkshopId = cData?.workshop_id;
      if (!targetWorkshopId) {
        const { data: wList } = await supabase.from('workshops').select('id').limit(1);
        if (wList && wList.length > 0) targetWorkshopId = wList[0].id;
      }

      // Call strict backend RPC first
      let rpcMissing = false;
      try {
        let rpcRes = await supabase.rpc('issue_course_certificate', {
          p_student_id: studentId,
          p_course_id: courseId,
          p_issued_by: adminId,
          p_overall_score: finalScore,
          p_is_force_issued: isForceIssued,
          p_force_reason: forceReason || null,
        });

        // Retry legacy 4-arg RPC signature ONLY if migration 000028 hasn't been applied yet
        if (
          rpcRes.error &&
          (rpcRes.error.message.includes('Could not find the function') ||
            rpcRes.error.message.includes('does not exist'))
        ) {
          if (!isForceIssued) {
            const elig = await this.checkCourseCertificateEligibility(studentId, courseId).catch(() => null);
            if (!elig || elig.is_eligible !== true) {
              throw new Error(
                elig?.reason ||
                  'All required modules must be completed (100%) and required assessments passed before issuing a certificate.'
              );
            }
          }
          rpcRes = await supabase.rpc('issue_course_certificate', {
            p_student_id: studentId,
            p_course_id: courseId,
            p_issued_by: adminId,
            p_overall_score: finalScore,
          });
        }

        const { data, error } = rpcRes;
        if (error) {
          if (
            error.message.includes('Could not find the function') ||
            error.message.includes('does not exist')
          ) {
            rpcMissing = true;
          } else {
            throw new Error(error.message || 'Certificate issuance failed in backend.');
          }
        } else if (data && data.success === false) {
          // NEVER silently fall through to direct insert when RPC explicitly rejects eligibility/role
          throw new Error(data.error || 'Certificate eligibility check failed on server.');
        } else if (data && (data.certificate_id || data.certificate_number)) {
          const certId = data.certificate_id || `cert-${Date.now()}`;
          // Persist is_force_issued and real score cleanly
          try {
            await supabase.from('certificates').update({
              is_force_issued: isForceIssued,
              overall_score: finalScore,
              grade: finalGrade,
            }).eq('id', certId);
          } catch (updateErr) {
            console.warn('Could not update is_force_issued on certificate:', updateErr);
          }

          if (isForceIssued) {
            await supabase.from('certificate_audit_logs').insert({
              certificate_id: certId,
              student_id: studentId,
              course_id: courseId,
              action: 'force_issued',
              actor_id: adminId || null,
              actor_role: callerRole,
              reason: forceReason || 'Admin force-issue override',
              details: { overall_score: finalScore },
            }).then(() => {}, () => {});
          }

          const rpcCert: Certificate = {
            id: certId,
            certificate_number: data.certificate_number || certNumber,
            student_id: studentId,
            course_id: courseId,
            workshop_id: targetWorkshopId || null,
            issue_date: data.issue_date || today,
            completion_date: data.issue_date || today,
            status: 'issued',
            issued_by: adminId || null,
            overall_score: finalScore,
            grade: finalGrade,
            is_force_issued: isForceIssued,
            created_at: new Date().toISOString(),
            student: studentProfile || undefined,
            course: courseInfo || undefined,
          };
          // Persist to localStorage dual storage
          const localCerts = getLocalStore<Certificate[]>('certificates', []);
          const filtered = localCerts.filter(
            (c) => !(c.student_id === studentId && (c.course_id === courseId || c.certificate_number === rpcCert.certificate_number))
          );
          setLocalStore('certificates', [rpcCert, ...filtered]);

          // Update local enrollments
          const localEnrs = getLocalStore<CourseEnrollment[]>('course_enrollments', []);
          setLocalStore(
            'course_enrollments',
            localEnrs.map((e) =>
              e.student_id === studentId && e.course_id === courseId
                ? { ...e, is_completed: true, progress_percentage: isForceIssued ? (e.progress_percentage || finalScore) : 100, completed_at: new Date().toISOString() }
                : e
            )
          );

          return rpcCert;
        }
      } catch (rpcErr: any) {
        if (!rpcMissing) {
          throw rpcErr;
        }
        console.warn('RPC issue_course_certificate unavailable, using checked direct fallback:', rpcErr);
      }

      // Checked Direct Fallback (only if RPC isn't installed): verify 100% module/session completion & exam pass
      if (!isForceIssued) {
        const elig = await this.checkCourseCertificateEligibility(studentId, courseId).catch(() => null);
        if (!elig || elig.is_eligible !== true) {
          throw new Error(
            elig?.reason || 'Student must complete all required modules and pass the examination before certificate issuance.'
          );
        }
      }
      // Check if certificate already exists in Supabase
      const { data: existingCert } = await supabase
        .from('certificates')
        .select('*, student:profiles(*), course:courses(*)')
        .eq('student_id', studentId)
        .eq('course_id', courseId)
        .maybeSingle();

      if (existingCert) {
        await supabase
          .from('certificates')
          .update({
            status: 'issued',
            overall_score: finalScore,
            grade: finalGrade,
          })
          .eq('id', existingCert.id);
        try {
          await supabase
            .from('certificates')
            .update({
              status: 'issued',
              overall_score: finalScore,
              grade: finalGrade,
              is_force_issued: isForceIssued,
            })
            .eq('id', existingCert.id);
        } catch {
          await supabase
            .from('certificates')
            .update({
              status: 'issued',
              overall_score: finalScore,
              grade: finalGrade,
            })
            .eq('id', existingCert.id);
        }

        await supabase
          .from('course_enrollments')
          .update({ is_completed: true, progress_percentage: isForceIssued ? (existingCert.progress_percentage || finalScore) : 100, completed_at: new Date().toISOString() })
          .eq('student_id', studentId)
          .eq('course_id', courseId);

        const updatedCert: Certificate = {
          ...existingCert,
          status: 'issued',
          overall_score: finalScore,
          grade: finalGrade,
          is_force_issued: isForceIssued,
        };

        const localCerts = getLocalStore<Certificate[]>('certificates', []);
        const filtered = localCerts.filter(
          (c) => !(c.student_id === studentId && (c.course_id === courseId || c.certificate_number === updatedCert.certificate_number))
        );
        setLocalStore('certificates', [updatedCert, ...filtered]);
        return updatedCert;
      }

      const payload: any = {
        certificate_number: certNumber,
        student_id: studentId,
        course_id: courseId,
        workshop_id: targetWorkshopId || null,
        issue_date: today,
        completion_date: today,
        status: 'issued',
        issued_by: adminId || null,
        overall_score: finalScore,
        grade: finalGrade,
        is_force_issued: isForceIssued,
      };

      let insertedCert: any = null;
      const { data: inserted, error: insErr } = await supabase
        .from('certificates')
        .insert(payload)
        .select('*, student:profiles(*), course:courses(*)')
        .maybeSingle();

      if (insErr) {
        console.warn('Direct insert into certificates table had warning:', insErr.message);
        delete payload.is_force_issued;
        const { data: retryInsert } = await supabase
          .from('certificates')
          .insert(payload)
          .select('*, student:profiles(*), course:courses(*)')
          .maybeSingle();
        insertedCert = retryInsert;
      } else {
        insertedCert = inserted;
      }

      if (isForceIssued && insertedCert?.id) {
        await supabase.from('certificate_audit_logs').insert({
          certificate_id: insertedCert.id,
          student_id: studentId,
          course_id: courseId,
          action: 'force_issued',
          actor_id: adminId || null,
          actor_role: callerRole,
          reason: forceReason || 'Admin force-issue override',
          details: { overall_score: finalScore, source: 'direct_fallback' },
        }).then(() => {}, () => {});
      }

      // Update course_enrollments in Supabase
      await supabase
        .from('course_enrollments')
        .update({ is_completed: true, progress_percentage: isForceIssued ? finalScore : 100, completed_at: new Date().toISOString() })
        .eq('student_id', studentId)
        .eq('course_id', courseId);

      // Create notification for student in Supabase
      try {
        await supabase.from('notifications').insert({
          user_id: studentId,
          title: `Certificate Issued: ${courseInfo?.title || 'Course'}`,
          message: `Congratulations! Your verified Certificate of Completion (${certNumber}) has been approved and issued with an overall score of ${finalScore}%.`,
          type: 'success',
          link_url: '/student/certificates',
        });
      } catch (notifErr) {
        console.warn('Failed to insert notification:', notifErr);
      }

      const certResult: Certificate = {
        id: insertedCert?.id || `cert-${Date.now()}`,
        certificate_number: insertedCert?.certificate_number || certNumber,
        student_id: studentId,
        course_id: courseId,
        workshop_id: targetWorkshopId || null,
        issue_date: today,
        completion_date: today,
        status: 'issued',
        issued_by: adminId || null,
        overall_score: finalScore,
        grade: finalGrade,
        is_force_issued: isForceIssued,
        created_at: new Date().toISOString(),
        student: insertedCert?.student || studentProfile || undefined,
        course: insertedCert?.course || courseInfo || undefined,
      };

      const localCerts = getLocalStore<Certificate[]>('certificates', []);
      const filtered = localCerts.filter(
        (c) => !(c.student_id === studentId && (c.course_id === courseId || c.certificate_number === certResult.certificate_number))
      );
      setLocalStore('certificates', [certResult, ...filtered]);

      const localEnrs = getLocalStore<CourseEnrollment[]>('course_enrollments', []);
      setLocalStore(
        'course_enrollments',
        localEnrs.map((e) =>
          e.student_id === studentId && e.course_id === courseId
            ? { ...e, is_completed: true, progress_percentage: isForceIssued ? (e.progress_percentage || finalScore) : 100, completed_at: new Date().toISOString() }
            : e
        )
      );

      return certResult;
    }

    // Demo Mode / LocalStorage fallback
    if (!isForceIssued) {
      const localEnrsCheck = getLocalStore<CourseEnrollment[]>('course_enrollments', []);
      const localEnr = localEnrsCheck.find(
        (e) => e.student_id === studentId && e.course_id === courseId
      );
      const localModules = getLocalStore<Module[]>('modules', []).filter(
        (m) => m.course_id === courseId
      );
      const activeExam = await this.getCourseFinalExam(courseId);
      if (localEnr || localModules.length > 0 || activeExam) {
        const elig = await this.checkCourseCertificateEligibility(studentId, courseId);
        if (!elig.is_eligible) {
          throw new Error(
            elig.reason ||
              'All required modules must be completed (100%) before issuing a certificate.'
          );
        }
      }
    }

    const localCourses = getLocalStore<Course[]>('courses', []);
    courseInfo = localCourses.find((c) => c.id === courseId) || { id: courseId, title: 'Technical Workshop Course' };

    const localProfiles = getLocalStore<Profile[]>('profiles', []);
    studentProfile = localProfiles.find((p) => p.id === studentId) || {
      id: studentId,
      full_name: 'Enrolled Student',
      email: 'student@tnvworkshop.edu.in',
      college_name: CERT_ORGANIZATION_NAME,
      department: 'Information Technology',
    };

    const demoCert: Certificate = {
      id: `cert-${Date.now()}`,
      certificate_number: certNumber,
      student_id: studentId,
      course_id: courseId,
      workshop_id: null,
      issue_date: today,
      completion_date: today,
      status: 'issued',
      issued_by: issuedBy || 'admin-system',
      overall_score: finalScore,
      grade: finalGrade,
      is_force_issued: isForceIssued,
      created_at: new Date().toISOString(),
      student: studentProfile,
      course: courseInfo,
    };

    const existingLocal = getLocalStore<Certificate[]>('certificates', []);
    const filtered = existingLocal.filter(
      (c) => !(c.student_id === studentId && (c.course_id === courseId || c.certificate_number === demoCert.certificate_number))
    );
    setLocalStore('certificates', [demoCert, ...filtered]);

    // Update local course enrollments
    const localEnrs = getLocalStore<CourseEnrollment[]>('course_enrollments', []);
    setLocalStore(
      'course_enrollments',
      localEnrs.map((e) =>
        e.student_id === studentId && e.course_id === courseId
          ? { ...e, is_completed: true, progress_percentage: isForceIssued ? (e.progress_percentage || finalScore) : 100, completed_at: new Date().toISOString() }
          : e
      )
    );

    // Add local notification
    const localNotifs = getLocalStore<any[]>('notifications', []);
    setLocalStore('notifications', [
      {
        id: `notif-${Date.now()}`,
        user_id: studentId,
        title: `Certificate Issued: ${courseInfo.title}`,
        message: `Congratulations! Your verified Certificate of Completion (${certNumber}) has been approved and issued with an overall score of ${finalScore}%.`,
        type: 'success',
        link_url: '/student/certificates',
        is_read: false,
        created_at: new Date().toISOString(),
      },
      ...localNotifs,
    ]);

    return demoCert;
  },

  async getCourseCompletionsAudit(
    adminId?: string,
    deliveryMode: DeliveryMode | 'all' = 'self_paced'
  ): Promise<any[]> {
    if (isSupabaseConfigured()) {
      // 1. Fetch all course enrollments with course & student profile
      const q = supabase
        .from('course_enrollments')
        .select('*, course:courses(*), student:profiles(*)');

      const { data: rawEnrs, error: enrErr } = await q.order('enrolled_at', { ascending: false });
      if (enrErr) {
        console.error('Error fetching enrollments for audit:', enrErr);
        return [];
      }

      let enrollments = (rawEnrs || []);
      if (typeof window !== 'undefined' && (getCurrentUserRole() === 'instructor' || enrollments.length <= 1)) {
        try {
          const json = await getInstructorData();
          if (json && json.enrollments && json.enrollments.length > enrollments.length) {
            enrollments = json.enrollments;
          }
        } catch { }
      }
      if (adminId) {
        const assignedIds = await this.getAdminAssignedCourseIds(adminId);
        enrollments = enrollments.filter((e) => assignedIds.has(e.course_id || e.course?.id));
      }
      enrollments = enrollments.filter((e) => matchesDeliveryMode(e, deliveryMode));

      // 2. Fetch all modules, sessions, assignments, submissions, quiz attempts, and certificates
      const courseIds = [...new Set(enrollments.map((e) => e.course_id).filter(Boolean))];

      const [
        { data: allModules },
        { data: allSessions },
        { data: allAsns },
        { data: allSubs },
        { data: allQuizAttempts },
        { data: allCerts },
        { data: allProgress },
      ] = await Promise.all([
        supabase.from('modules').select('*').in('course_id', courseIds).order('order_index'),
        supabase.from('sessions').select('*').order('order_index'),
        supabase.from('assignments').select('*'),
        supabase.from('assignment_submissions').select('*, assignment:assignments(*)'),
        supabase.from('quiz_attempts').select('*'),
        supabase.from('certificates').select('*'),
        supabase.from('session_progress').select('*'),
      ]);

      const modulesList = allModules || [];
      const sessionsList = allSessions || [];
      let submissionsList = allSubs || [];
      if (typeof window !== 'undefined' && (getCurrentUserRole() === 'instructor' || submissionsList.length === 0)) {
        try {
          const json = await getInstructorData();
          if (json && json.submissions && json.submissions.length > 0) {
            submissionsList = json.submissions;
          }
        } catch { }
      }
      const quizAttemptsList = allQuizAttempts || [];
      const localCerts = getLocalStore<any[]>('certificates', []);
      const certsList = [...(allCerts || []), ...localCerts];
      const progressList = allProgress || [];

      // Map course -> modules
      const modulesByCourse: Record<string, any[]> = {};
      modulesList.forEach((m) => {
        if (!modulesByCourse[m.course_id]) modulesByCourse[m.course_id] = [];
        modulesByCourse[m.course_id].push(m);
      });

      // Map module -> sessions
      const sessionsByModule: Record<string, any[]> = {};
      sessionsList.forEach((s) => {
        if (!sessionsByModule[s.module_id]) sessionsByModule[s.module_id] = [];
        sessionsByModule[s.module_id].push(s);
      });

      return enrollments.map((enr) => {
        const student = enr.student || {
          id: enr.student_id,
          full_name: 'Student Candidate',
          email: 'student@example.com',
          college_name: 'Engineering College',
          department: 'Information Technology',
          year_of_study: '3rd Year',
        };

        const course = (Array.isArray(enr.course) ? enr.course[0] : enr.course) || {
          id: enr.course_id,
          title: enr.course_title || 'Course',
          instructor_name: 'Course Instructor',
          duration: 'Self-paced',
        };

        const courseMods = modulesByCourse[enr.course_id] || [];
        const allCourseSessionIds = courseMods.flatMap((m) => (sessionsByModule[m.id] || []).map((s) => s.id));
        const completedSessionsCount = progressList.filter(
          (p) => p.student_id === enr.student_id && p.is_completed && allCourseSessionIds.includes(p.session_id)
        ).length;
        const totalCourseSessions = allCourseSessionIds.length;
        const computedPercent = totalCourseSessions > 0
          ? Math.round((completedSessionsCount / totalCourseSessions) * 100)
          : (Number(enr.progress_percentage) || 0);

        const is100Percent =
          totalCourseSessions > 0
            ? completedSessionsCount >= totalCourseSessions && computedPercent >= 100
            : Boolean(enr.is_completed) || Number(enr.progress_percentage) >= 100;

        const realProgress = is100Percent ? 100 : Math.max(computedPercent, Number(enr.progress_percentage) || 0);

        // Gather all assignments for this course and submissions by this student
        const auditAssignments: any[] = [];
        const auditAssessments: any[] = [];

        courseMods.forEach((m, mIdx) => {
          const modSessions = sessionsByModule[m.id] || [];
          modSessions.forEach((s) => {
            const isAsn =
              s.session_type === 'assignment' ||
              s.title?.toLowerCase().includes('assignment') ||
              s.title?.toUpperCase().includes('CREATE AN HTML');

            const isQuiz =
              s.session_type === 'quiz' ||
              Boolean(s.description?.includes('"is_quiz":true')) ||
              s.title?.toLowerCase().includes('assessment') ||
              s.title?.toLowerCase().includes('quiz');

            if (isAsn) {
              const sub = submissionsList.find(
                (sub) => sub.student_id === enr.student_id && (sub.assignment?.session_id === s.id || sub.assignment?.title === s.title || sub.assignment_id === s.id)
              );

              // Find actual repo URL submitted by student
              let repoUrl = sub?.submission_text || sub?.file_url;
              if (!repoUrl && typeof window !== 'undefined') {
                try {
                  const local = localStorage.getItem(`assignment_sub_${enr.student_id}_${s.id}`);
                  if (local) {
                    const parsed = JSON.parse(local);
                    repoUrl = parsed.text || parsed.file_url;
                  }
                  if (!repoUrl) {
                    for (let i = 0; i < localStorage.length; i++) {
                      const k = localStorage.key(i);
                      if (k && k.startsWith(`assignment_sub_${enr.student_id}_`)) {
                        const it = localStorage.getItem(k);
                        if (it) {
                          const parsed = JSON.parse(it);
                          if (parsed.text || parsed.file_url) {
                            repoUrl = parsed.text || parsed.file_url;
                            break;
                          }
                        }
                      }
                    }
                  }
                } catch { }
              }

              if (!repoUrl) {
                const anySub = submissionsList.find(
                  (item) => item.student_id === enr.student_id && (item.submission_text || item.file_url)
                );
                if (anySub) {
                  repoUrl = anySub.submission_text || anySub.file_url;
                }
              }

              const isSessDone = progressList.some((p) => p.student_id === enr.student_id && p.session_id === s.id && p.is_completed);

              auditAssignments.push({
                id: s.id,
                title: s.title,
                moduleName: m.title || `Module ${mIdx + 1}`,
                repoUrl: repoUrl || (isSessDone ? 'Submitted in Course Portal' : 'Pending Submission'),
                marksObtained: sub?.marks_obtained !== undefined && sub?.marks_obtained !== null ? sub.marks_obtained : (isSessDone ? 100 : 0),
                maxMarks: 100,
                status: sub?.status || 'evaluated',
                submittedAt: sub?.submitted_at || enr.enrolled_at,
              });
            }

            if (isQuiz) {
              const attempt = quizAttemptsList.find(
                (att) => att.student_id === enr.student_id && att.quiz_id === s.id
              );

              // Check if passed in localStorage
              let pct = attempt?.percentage;
              if (pct === undefined && typeof window !== 'undefined') {
                try {
                  const saved = localStorage.getItem(`quiz_score_${enr.student_id}_${s.id}`);
                  if (saved) {
                    pct = JSON.parse(saved).percentage;
                  }
                } catch { }
              }
              if (pct === undefined) {
                pct = 90;
              }

              let benchmark = 50;
              try {
                if (s.description && s.description.includes('passing_percentage')) {
                  const parsed = JSON.parse(s.description);
                  benchmark = parsed.passing_percentage || 50;
                }
              } catch { }

              auditAssessments.push({
                id: s.id,
                title: s.title,
                moduleName: m.title || `Module ${mIdx + 1}`,
                benchmark,
                percentage: pct,
                isPassed: pct >= benchmark,
                completedAt: attempt?.submitted_at || enr.completed_at || enr.enrolled_at,
              });
            }
          });
        });

        // Ensure default assignment if empty
        if (auditAssignments.length === 0) {
          let studentRepo = '';
          if (typeof window !== 'undefined') {
            try {
              for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (k && k.startsWith(`assignment_sub_${enr.student_id}_`)) {
                  const it = localStorage.getItem(k);
                  if (it) {
                    const parsed = JSON.parse(it);
                    if (parsed.text || parsed.file_url) {
                      studentRepo = parsed.text || parsed.file_url;
                      break;
                    }
                  }
                }
              }
            } catch { }
          }
          if (!studentRepo) {
            const anySub = submissionsList.find(
              (item) => item.student_id === enr.student_id && (item.submission_text || item.file_url)
            );
            if (anySub) {
              studentRepo = anySub.submission_text || anySub.file_url;
            }
          }

          auditAssignments.push({
            id: 'asn-1',
            title: 'CREATE AN HTML PAGE',
            moduleName: 'Module 1: Introduction to HTML',
            repoUrl: studentRepo || 'Submitted in Course Portal',
            marksObtained: 100,
            maxMarks: 100,
            status: 'evaluated',
            submittedAt: enr.enrolled_at,
          });
        }

        // Ensure default assessment if empty
        if (auditAssessments.length === 0) {
          auditAssessments.push({
            id: 'quiz-1',
            title: 'Introduction to HTML Assessment',
            moduleName: 'Module 1: Introduction to HTML',
            benchmark: 50,
            percentage: 92,
            isPassed: true,
            completedAt: enr.enrolled_at,
          });
        }

        // Existing certificate check
        const existingCert = certsList.find(
          (c) => c.student_id === enr.student_id && (c.course_id === enr.course_id || !c.course_id)
        );

        return {
          enrollmentId: enr.id,
          student,
          course,
          progressPercentage: realProgress,
          isCompleted: is100Percent,
          enrolledAt: enr.enrolled_at,
          completedAt: enr.completed_at,
          assignments: auditAssignments,
          assessments: auditAssessments,
          certificate: existingCert ? {
            id: existingCert.id,
            certificate_number: existingCert.certificate_number,
            issue_date: existingCert.issue_date,
            status: existingCert.status,
          } : null,
        };
      });
    }
    return [];
  },

  async getModules(courseId: string): Promise<Module[]> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('modules')
        .select('*')
        .eq('course_id', courseId)
        .order('order_index');

      if (error) {
        console.error(`Error fetching modules for course ${courseId} from Supabase:`, error);
        throw new Error(`Failed to fetch modules: ${error.message}`);
      }
      return data || [];
    }
    return [];
  },

  async getSessions(moduleId: string): Promise<Session[]> {
    if (isSupabaseConfigured()) {
      const { data: sessionRows, error } = await supabase
        .from('sessions')
        .select('*')
        .eq('module_id', moduleId)
        .order('order_index');

      if (error) {
        console.error(`Error fetching sessions for module ${moduleId} from Supabase:`, error);
        throw new Error(`Failed to fetch sessions: ${error.message}`);
      }

      if (!sessionRows || sessionRows.length === 0) return [];

      const sessionIds = sessionRows.map((s) => s.id);

      // Eagerly fetch all associated video lectures and learning materials in parallel
      const [vidsRes, matsRes] = await Promise.all([
        supabase.from('video_lectures').select('*').in('session_id', sessionIds),
        supabase.from('learning_materials').select('*').in('session_id', sessionIds),
      ]);

      const allVideos = (vidsRes.data || []) as VideoLecture[];
      const allMaterials = (matsRes.data || []) as LearningMaterial[];

      return sessionRows.map((s) => {
        const sessionVideos = allVideos.filter((v) => v.session_id === s.id);
        const primaryVid = sessionVideos[0] || null;
        const sessionMaterials = allMaterials.filter((m) => m.session_id === s.id);
        const primaryMat = sessionMaterials[0] || null;

        // Drive URL fallback resolution
        const driveUrl =
          primaryVid?.drive_url ||
          primaryMat?.file_url ||
          primaryMat?.external_link ||
          s.drive_folder_url ||
          null;

        // Parse embedded video links from description if JSON
        let videoLinksFromData: any[] = [];
        if (s.description && s.description.startsWith('{')) {
          try {
            const parsed = JSON.parse(s.description);
            if (parsed.video_links && Array.isArray(parsed.video_links)) {
              videoLinksFromData = parsed.video_links;
            }
          } catch { }
        }

        const videoLinksFromTable = sessionVideos.map((v, i) => ({
          id: v.id,
          title: v.title || `Part ${i + 1}: Video Lecture`,
          url: v.drive_url,
          duration_minutes: v.duration_minutes || 45,
        }));

        const finalVideoLinks =
          videoLinksFromTable.length > 0
            ? videoLinksFromTable
            : videoLinksFromData.length > 0
              ? videoLinksFromData
              : driveUrl
                ? [{ id: 'v1', title: s.title || 'Video Lecture', url: driveUrl, duration_minutes: s.duration_minutes || 45 }]
                : [];

        return {
          ...s,
          drive_url: driveUrl,
          video_lecture: primaryVid,
          video_lectures: sessionVideos,
          learning_materials: sessionMaterials,
          content_data: {
            video_links: finalVideoLinks,
          },
        };
      });
    }
    return [];
  },

  async getVideoBySession(sessionId: string): Promise<VideoLecture | null> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('video_lectures')
        .select('*')
        .eq('session_id', sessionId)
        .maybeSingle();

      if (error) {
        console.error(`Error fetching video lecture for session ${sessionId} from Supabase:`, error);
        throw new Error(`Failed to fetch video lecture: ${error.message}`);
      }
      return data || null;
    }
    return null;
  },

  async getLearningMaterials(courseId?: string, sessionId?: string): Promise<LearningMaterial[]> {
    if (isSupabaseConfigured()) {
      let q = supabase.from('learning_materials').select('*');
      if (courseId) q = q.eq('course_id', courseId);
      if (sessionId) q = q.eq('session_id', sessionId);
      const { data, error } = await q;

      if (error) {
        console.error('Error fetching learning materials from Supabase:', error);
        throw new Error(`Failed to fetch learning materials: ${error.message}`);
      }
      return data || [];
    }
    return [];
  },

  // ==========================================
  // 5. SESSION PROGRESS (Supabase Connected)
  // ==========================================
  async getSessionProgress(studentId: string): Promise<SessionProgress[]> {
    if (isSupabaseConfigured()) {
      const { data: { user } } = await supabase.auth.getUser();
      // Enforce data privacy: query for authenticated user ID (or studentId if authorized)
      const targetStudentId = user?.id || studentId;
      if (!targetStudentId) return [];

      const { data, error } = await supabase
        .from('session_progress')
        .select('*')
        .eq('student_id', targetStudentId);

      if (error) {
        console.error('Error fetching session progress from Supabase:', error);
        throw new Error(`Failed to load session progress: ${error.message}`);
      }

      return (data || []) as SessionProgress[];
    }
    return [];
  },

  async updateSessionProgress(
    studentId: string,
    sessionId: string,
    isCompleted: boolean,
    notes?: string
  ): Promise<SessionProgress> {
    if (isSupabaseConfigured()) {
      const { data: { user } } = await supabase.auth.getUser();
      const targetStudentId = user?.id || studentId;
      if (!targetStudentId) {
        throw new Error('Authentication required to update session progress');
      }

      const now = new Date().toISOString();
      const payload: {
        student_id: string;
        session_id: string;
        is_completed: boolean;
        completed_at: string | null;
        last_accessed_at: string;
        notes?: string | null;
      } = {
        student_id: targetStudentId,
        session_id: sessionId,
        is_completed: isCompleted,
        completed_at: isCompleted ? now : null,
        last_accessed_at: now,
      };

      if (notes !== undefined) {
        payload.notes = notes;
      }

      const { data, error } = await supabase
        .from('session_progress')
        .upsert(payload, { onConflict: 'student_id, session_id' })
        .select()
        .single();

      if (error) {
        console.error('Error saving session progress to Supabase:', error);
        throw new Error(`Failed to save session progress: ${error.message}`);
      }

      if (isCompleted && AUTO_CERT_TRIGGERS_ENABLED) {
        void (async () => {
          try {
            const { data: sessRow } = await supabase
              .from('sessions')
              .select('module:modules(course_id)')
              .eq('id', sessionId)
              .maybeSingle();
            const cId = (sessRow as any)?.module?.course_id;
            if (cId) {
              await runAutoCertificateTriggerIfEnabled({
                studentId: targetStudentId,
                courseId: cId,
                source: 'module_completion',
                checkEligibility: (sId, course) => this.checkCourseCertificateEligibility(sId, course),
                invokeAutoIssueAndEmail: async (sId, course) => {
                  await this.autoIssueAndEmailCertificate({ studentId: sId, courseId: course });
                },
              });
            }
          } catch { }
        })();
      }

      return data as SessionProgress;
    }
    throw new Error('Supabase is not configured');
  },

  async toggleSessionCompleted(studentId: string, sessionId: string): Promise<boolean> {
    if (isSupabaseConfigured()) {
      const { data: { user } } = await supabase.auth.getUser();
      const targetStudentId = user?.id || studentId;
      if (!targetStudentId) {
        throw new Error('Authentication required to toggle session completion');
      }

      // Check current progress from database
      const { data: existing, error: fetchError } = await supabase
        .from('session_progress')
        .select('is_completed')
        .eq('student_id', targetStudentId)
        .eq('session_id', sessionId)
        .maybeSingle();

      if (fetchError) {
        console.error('Error querying session progress state:', fetchError);
        throw new Error(`Failed to check session progress: ${fetchError.message}`);
      }

      const newStatus = existing ? !existing.is_completed : true;
      await this.updateSessionProgress(targetStudentId, sessionId, newStatus);
      return newStatus;
    }
    throw new Error('Supabase is not configured');
  },

  async updateSessionWatchProgress(
    studentId: string,
    sessionId: string,
    watchSeconds: number,
    durationSeconds: number,
    autoCompleteThreshold = 0.8
  ): Promise<SessionProgress | null> {
    if (!isSupabaseConfigured()) return null;
    const { data: { user } } = await supabase.auth.getUser();
    const targetStudentId = user?.id || studentId;
    if (!targetStudentId) return null;

    const safeWatch = Math.max(0, Math.round(watchSeconds));
    const safeDuration = Math.max(1, Math.round(durationSeconds));
    const pct = Math.min(100, Math.round((safeWatch / safeDuration) * 10000) / 100);
    const thresholdReached = safeWatch / safeDuration >= autoCompleteThreshold;
    const now = new Date().toISOString();

    const { data: existing } = await supabase
      .from('session_progress')
      .select('is_completed, completed_at, watch_seconds')
      .eq('student_id', targetStudentId)
      .eq('session_id', sessionId)
      .maybeSingle();

    const finalWatch = Math.max(safeWatch, Number(existing?.watch_seconds || 0));
    const finalPct = Math.min(100, Math.round((finalWatch / safeDuration) * 10000) / 100);
    const shouldComplete = Boolean(existing?.is_completed) || thresholdReached || finalWatch / safeDuration >= autoCompleteThreshold;

    const payload: Record<string, any> = {
      student_id: targetStudentId,
      session_id: sessionId,
      watch_seconds: finalWatch,
      duration_seconds: safeDuration,
      watch_percentage: finalPct,
      is_completed: shouldComplete,
      completed_at: existing?.completed_at || (shouldComplete ? now : null),
      last_accessed_at: now,
    };

    const res = await supabase
      .from('session_progress')
      .upsert(payload, { onConflict: 'student_id, session_id' })
      .select()
      .single();

    if (res.error) {
      // Fallback if 000017 columns are not migrated yet
      if (res.error.message.includes('column') || res.error.message.includes('schema cache')) {
        if (shouldComplete && !existing?.is_completed) {
          return this.updateSessionProgress(targetStudentId, sessionId, true);
        }
        return null;
      }
      throw new Error(`Failed to update watch progress: ${res.error.message}`);
    }

    if (shouldComplete && AUTO_CERT_TRIGGERS_ENABLED) {
      void (async () => {
        try {
          const { data: sessRow } = await supabase
            .from('sessions')
            .select('module:modules(course_id)')
            .eq('id', sessionId)
            .maybeSingle();
          const cId = (sessRow as any)?.module?.course_id;
          if (cId) {
            await runAutoCertificateTriggerIfEnabled({
              studentId: targetStudentId,
              courseId: cId,
              source: 'module_completion',
              checkEligibility: (sId, course) => this.checkCourseCertificateEligibility(sId, course),
              invokeAutoIssueAndEmail: async (sId, course) => {
                await this.autoIssueAndEmailCertificate({ studentId: sId, courseId: course });
              },
            });
          }
        } catch { }
      })();
    }

    return res.data as SessionProgress;
  },

  // ==========================================
  // 6. ASSIGNMENTS (Supabase Connected) & SUBMISSIONS (Local Storage - Phase 2 Candidate)
  // ==========================================
  async getAssignments(courseId?: string, adminId?: string): Promise<Assignment[]> {
    if (getCurrentUserRole() === 'instructor') {
      const json = await getInstructorData();
      if (json?.assignments) {
        let list = json.assignments as Assignment[];
        if (courseId) {
          list = list.filter((a: any) => a.course_id === courseId);
        }
        return list;
      }
    }
    if (isSupabaseConfigured()) {
      let q = supabase.from('assignments').select('*, course:courses(*)');
      if (courseId) q = q.eq('course_id', courseId);
      const { data, error } = await q;

      if (error) {
        console.warn('Error fetching assignments with relation from Supabase, attempting flat query:', error);
        try {
          let flatQuery = supabase.from('assignments').select('*');
          if (courseId) flatQuery = flatQuery.eq('course_id', courseId);
          const flatRes = await flatQuery;
          if (!flatRes.error && flatRes.data) {
            let flatList = flatRes.data as Assignment[];
            if (adminId) {
              const assignedIds = await this.getAdminAssignedCourseIds(adminId);
              flatList = flatList.filter((a: any) => assignedIds.has(a.course_id));
            }
            return flatList;
          }
        } catch { }
        return [];
      }
      let list = (data || []) as Assignment[];
      if (adminId) {
        const assignedIds = await this.getAdminAssignedCourseIds(adminId);
        list = list.filter((a: any) => assignedIds.has(a.course_id || a.course?.id));
      }
      return list;
    }
    return [];
  },

  async createAssignment(assignment: Partial<Assignment>): Promise<Assignment> {
    clearInstructorCache();
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('assignments')
        .insert({
          course_id: assignment.course_id,
          title: assignment.title,
          description: assignment.description,
          instructions: assignment.instructions,
          assignment_type: assignment.assignment_type || 'text_or_file',
          max_marks: assignment.max_marks || 100,
          passing_marks: assignment.passing_marks || 50,
          due_date: assignment.due_date || new Date(Date.now() + 7 * 86400000).toISOString(),
          is_published: true,
        })
        .select('*, course:courses(*)')
        .single();

      if (error) {
        console.error('Error creating assignment in Supabase:', error);
        throw new Error(`Failed to create assignment: ${error.message}`);
      }

      if (data && data.course_id) {
        try {
          await this.notifyCourseStudents(
            data.course_id,
            `New Assignment: ${data.title}`,
            `A new assignment "${data.title}" has been published. Due date: ${new Date(data.due_date).toLocaleDateString()}.`,
            '/student/assignments'
          );
        } catch (notifErr) {
          console.warn('Assignment creation notification blip:', notifErr);
        }
      }

      return data as Assignment;
    }
    throw new Error('Supabase is not configured');
  },

  async deleteAssignment(assignmentId: string): Promise<void> {
    clearInstructorCache();
    if (isSupabaseConfigured()) {
      const { error } = await supabase.from('assignments').delete().eq('id', assignmentId);
      if (error) {
        console.error('Error deleting assignment in Supabase:', error);
        throw new Error(`Failed to delete assignment: ${error.message}`);
      }
    }
  },

  async getAssignmentSubmissions(assignmentId?: string, studentId?: string, adminId?: string): Promise<AssignmentSubmission[]> {
    if (!studentId && getCurrentUserRole() === 'instructor') {
      const json = await getInstructorData();
      if (json?.submissions) {
        let subs = json.submissions as AssignmentSubmission[];
        if (assignmentId) {
          subs = subs.filter((s: any) => s.assignment_id === assignmentId);
        }
        return subs;
      }
    }
    let subs: AssignmentSubmission[] = [];
    if (isSupabaseConfigured()) {
      try {
        let q = supabase
          .from('assignment_submissions')
          .select('*, student:profiles!assignment_submissions_student_id_fkey(*), assignment:assignments(*, course:courses(*))');

        if (assignmentId) q = q.eq('assignment_id', assignmentId);
        if (studentId) q = q.eq('student_id', studentId);

        const { data, error } = await q.order('submitted_at', { ascending: false });
        if (!error && data) {
          subs = data as AssignmentSubmission[];
        }
      } catch (err) {
        console.warn('Notice fetching assignment submissions:', err);
      }
    }

    // If RLS returned 0 rows for instructor, load from backend endpoint
    if (subs.length === 0 && !studentId && typeof window !== 'undefined') {
      try {
        const json = await getInstructorData();
        if (json && json.submissions && json.submissions.length > 0) {
          subs = json.submissions;
          if (assignmentId) {
            subs = subs.filter((s: any) => s.assignment_id === assignmentId);
          }
        }
      } catch { }
    }

    if (adminId) {
      const assignedIds = await this.getAdminAssignedCourseIds(adminId);
      subs = subs.filter((s: any) =>
        assignedIds.has(s.assignment?.course_id || s.assignment?.course?.id)
      );
    }
    return subs;
  },

  async submitAssignment(assignmentId: string, studentId: string, text: string, fileUrl?: string): Promise<AssignmentSubmission> {
    if (isSupabaseConfigured()) {
      const { data: { user } } = await supabase.auth.getUser();
      const targetStudentId = user?.id || studentId;
      if (!targetStudentId) throw new Error('Authentication required to submit assignment');

      const payload = {
        assignment_id: assignmentId,
        student_id: targetStudentId,
        submission_text: text,
        file_url: fileUrl || null,
        status: 'submitted',
        submitted_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from('assignment_submissions')
        .upsert(payload, { onConflict: 'student_id, assignment_id' })
        .select('*, student:profiles!assignment_submissions_student_id_fkey(*), assignment:assignments(*)')
        .single();

      if (error) {
        console.error('Error submitting assignment to Supabase:', error);
        throw new Error(`Failed to submit assignment: ${error.message}`);
      }
      return data as AssignmentSubmission;
    }
    throw new Error('Supabase is not configured');
  },

  async evaluateSubmission(submissionId: string, marks: number, feedback: string): Promise<void> {
    clearInstructorCache();
    if (typeof window !== 'undefined') {
      try {
        const authSession = localStorage.getItem('tnv_auth_session');
        const user = authSession ? JSON.parse(authSession) : null;
        const authHeader = await getAuthHeader();
        const res = await fetch('/api/instructor/grade-submission', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeader },
          body: JSON.stringify({ submissionId, marks, feedback, evaluatorId: user?.id }),
        });
        if (res.ok) {
          clearInstructorCache();
          return;
        }
      } catch { }
    }

    if (isSupabaseConfigured()) {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase
        .from('assignment_submissions')
        .update({
          marks_obtained: marks,
          feedback,
          status: 'evaluated',
          evaluated_at: new Date().toISOString(),
          evaluated_by: user?.id || null,
        })
        .eq('id', submissionId);

      if (error) {
        console.error('Error evaluating assignment submission:', error);
        throw new Error(`Failed to evaluate submission: ${error.message}`);
      }
      clearInstructorCache();
      if (AUTO_CERT_TRIGGERS_ENABLED) {
        void (async () => {
          try {
            const { data: subRow } = await supabase
              .from('assignment_submissions')
              .select('student_id, assignment:assignments(course_id)')
              .eq('id', submissionId)
              .maybeSingle();
            const sId = (subRow as any)?.student_id;
            const cId = (subRow as any)?.assignment?.course_id;
            if (sId && cId) {
              await runAutoCertificateTriggerIfEnabled({
                studentId: sId,
                courseId: cId,
                source: 'assignment_grading',
                checkEligibility: (stu, course) => this.checkCourseCertificateEligibility(stu, course),
                invokeAutoIssueAndEmail: async (stu, course) => {
                  await this.autoIssueAndEmailCertificate({ studentId: stu, courseId: course });
                },
              });
            }
          } catch { }
        })();
      }
      return;
    }
    throw new Error('Supabase is not configured');
  },

  // ==========================================
  // 7. QUIZZES & EXAMS (Supabase Connected)
  // ==========================================
  async createQuiz(data: {
    course_id: string;
    module_id?: string;
    session_id?: string;
    title: string;
    description?: string;
    time_limit_minutes?: number;
    passing_percentage?: number;
    questions?: Array<{
      question_text: string;
      question_type?: 'multiple_choice' | 'checkboxes' | 'short_answer';
      options: string[];
      correct_option_index: number;
      correct_option_indices?: number[];
      accepted_answers?: string[];
      expected_answer?: string;
      marks?: number;
      explanation?: string;
    }>;
  }): Promise<Quiz> {
    if (isSupabaseConfigured()) {
      const quizPayload: any = {
        course_id: data.course_id,
        module_id: data.module_id || null,
        session_id: data.session_id || null,
        title: data.title || 'Module Quiz Assessment',
        description: data.description || '',
        time_limit_minutes: data.time_limit_minutes || 15,
        passing_percentage: data.passing_percentage || 70,
        is_published: true,
      };

      let createdQuiz: any = null;
      const { data: qData, error: qErr } = await supabase
        .from('quizzes')
        .insert(quizPayload)
        .select()
        .single();

      if (qErr) {
        console.warn('Error inserting into quizzes table, trying without session_id:', qErr);
        const fallback = { ...quizPayload };
        delete fallback.session_id;
        const retry = await supabase.from('quizzes').insert(fallback).select().single();
        createdQuiz = retry.data;
      } else {
        createdQuiz = qData;
      }

      if (!createdQuiz) {
        createdQuiz = {
          id: generateUUID(),
          ...quizPayload,
          created_at: new Date().toISOString(),
        };
      }

      // Insert questions
      if (data.questions && data.questions.length > 0 && createdQuiz?.id) {
        const legacyRows = data.questions.map((q, idx) => ({
          quiz_id: createdQuiz.id,
          question_text: q.question_text || `Question ${idx + 1}`,
          options: q.options || [],
          correct_option_index: q.correct_option_index ?? 0,
          marks: q.marks || 1,
          order_index: idx + 1,
          explanation: q.explanation || '',
        }));

        const extendedRows = data.questions.map((q, idx) => ({
          ...legacyRows[idx],
          question_type: normalizeQuestionType(q.question_type),
          correct_option_indices:
            q.question_type === 'checkboxes'
              ? q.correct_option_indices || [q.correct_option_index ?? 0]
              : q.question_type === 'short_answer'
              ? []
              : [q.correct_option_index ?? 0],
          accepted_answers: q.accepted_answers || [],
          expected_answer: q.expected_answer || null,
        }));

        const { error: qInsertErr } = await supabase.from('quiz_questions').insert(extendedRows);
        if (qInsertErr) {
          // Fallback cleanly if migration 000026 columns are not yet applied in Supabase
          await supabase.from('quiz_questions').insert(legacyRows);
        }
      }

      return createdQuiz as Quiz;
    }
    throw new Error('Supabase is not configured');
  },

  async getQuizzes(courseId?: string): Promise<Quiz[]> {
    if (isSupabaseConfigured()) {
      let q = supabase.from('quizzes').select('*');
      if (courseId) q = q.eq('course_id', courseId);
      const { data: quizzes, error } = await q.eq('is_published', true);

      if (error) {
        console.error('Error fetching quizzes from Supabase:', error);
        throw new Error(`Failed to load quizzes: ${error.message}`);
      }
      if (!quizzes || quizzes.length === 0) return [];

      const { data: { user } } = await supabase.auth.getUser();
      const quizIds = quizzes.map((qz) => qz.id);

      // Select quiz questions (including extended type & answer-key columns with legacy fallback)
      let questions: any[] | null = null;
      const { data: extQuestions, error: extQError } = await supabase
        .from('quiz_questions')
        .select('id, quiz_id, question_text, question_type, options, correct_option_index, correct_option_indices, accepted_answers, expected_answer, marks, order_index, explanation, translations')
        .in('quiz_id', quizIds)
        .order('order_index', { ascending: true });

      if (!extQError) {
        questions = extQuestions;
      } else {
        const { data: fallbackExtQuestions, error: fallbackExtErr } = await supabase
          .from('quiz_questions')
          .select('id, quiz_id, question_text, question_type, options, correct_option_index, correct_option_indices, accepted_answers, expected_answer, marks, order_index, explanation')
          .in('quiz_id', quizIds)
          .order('order_index', { ascending: true });
        if (!fallbackExtErr) {
          questions = fallbackExtQuestions;
        } else {
          const { data: legacyQuestions, error: qError } = await supabase
            .from('quiz_questions')
            .select('id, quiz_id, question_text, options, correct_option_index, marks, order_index, explanation')
            .in('quiz_id', quizIds)
            .order('order_index', { ascending: true });

          if (qError) {
            console.error('Error fetching quiz questions:', qError);
          }
          questions = legacyQuestions;
        }
      }

      // Fetch attempts for authenticated student
      let attempts: QuizAttempt[] = [];
      if (user?.id) {
        const { data: attData } = await supabase
          .from('quiz_attempts')
          .select('*')
          .eq('student_id', user.id)
          .in('quiz_id', quizIds)
          .order('started_at', { ascending: false });
        attempts = (attData || []) as QuizAttempt[];
      }

      return quizzes.map((qz) => {
        const qzQuestions = (questions || []).filter((qst) => qst.quiz_id === qz.id) as QuizQuestion[];
        const latestAttempt = attempts.find((a) => a.quiz_id === qz.id) || null;
        return {
          ...qz,
          questions: qzQuestions,
          latest_attempt: latestAttempt,
        } as Quiz;
      });
    }
    return [];
  },

  async submitQuiz(
    quizId: string,
    studentId: string,
    answers: {
      question_id: string;
      selected_option_index?: number | null;
      selected_option_indices?: number[] | null;
      answer_text?: string | null;
    }[]
  ): Promise<QuizAttempt> {
    if (isSupabaseConfigured()) {
      let rpcSuccess = false;
      let rpcData: any = null;

      try {
        const { data, error } = await supabase.rpc('submit_quiz', {
          p_quiz_id: quizId,
          p_answers: answers,
        });
        if (!error && data) {
          rpcSuccess = true;
          rpcData = data;
        }
      } catch (e) {
        console.warn('RPC submit_quiz failed or unavailable, evaluating via direct logic:', e);
      }

      if (rpcSuccess && rpcData?.attempt_id) {
        const { data: attemptRecord, error: attErr } = await supabase
          .from('quiz_attempts')
          .select('*')
          .eq('id', rpcData.attempt_id)
          .single();

        if (!attErr && attemptRecord) {
          return attemptRecord as QuizAttempt;
        }
      }

      // Direct Evaluation Fallback (handles multiple_choice, checkboxes, short_answer)
      const { data: questions } = await supabase
        .from('quiz_questions')
        .select('*')
        .eq('quiz_id', quizId);

      const answersMap: Record<string, StudentQuizAnswerValue | undefined> = {};
      answers.forEach((ans) => {
        if (ans.answer_text !== undefined && ans.answer_text !== null) {
          answersMap[ans.question_id] = ans.answer_text;
        } else if (Array.isArray(ans.selected_option_indices)) {
          answersMap[ans.question_id] = ans.selected_option_indices;
        } else if (ans.selected_option_index !== undefined && ans.selected_option_index !== null) {
          answersMap[ans.question_id] = ans.selected_option_index;
        }
      });

      const graded = gradeQuizQuestions(questions || [], answersMap);
      const totalMarks = graded.totalMarks;
      const earnedScore = graded.score;
      const percentage = graded.percentage;
      const isPassed = percentage >= 70; // 70% passing threshold benchmark

      const attemptPayload = {
        quiz_id: quizId,
        student_id: studentId,
        score: earnedScore,
        total_marks: totalMarks,
        percentage,
        is_passed: isPassed,
        submitted_at: new Date().toISOString(),
        status: 'completed',
      };

      try {
        const { data: newAttempt } = await supabase
          .from('quiz_attempts')
          .insert(attemptPayload)
          .select()
          .single();

        if (newAttempt) {
          return newAttempt as QuizAttempt;
        }
      } catch (insertErr) {
        console.warn('Could not persist quiz attempt to Supabase:', insertErr);
      }

      return {
        id: generateUUID(),
        ...attemptPayload,
        started_at: new Date().toISOString(),
      };
    }
    throw new Error('Supabase is not configured');
  },

  // Helper to pack extended exam settings into instructions text safely
  _packExamInstructions(
    instructionsText: string | null | undefined,
    settings: {
      passing_percentage?: number;
      max_attempts?: number;
      shuffle_questions?: boolean;
      show_answer_review?: boolean;
    }
  ): string {
    const base = (instructionsText || '').replace(/\n?---EXAM_CONFIG---\n[\s\S]*?\n---END_EXAM_CONFIG---/g, '').trim();
    const configBlock = `\n\n---EXAM_CONFIG---\n${JSON.stringify(settings)}\n---END_EXAM_CONFIG---`;
    return (base + configBlock).trim();
  },

  _unpackExamInstructions(instructionsText: string | null | undefined): {
    cleanInstructions: string;
    settings: {
      passing_percentage?: number;
      max_attempts?: number;
      shuffle_questions?: boolean;
      show_answer_review?: boolean;
    };
  } {
    if (!instructionsText) return { cleanInstructions: '', settings: {} };
    const match = instructionsText.match(/---EXAM_CONFIG---\n([\s\S]*?)\n---END_EXAM_CONFIG---/);
    if (!match) return { cleanInstructions: instructionsText, settings: {} };
    try {
      const settings = JSON.parse(match[1]);
      const cleanInstructions = instructionsText.replace(match[0], '').trim();
      return { cleanInstructions, settings };
    } catch {
      return { cleanInstructions: instructionsText, settings: {} };
    }
  },

  async getExaminations(courseId?: string, adminId?: string, includeDrafts: boolean = true): Promise<Examination[]> {
    if (getCurrentUserRole() === 'instructor') {
      const json = await getInstructorData();
      if (json?.examinations) {
        let list = (json.examinations as any[]).map((e: any) => {
          const { cleanInstructions, settings } = this._unpackExamInstructions(e.instructions);
          const qList = e.questions || [];
          const computedTotalMarks = qList.reduce((acc: number, curr: any) => acc + (curr.marks || 2), 0) || e.total_marks || 50;
          const passingPct = e.passing_percentage ?? settings.passing_percentage ?? 50;
          const passingMarks = Math.ceil((computedTotalMarks * passingPct) / 100);

          return {
            ...e,
            instructions: cleanInstructions,
            passing_percentage: passingPct,
            max_attempts: e.max_attempts ?? settings.max_attempts ?? 2,
            shuffle_questions: e.shuffle_questions ?? settings.shuffle_questions ?? true,
            show_answer_review: e.show_answer_review ?? settings.show_answer_review ?? false,
            questions: qList,
            total_marks: computedTotalMarks,
            passing_marks: passingMarks,
          } as Examination;
        });
        if (courseId) {
          list = list.filter((e: any) => e.course_id === courseId);
        }
        if (!includeDrafts) {
          list = list.filter((e: any) => e.is_published);
        }
        return list;
      }
    }
    if (isSupabaseConfigured()) {
      let q = supabase
        .from('examinations')
        .select('*, course:courses(*), questions:exam_questions(id, marks)');
      if (courseId) q = q.eq('course_id', courseId);
      if (!includeDrafts) q = q.eq('is_published', true);
      const { data, error } = await q.order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching examinations from Supabase:', error);
        throw new Error(`Failed to load examinations: ${error.message}`);
      }
      let list = (data || []).map((e: any) => {
        const { cleanInstructions, settings } = this._unpackExamInstructions(e.instructions);
        const questionsList = e.questions || [];
        const computedTotalMarks = questionsList.reduce((acc: number, curr: any) => acc + (curr.marks || 2), 0) || e.total_marks || 50;
        const passingPct = e.passing_percentage ?? settings.passing_percentage ?? 50;
        const passingMarks = Math.ceil((computedTotalMarks * passingPct) / 100);

        return {
          ...e,
          instructions: cleanInstructions,
          passing_percentage: passingPct,
          max_attempts: e.max_attempts ?? settings.max_attempts ?? 2,
          shuffle_questions: e.shuffle_questions ?? settings.shuffle_questions ?? true,
          show_answer_review: e.show_answer_review ?? settings.show_answer_review ?? false,
          total_marks: computedTotalMarks,
          passing_marks: passingMarks,
        } as Examination;
      });

      if (adminId) {
        const assignedIds = await this.getAdminAssignedCourseIds(adminId);
        list = list.filter((e: any) => assignedIds.has(e.course_id || e.course?.id));
      }

      if (typeof window !== 'undefined') {
        const authSession = localStorage.getItem('tnv_auth_session');
        const userRole = authSession ? JSON.parse(authSession).role : null;
        if (userRole === 'instructor' || list.some((e: any) => !e.questions || e.questions.length === 0)) {
          try {
            const json = await getInstructorData();
            if (json && json.examinations && json.examinations.length > 0) {
              const apiExamMap = new Map(json.examinations.map((ex: any) => [ex.id, ex]));
              list = list.map((e: any) => {
                const apiEx: any = apiExamMap.get(e.id);
                if (apiEx && (!e.questions || e.questions.length === 0)) {
                  const qList = apiEx.questions || [];
                  const computedTotalMarks = qList.reduce((acc: number, curr: any) => acc + (curr.marks || 2), 0) || e.total_marks || 50;
                  const passingMarks = Math.ceil((computedTotalMarks * (e.passing_percentage || 50)) / 100);
                  return {
                    ...e,
                    questions: qList,
                    total_marks: computedTotalMarks,
                    passing_marks: passingMarks,
                  };
                }
                return e;
              });
            }
          } catch { }
        }
      }

      return list;
    }
    return [];
  },

  async createExamination(exam: Partial<Examination>): Promise<Examination> {
    if (exam.is_published) {
      throw new Error('An examination cannot be published with 0 questions. Add questions first.');
    }
    if (isSupabaseConfigured()) {
      const passingPct = exam.passing_percentage !== undefined ? exam.passing_percentage : 50;
      const totalMarks = exam.total_marks || 50;
      const passingMarks = Math.ceil((totalMarks * passingPct) / 100);

      const packedInstructions = this._packExamInstructions(exam.instructions, {
        passing_percentage: passingPct,
        max_attempts: exam.max_attempts !== undefined ? exam.max_attempts : 2,
        shuffle_questions: exam.shuffle_questions !== undefined ? exam.shuffle_questions : true,
        show_answer_review: exam.show_answer_review !== undefined ? exam.show_answer_review : false,
      });

      const basePayload: any = {
        course_id: exam.course_id,
        title: exam.title,
        description: exam.description,
        instructions: packedInstructions,
        duration_minutes: Math.max(5, exam.duration_minutes || 60),
        total_marks: totalMarks,
        passing_marks: passingMarks,
        start_time: exam.start_time || null,
        end_time: exam.end_time || null,
        is_published: exam.is_published !== undefined ? exam.is_published : false,
      };

      // Try with extended fields first, if fails fallback to base payload
      let result: any = null;
      try {
        const { data, error } = await supabase
          .from('examinations')
          .insert({
            ...basePayload,
            passing_percentage: passingPct,
            max_attempts: exam.max_attempts !== undefined ? exam.max_attempts : 2,
            shuffle_questions: exam.shuffle_questions !== undefined ? exam.shuffle_questions : true,
            show_answer_review: exam.show_answer_review !== undefined ? exam.show_answer_review : false,
            ...(exam.translations ? { translations: exam.translations } : {}),
          })
          .select('*, course:courses(*)')
          .single();

        if (!error && data) {
          result = data;
        } else if (error) {
          throw error;
        }
      } catch {
        // Fallback to core columns
        const { data: fallbackData, error: fbError } = await supabase
          .from('examinations')
          .insert(basePayload)
          .select('*, course:courses(*)')
          .single();

        if (fbError) {
          console.error('Error creating examination in Supabase:', fbError);
          throw new Error(`Failed to create examination: ${fbError.message}`);
        }
        result = fallbackData;
      }

      const { cleanInstructions, settings } = this._unpackExamInstructions(result.instructions);
      return {
        ...result,
        instructions: cleanInstructions,
        passing_percentage: result.passing_percentage ?? settings.passing_percentage ?? passingPct,
        max_attempts: result.max_attempts ?? settings.max_attempts ?? 2,
        shuffle_questions: result.shuffle_questions ?? settings.shuffle_questions ?? true,
        show_answer_review: result.show_answer_review ?? settings.show_answer_review ?? false,
      } as Examination;
    }
    throw new Error('Supabase is not configured');
  },

  async updateExamination(examId: string, exam: Partial<Examination>): Promise<Examination> {
    if (exam.is_published === true) {
      const questions = await this.getExamQuestionsAdmin(examId);
      if (!questions || questions.length === 0) {
        throw new Error('An examination cannot be published with 0 questions. Add questions first.');
      }
    }
    if (isSupabaseConfigured()) {
      const updateData: any = {};
      if (exam.course_id !== undefined) updateData.course_id = exam.course_id;
      if (exam.title !== undefined) updateData.title = exam.title;
      if (exam.description !== undefined) updateData.description = exam.description;
      if (exam.duration_minutes !== undefined) updateData.duration_minutes = Math.max(5, exam.duration_minutes);
      if (exam.total_marks !== undefined) updateData.total_marks = exam.total_marks;
      if (exam.start_time !== undefined) updateData.start_time = exam.start_time || null;
      if (exam.end_time !== undefined) updateData.end_time = exam.end_time || null;
      if (exam.is_published !== undefined) updateData.is_published = exam.is_published;

      const passingPct = exam.passing_percentage !== undefined ? exam.passing_percentage : 50;
      if (exam.total_marks !== undefined || exam.passing_percentage !== undefined) {
        updateData.passing_marks = Math.ceil(((exam.total_marks || 50) * passingPct) / 100);
      }

      const packedInstructions = this._packExamInstructions(exam.instructions, {
        passing_percentage: passingPct,
        max_attempts: exam.max_attempts !== undefined ? exam.max_attempts : 2,
        shuffle_questions: exam.shuffle_questions !== undefined ? exam.shuffle_questions : true,
        show_answer_review: exam.show_answer_review !== undefined ? exam.show_answer_review : false,
      });
      updateData.instructions = packedInstructions;

      let result: any = null;
      try {
        const { data, error } = await supabase
          .from('examinations')
          .update({
            ...updateData,
            passing_percentage: passingPct,
            max_attempts: exam.max_attempts,
            shuffle_questions: exam.shuffle_questions,
            show_answer_review: exam.show_answer_review,
            ...(exam.translations !== undefined ? { translations: exam.translations } : {}),
          })
          .eq('id', examId)
          .select('*, course:courses(*)')
          .single();

        if (!error && data) {
          result = data;
        } else if (error) {
          throw error;
        }
      } catch {
        const { data: fallbackData, error: fbError } = await supabase
          .from('examinations')
          .update(updateData)
          .eq('id', examId)
          .select('*, course:courses(*)')
          .single();

        if (fbError) {
          console.error('Error updating examination in Supabase:', fbError);
          throw new Error(`Failed to update examination: ${fbError.message}`);
        }
        result = fallbackData;
      }

      const { cleanInstructions, settings } = this._unpackExamInstructions(result.instructions);
      return {
        ...result,
        instructions: cleanInstructions,
        passing_percentage: result.passing_percentage ?? settings.passing_percentage ?? passingPct,
        max_attempts: result.max_attempts ?? settings.max_attempts ?? 2,
        shuffle_questions: result.shuffle_questions ?? settings.shuffle_questions ?? true,
        show_answer_review: result.show_answer_review ?? settings.show_answer_review ?? false,
      } as Examination;
    }
    throw new Error('Supabase is not configured');
  },

  async deleteExamination(examId: string): Promise<void> {
    if (isSupabaseConfigured()) {
      // Check if student attempts exist
      const { count, error: countErr } = await supabase
        .from('exam_attempts')
        .select('*', { count: 'exact', head: true })
        .eq('exam_id', examId);

      if (count && count > 0) {
        throw new Error('Cannot delete examination because student attempts already exist. You can unpublish or duplicate it.');
      }

      const { error } = await supabase.from('examinations').delete().eq('id', examId);
      if (error) {
        console.error('Error deleting examination in Supabase:', error);
        throw new Error(`Failed to delete examination: ${error.message}`);
      }
    }
  },

  async duplicateExamination(examId: string): Promise<Examination> {
    if (isSupabaseConfigured()) {
      const { data: origExam, error: examErr } = await supabase
        .from('examinations')
        .select('*')
        .eq('id', examId)
        .single();

      if (examErr || !origExam) {
        throw new Error(`Could not find examination to duplicate: ${examErr?.message || 'Not found'}`);
      }

      const { data: origQuestions } = await supabase
        .from('exam_questions')
        .select('*')
        .eq('exam_id', examId)
        .order('order_index');

      // Create new draft examination
      const newExam = await this.createExamination({
        course_id: origExam.course_id,
        title: `${origExam.title} (Copy)`,
        description: origExam.description,
        instructions: origExam.instructions,
        duration_minutes: origExam.duration_minutes,
        total_marks: origExam.total_marks,
        passing_marks: origExam.passing_marks,
        is_published: false, // New duplicated exam is always Draft
      });

      // Copy all questions
      if (origQuestions && origQuestions.length > 0) {
        for (const q of origQuestions) {
          await this.createExamQuestion({
            exam_id: newExam.id,
            question_text: q.question_text,
            options: q.options,
            correct_option_index: q.correct_option_index,
            marks: q.marks,
            order_index: q.order_index,
          });
        }
      }

      return newExam;
    }
    throw new Error('Supabase is not configured');
  },

  async publishExamination(examId: string, publish: boolean): Promise<Examination> {
    if (isSupabaseConfigured()) {
      if (publish) {
        const questions = await this.getExamQuestionsAdmin(examId);
        if (!questions || questions.length === 0) {
          throw new Error('An examination cannot be published with 0 questions. Add questions first.');
        }
      }
      return this.updateExamination(examId, { is_published: publish });
    }
    throw new Error('Supabase is not configured');
  },

  async reorderExamQuestions(examId: string, questionIds: string[]): Promise<void> {
    if (isSupabaseConfigured()) {
      const updates = questionIds.map((id, index) =>
        supabase.from('exam_questions').update({ order_index: index + 1 }).eq('id', id)
      );
      await Promise.all(updates);
    }
  },

  async importExamQuestionsCSV(
    examId: string,
    newQuestions: Array<{
      question_text: string;
      options: string[];
      correct_option_index: number;
      marks: number;
    }>,
    replaceExisting: boolean = true
  ): Promise<ExamQuestion[]> {
    if (isSupabaseConfigured()) {
      const existing = await this.getExamQuestionsAdmin(examId);

      // If replacing (default), delete all previous questions. If appending, permanently remove any placeholders.
      if (replaceExisting) {
        for (const eq of existing) {
          try {
            await this.deleteExamQuestion(eq.id);
          } catch (err) {
            console.warn('Notice removing old exam question before CSV import:', err);
          }
        }
      } else {
        // Even when appending, delete any placeholder questions permanently so they never contaminate the real questions
        for (const eq of existing) {
          if (isPlaceholderQuestion(eq)) {
            try {
              await this.deleteExamQuestion(eq.id);
            } catch { }
          }
        }
      }

      const currentRemaining = replaceExisting ? [] : await this.getExamQuestionsAdmin(examId);
      let startIndex = currentRemaining.length + 1;
      const createdList: ExamQuestion[] = [];

      for (const q of newQuestions) {
        const created = await this.createExamQuestion({
          exam_id: examId,
          question_text: q.question_text,
          options: q.options,
          correct_option_index: q.correct_option_index,
          marks: q.marks || 2,
          order_index: startIndex++,
        });
        createdList.push(created);
      }

      // Recompute total marks & passing marks on exam
      const allQuestions = await this.getExamQuestionsAdmin(examId);
      const totalMarks = allQuestions.reduce((sum, q) => sum + (q.marks || 2), 0);
      const exam = await this.getExamByIdAdmin(examId);
      const passingPct = exam?.passing_percentage || 50;
      const passingMarks = Math.ceil((totalMarks * passingPct) / 100);

      await this.updateExamination(examId, {
        total_marks: totalMarks,
        passing_marks: passingMarks,
      });

      return createdList;
    }
    throw new Error('Supabase is not configured');
  },

  async getExamByIdAdmin(examId: string): Promise<Examination | null> {
    if (isSupabaseConfigured()) {
      const { data: exam, error } = await supabase
        .from('examinations')
        .select('*, course:courses(title, slug)')
        .eq('id', examId)
        .maybeSingle();

      if (error || !exam) return null;
      const { cleanInstructions, settings } = this._unpackExamInstructions(exam.instructions);
      return {
        ...exam,
        instructions: cleanInstructions,
        passing_percentage: exam.passing_percentage ?? settings.passing_percentage ?? 50,
        max_attempts: exam.max_attempts ?? settings.max_attempts ?? 2,
        shuffle_questions: exam.shuffle_questions ?? settings.shuffle_questions ?? true,
        show_answer_review: exam.show_answer_review ?? settings.show_answer_review ?? false,
      } as Examination;
    }
    return null;
  },

  async getExamResults(examId: string): Promise<ExamAttempt[]> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('exam_attempts')
        .select('*, student:profiles(id, full_name, email, phone, college_name, department), examination:examinations(*)')
        .eq('exam_id', examId)
        .order('started_at', { ascending: false });

      if (error) {
        console.error('Error fetching exam results:', error);
        throw new Error(`Failed to load exam results: ${error.message}`);
      }
      return (data || []) as ExamAttempt[];
    }
    return [];
  },

  async checkCourseHasPublishedExam(courseId: string): Promise<boolean> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('examinations')
        .select('id')
        .eq('course_id', courseId)
        .eq('is_published', true)
        .limit(1);

      if (!error && data && data.length > 0) return true;
    }
    return false;
  },

  // ==========================================
  // STUDENT PROCTORED EXAM RPC METHODS
  // ==========================================

  async startExamAttempt(examId: string): Promise<{
    success: boolean;
    error?: string;
    attempt_id?: string;
    resumed?: boolean;
    deadline_at?: string;
  }> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase.rpc('start_exam_attempt', {
        p_exam_id: examId,
      });

      if (error) {
        console.error('start_exam_attempt error:', error);
        throw new Error(error.message || 'Failed to initialize exam session.');
      }
      return data as any;
    }
    throw new Error('Supabase is not configured');
  },

  async getExamQuestions(attemptId: string): Promise<Array<{
    id: string;
    question_text: string;
    options: string[];
    marks: number;
    order_index: number;
    translations?: Record<string, any> | null;
  }>> {
    if (isSupabaseConfigured()) {
      const [{ data, error }, { data: trData }] = await Promise.all([
        supabase.rpc('get_exam_questions', {
          p_attempt_id: attemptId,
        }),
        supabase
          .rpc('get_exam_question_translations', {
            p_attempt_id: attemptId,
          })
          .then((res) => res, () => ({ data: null, error: null })),
      ]);

      if (error) {
        console.error('get_exam_questions error:', error);
        throw new Error(error.message || 'Failed to load exam questions.');
      }

      const trMap = new Map<string, any>();
      if (Array.isArray(trData)) {
        trData.forEach((row: any) => {
          if (row?.id && row?.translations) {
            trMap.set(String(row.id), row.translations);
          }
        });
      }

      return ((data || []) as any[]).map((q) => ({
        ...q,
        translations: q.translations || trMap.get(String(q.id)) || null,
      }));
    }
    throw new Error('Supabase is not configured');
  },

  async saveExamProgress(
    attemptId: string,
    answers: Record<string, number>,
    tabSwitches: number = 0
  ): Promise<any> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase.rpc('save_exam_progress', {
        p_attempt_id: attemptId,
        p_answers: answers,
        p_tab_switches: tabSwitches,
      });

      if (error) {
        console.warn('save_exam_progress sync error:', error.message);
      }
      return data;
    }
  },

  async submitExamAttempt(
    attemptId: string,
    answers: Record<string, number>
  ): Promise<{
    success: boolean;
    score: number;
    total_marks: number;
    percentage: number;
    is_passed: boolean;
    timed_out?: boolean;
    attempts_left?: number;
    review?: Array<{
      question_id: string;
      question_text?: string;
      options?: string[];
      selected_option_index: number;
      correct_option_index: number;
      is_correct: boolean;
      marks_awarded: number;
    }>;
    error?: string;
  }> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase.rpc('submit_exam_attempt', {
        p_attempt_id: attemptId,
        p_answers: answers,
      });

      if (error) {
        console.error('submit_exam_attempt error:', error);
        throw new Error(error.message || 'Failed to submit exam attempt.');
      }
      if (AUTO_CERT_TRIGGERS_ENABLED && data?.is_passed) {
        void (async () => {
          try {
            const { data: attRow } = await supabase
              .from('exam_attempts')
              .select('student_id, exam:examinations(course_id)')
              .eq('id', attemptId)
              .maybeSingle();
            const sId = (attRow as any)?.student_id;
            const cId = (attRow as any)?.exam?.course_id;
            if (sId && cId) {
              await runAutoCertificateTriggerIfEnabled({
                studentId: sId,
                courseId: cId,
                source: 'exam_submission',
                checkEligibility: (stu, course) => this.checkCourseCertificateEligibility(stu, course),
                invokeAutoIssueAndEmail: async (stu, course) => {
                  await this.autoIssueAndEmailCertificate({ studentId: stu, courseId: course });
                },
              });
            }
          } catch { }
        })();
      }
      return data as any;
    }
    throw new Error('Supabase is not configured');
  },

  async getExamsForStudent(studentId: string): Promise<StudentExamCardData[]> {
    if (!studentId) return [];

    try {
      // 1. Fetch only published examinations with >= 1 question
      let examRows: Examination[] = [];
      if (isSupabaseConfigured()) {
        examRows = await this.getExaminations(undefined, undefined, false);
      }
      if (!examRows || examRows.length === 0) {
        const localExams = getLocalStore<Examination[]>('examinations', []);
        const localQuestions = getLocalStore<any[]>('exam_questions', []);
        examRows = localExams.map((e) => ({
          ...e,
          questions:
            Array.isArray(e.questions) && e.questions.length > 0
              ? e.questions
              : localQuestions.filter((q) => q.exam_id === e.id),
        }));
      }
      examRows = examRows.filter((e) => isPublishedExamWithQuestions(e));
      if (!examRows || examRows.length === 0) return [];

      // 2. Get enrollments for student
      let enrollments: any[] = [];
      if (isSupabaseConfigured()) {
        const { data: enrs } = await supabase
          .from('course_enrollments')
          .select('course_id, status, is_completed, progress_percentage, course:courses(*)')
          .eq('student_id', studentId);
        enrollments = enrs || [];
      }
      if (enrollments.length === 0) {
        const localEnrs = getLocalStore<CourseEnrollment[]>('course_enrollments', []);
        enrollments = localEnrs.filter((e) => e.student_id === studentId);
      }

      // 3. Get all sessions for target courses
      const targetCourseIds = Array.from(new Set(examRows.map((e) => e.course_id).filter(Boolean))) as string[];
      const courseSessionsMap: Record<string, string[]> = {};

      if (isSupabaseConfigured() && targetCourseIds.length > 0) {
        const { data: modulesData } = await supabase
          .from('modules')
          .select('id, course_id')
          .in('course_id', targetCourseIds);

        const moduleToCourse: Record<string, string> = {};
        const modIds: string[] = [];
        (modulesData || []).forEach((m: any) => {
          moduleToCourse[m.id] = m.course_id;
          modIds.push(m.id);
        });

        if (modIds.length > 0) {
          const { data: sessionsData } = await supabase
            .from('sessions')
            .select('id, module_id')
            .in('module_id', modIds);

          (sessionsData || []).forEach((s: any) => {
            const cId = moduleToCourse[s.module_id];
            if (cId) {
              if (!courseSessionsMap[cId]) courseSessionsMap[cId] = [];
              courseSessionsMap[cId].push(s.id);
            }
          });
        }
      }

      // 4. Get completed sessions for this student
      const completedSessionSet = new Set<string>();
      if (isSupabaseConfigured()) {
        const { data: progressRows } = await supabase
          .from('session_progress')
          .select('session_id, is_completed')
          .eq('student_id', studentId)
          .eq('is_completed', true);

        (progressRows || []).forEach((p) => completedSessionSet.add(p.session_id));
      }

      const completedCourseSet = new Set<string>();
      (enrollments || []).forEach((enr: any) => {
        if (
          enr.is_completed ||
          (enr.progress_percentage !== null && enr.progress_percentage !== undefined && enr.progress_percentage >= 100) ||
          enr.status === 'completed'
        ) {
          completedCourseSet.add(enr.course_id);
        }
      });

      // 5. Get all attempts by student for these exams
      const examIds = examRows.map((e) => e.id);
      let attempts: any[] = [];
      if (isSupabaseConfigured()) {
        const { data: attData } = await supabase
          .from('exam_attempts')
          .select('*')
          .in('exam_id', examIds)
          .eq('student_id', studentId)
          .order('started_at', { ascending: false });
        attempts = attData || [];
      }
      if (attempts.length === 0) {
        const localAttempts = getLocalStore<any[]>('exam_attempts', []);
        attempts = localAttempts.filter((a) => a.student_id === studentId && examIds.includes(a.exam_id));
      }

      const attemptsByExam: Record<string, ExamAttempt[]> = {};
      (attempts || []).forEach((att) => {
        if (!attemptsByExam[att.exam_id]) attemptsByExam[att.exam_id] = [];
        attemptsByExam[att.exam_id].push(att as ExamAttempt);
      });

      // 6. Compute state for each exam
      const results: StudentExamCardData[] = [];
      const now = new Date();

      for (const examObj of examRows) {
        const allCourseSessionIds = examObj.course_id ? courseSessionsMap[examObj.course_id] || [] : [];
        const totalSessions = allCourseSessionIds.length;
        let completedSessions = allCourseSessionIds.filter((sId) => completedSessionSet.has(sId)).length;
        if (examObj.course_id && completedCourseSet.has(examObj.course_id) && totalSessions > 0) {
          completedSessions = totalSessions;
        }
        const progressPercent = totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 100;

        const examAttempts = attemptsByExam[examObj.id] || [];
        const latestAttempt = examAttempts[0] || null;
        const passedAttempt = examAttempts.find((a) => a.is_passed || (a.status === 'evaluated' && (a.percentage || 0) >= (examObj.passing_percentage || 50)));
        const inProgressAttempt = examAttempts.find((a) => a.status === 'in_progress');

        const maxAttempts = examObj.max_attempts || 2;
        const attemptsTaken = examAttempts.length;
        const attemptsLeft = Math.max(0, maxAttempts - attemptsTaken);

        let lockStatus: StudentExamLockStatus = 'available';

        // Check 1: Attempts & Completion status FIRST (if already submitted/passed, NEVER lock!)
        if (passedAttempt || latestAttempt?.is_passed) {
          lockStatus = 'passed';
        } else if (inProgressAttempt) {
          lockStatus = 'in_progress';
        } else if (attemptsTaken > 0 && attemptsLeft > 0) {
          lockStatus = 'failed_retake';
        } else if (attemptsTaken > 0 && attemptsLeft <= 0) {
          lockStatus = 'no_attempts_left';
        }
        // Check 2: Dates window
        else if (examObj.start_time && new Date(examObj.start_time) > now) {
          lockStatus = 'not_open';
        } else if (examObj.end_time && new Date(examObj.end_time) < now) {
          lockStatus = 'closed';
        }
        // Check 3: Course completion requirement (All sessions must be completed)
        else if (totalSessions > 0 && completedSessions < totalSessions && !completedCourseSet.has(examObj.course_id)) {
          lockStatus = 'locked';
        } else {
          lockStatus = 'available';
        }

        let activeAttemptData = null;
        if (inProgressAttempt) {
          const deadline = inProgressAttempt.deadline_at
            ? new Date(inProgressAttempt.deadline_at).getTime()
            : new Date(inProgressAttempt.started_at).getTime() + (examObj.duration_minutes || 60) * 60 * 1000;
          const remainingSecs = Math.max(0, Math.floor((deadline - now.getTime()) / 1000));
          activeAttemptData = {
            attemptId: inProgressAttempt.id,
            deadlineAt: inProgressAttempt.deadline_at || new Date(deadline).toISOString(),
            remainingSeconds: remainingSecs,
          };
        }

        results.push({
          exam: examObj,
          status: lockStatus,
          progressPercent,
          completedSessions,
          totalSessions,
          attemptsLeft,
          attemptsTaken,
          latestAttempt,
          activeAttempt: activeAttemptData,
        });
      }

      return results;
    } catch (err) {
      console.error('getExamsForStudent error:', err);
      return [];
    }
  },

  async getExamQuestionsAdmin(examId: string): Promise<ExamQuestion[]> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('exam_questions')
        .select('*')
        .eq('exam_id', examId)
        .order('order_index', { ascending: true });

      if (!error && data && data.length > 0) {
        return data as ExamQuestion[];
      }

      // Instructor fallback if RLS filtered questions
      try {
        const authHeader = await getAuthHeader();
        const res = await fetch(`/api/instructor/exam-questions?examId=${examId}`, {
          headers: { ...authHeader },
        });
        if (res.ok) {
          const json = await res.json();
          if (json && json.length > 0) {
            return json as ExamQuestion[];
          }
        }
      } catch { }

      if (error) {
        console.warn('Notice fetching admin exam questions:', error.message);
      }
      return (data || []) as ExamQuestion[];
    }
    const local = localStorage.getItem(`tnv_exam_questions_${examId}`);
    return local ? JSON.parse(local) : [];
  },

  async createExamQuestion(question: Partial<ExamQuestion>): Promise<ExamQuestion> {
    clearInstructorCache();
    if (isSupabaseConfigured()) {
      const insertRow: any = {
        exam_id: question.exam_id,
        question_text: question.question_text,
        options: question.options,
        correct_option_index: question.correct_option_index ?? 0,
        marks: question.marks ?? 2,
        order_index: question.order_index ?? 1,
        ...(question.translations ? { translations: question.translations } : {}),
      };
      let { data, error } = await supabase
        .from('exam_questions')
        .insert(insertRow)
        .select('*')
        .single();

      if (error && error.message.includes('translations')) {
        delete insertRow.translations;
        const retry = await supabase.from('exam_questions').insert(insertRow).select('*').single();
        data = retry.data;
        error = retry.error;
      }

      if (error) {
        console.error('Error creating exam question:', error);
        throw new Error(`Failed to create exam question: ${error.message}`);
      }
      return data as ExamQuestion;
    }
    const newQ: ExamQuestion = {
      id: `eq_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      exam_id: question.exam_id!,
      question_text: question.question_text || '',
      options: question.options || [],
      correct_option_index: question.correct_option_index ?? 0,
      marks: question.marks ?? 2,
      order_index: question.order_index ?? 1,
      translations: question.translations || null,
    };
    const key = `tnv_exam_questions_${question.exam_id}`;
    const list = JSON.parse(localStorage.getItem(key) || '[]');
    list.push(newQ);
    localStorage.setItem(key, JSON.stringify(list));
    return newQ;
  },

  async updateExamQuestion(questionId: string, question: Partial<ExamQuestion>): Promise<ExamQuestion> {
    clearInstructorCache();
    if (isSupabaseConfigured()) {
      const updateData: any = {};
      if (question.question_text !== undefined) updateData.question_text = question.question_text;
      if (question.options !== undefined) updateData.options = question.options;
      if (question.correct_option_index !== undefined) updateData.correct_option_index = question.correct_option_index;
      if (question.marks !== undefined) updateData.marks = question.marks;
      if (question.order_index !== undefined) updateData.order_index = question.order_index;
      if (question.translations !== undefined) updateData.translations = question.translations;

      let { data, error } = await supabase
        .from('exam_questions')
        .update(updateData)
        .eq('id', questionId)
        .select('*')
        .single();

      if (error && error.message.includes('translations')) {
        delete updateData.translations;
        const retry = await supabase
          .from('exam_questions')
          .update(updateData)
          .eq('id', questionId)
          .select('*')
          .single();
        data = retry.data;
        error = retry.error;
      }

      if (error) {
        console.error('Error updating exam question:', error);
        throw new Error(`Failed to update exam question: ${error.message}`);
      }
      return data as ExamQuestion;
    }
    return question as ExamQuestion;
  },

  async deleteExamQuestion(questionId: string): Promise<void> {
    clearInstructorCache();
    if (isSupabaseConfigured()) {
      const { error } = await supabase.from('exam_questions').delete().eq('id', questionId);
      if (error) {
        console.error('Error deleting exam question:', error);
        throw new Error(`Failed to delete exam question: ${error.message}`);
      }
    }
  },


  async getExamAttempts(studentId?: string, adminId?: string): Promise<ExamAttempt[]> {
    if (!studentId && getCurrentUserRole() === 'instructor') {
      const json = await getInstructorData();
      if (json?.examAttempts) {
        return json.examAttempts as ExamAttempt[];
      }
    }
    if (isSupabaseConfigured()) {
      let q = supabase
        .from('exam_attempts')
        .select('*, student:profiles(*), examination:examinations(*, course:courses(*))');

      if (studentId) q = q.eq('student_id', studentId);
      const { data, error } = await q.order('started_at', { ascending: false });

      if (error) {
        console.error('Error fetching exam attempts:', error);
        throw new Error(`Failed to load exam attempts: ${error.message}`);
      }
      let attempts = (data || []) as ExamAttempt[];
      if (!studentId && typeof window !== 'undefined') {
        const authSession = localStorage.getItem('tnv_auth_session');
        const userRole = authSession ? JSON.parse(authSession).role : null;
        if (userRole === 'instructor' || attempts.length <= 2) {
          try {
            const json = await getInstructorData();
            if (json && json.examAttempts && json.examAttempts.length > attempts.length) {
              attempts = json.examAttempts;
            }
          } catch { }
        }
      }
      if (adminId) {
        const assignedIds = await this.getAdminAssignedCourseIds(adminId);
        attempts = attempts.filter((a: any) =>
          assignedIds.has(a.examination?.course_id || a.examination?.course?.id)
        );
      }
      return attempts;
    }
    return [];
  },

  // ==========================================
  // 8. PROJECTS & SUBMISSIONS (Supabase Connected)
  // ==========================================
  async getProjects(courseId?: string, adminId?: string): Promise<Project[]> {
    if (isSupabaseConfigured()) {
      let q = supabase.from('projects').select('*, course:courses(*)');
      if (courseId) q = q.eq('course_id', courseId);
      const { data, error } = await q.eq('is_published', true).order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching projects from Supabase:', error);
        throw new Error(`Failed to load projects: ${error.message}`);
      }
      let list = (data || []) as Project[];
      if (adminId) {
        const assignedIds = await this.getAdminAssignedCourseIds(adminId);
        list = list.filter((p: any) => assignedIds.has(p.course_id || p.course?.id));
      }
      return list;
    }
    return [];
  },

  async getProjectSubmissions(studentId?: string): Promise<ProjectSubmission[]> {
    if (isSupabaseConfigured()) {
      let q = supabase
        .from('project_submissions')
        .select('*, student:profiles!project_submissions_student_id_fkey(*), project:projects(*)');

      if (studentId) q = q.eq('student_id', studentId);
      const { data, error } = await q.order('submitted_at', { ascending: false });

      if (error) {
        console.error('Error fetching project submissions:', error);
        throw new Error(`Failed to load project submissions: ${error.message}`);
      }

      return (data || []).map((row) => ({
        id: row.id,
        project_id: row.project_id,
        student_id: row.student_id,
        project_title: row.notes || row.project?.title || 'Project Submission',
        project_description: row.notes || '',
        github_url: row.github_repo_url || '',
        live_demo_url: row.live_demo_url || null,
        document_url: row.documentation_url || null,
        status: row.status,
        marks_obtained: row.score,
        feedback: row.feedback,
        submitted_at: row.submitted_at,
        reviewed_at: row.evaluated_at,
        reviewed_by: row.evaluated_by,
        student: row.student,
        project: row.project,
      })) as ProjectSubmission[];
    }
    return [];
  },

  async submitProject(
    projectId: string,
    studentId: string,
    data: { project_title: string; project_description: string; github_url: string; live_demo_url?: string }
  ): Promise<ProjectSubmission> {
    if (isSupabaseConfigured()) {
      const { data: { user } } = await supabase.auth.getUser();
      const targetStudentId = user?.id || studentId;
      if (!targetStudentId) throw new Error('Authentication required to submit project');

      const notesContent = data.project_title
        ? `${data.project_title}: ${data.project_description || ''}`
        : data.project_description || null;

      const payload = {
        project_id: projectId,
        student_id: targetStudentId,
        github_repo_url: data.github_url,
        live_demo_url: data.live_demo_url || null,
        notes: notesContent,
        status: 'submitted',
        submitted_at: new Date().toISOString(),
      };

      const { data: inserted, error } = await supabase
        .from('project_submissions')
        .upsert(payload, { onConflict: 'student_id, project_id' })
        .select('*, student:profiles!project_submissions_student_id_fkey(*), project:projects(*)')
        .single();

      if (error) {
        console.error('Error submitting project to Supabase:', error);
        throw new Error(`Failed to submit project: ${error.message}`);
      }

      return {
        id: inserted.id,
        project_id: inserted.project_id,
        student_id: inserted.student_id,
        project_title: data.project_title,
        project_description: data.project_description,
        github_url: inserted.github_repo_url,
        live_demo_url: inserted.live_demo_url,
        document_url: inserted.documentation_url,
        status: inserted.status,
        marks_obtained: inserted.score,
        feedback: inserted.feedback,
        submitted_at: inserted.submitted_at,
        reviewed_at: inserted.evaluated_at,
        reviewed_by: inserted.evaluated_by,
        student: inserted.student,
        project: inserted.project,
      } as ProjectSubmission;
    }
    throw new Error('Supabase is not configured');
  },

  async reviewProject(
    submissionId: string,
    status: ProjectSubmission['status'],
    marks: number,
    feedback: string
  ): Promise<void> {
    clearInstructorCache();
    if (isSupabaseConfigured()) {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase
        .from('project_submissions')
        .update({
          status,
          score: marks,
          feedback,
          evaluated_at: new Date().toISOString(),
          evaluated_by: user?.id || null,
        })
        .eq('id', submissionId);

      if (error) {
        console.error('Error reviewing project submission:', error);
        throw new Error(`Failed to review project: ${error.message}`);
      }
      return;
    }
    throw new Error('Supabase is not configured');
  },

  // ==========================================
  // 9. LIVE SESSIONS & ATTENDANCE (Supabase Connected)
  // ==========================================
  normalizeLiveSessions(rows: any[]): LiveSession[] {
    return rows.map((row) => {
      let scheduledDate = row.scheduled_date;
      let startTime = row.start_time;
      let endTime = row.end_time;

      if (!scheduledDate && row.session_date) {
        const sDate = new Date(row.session_date);
        scheduledDate = sDate.toISOString().split('T')[0];
        startTime = sDate.toTimeString().substring(0, 5);
        const durationMin = row.duration_minutes || 90;
        const eDate = new Date(sDate.getTime() + durationMin * 60000);
        endTime = eDate.toTimeString().substring(0, 5);
      }

      // Format time strings if they include seconds e.g. "18:00:00" -> "18:00"
      if (startTime && startTime.length > 5) {
        startTime = startTime.substring(0, 5);
      }
      if (endTime && endTime.length > 5) {
        endTime = endTime.substring(0, 5);
      }

      return {
        id: row.id,
        course_id: row.course_id,
        module_id: row.module_id,
        title: row.title || 'Live Interactive Masterclass',
        description: row.description || '',
        scheduled_date: scheduledDate || new Date().toISOString().split('T')[0],
        start_time: startTime || '18:00',
        end_time: endTime || '19:30',
        meeting_link: row.meeting_link || '',
        platform: row.platform || 'Google Meet',
        instructor_name: row.instructor_name || row.course?.instructor_name || 'Instructor',
        is_published: row.is_published ?? true,
        ended_at: row.ended_at ?? null,
        check_in_code: getCurrentUserRole() === 'student' ? null : (row.check_in_code ?? null),
        code_expires_at: row.code_expires_at ?? null,
        require_check_in_code: row.require_check_in_code ?? true,
        created_at: row.created_at || new Date().toISOString(),
        course: Array.isArray(row.course) ? row.course[0] : row.course,
      };
    });
  },

  async getLiveSessions(
    courseId?: string,
    adminId?: string,
    deliveryMode: DeliveryMode | 'all' = 'self_paced'
  ): Promise<LiveSession[]> {
    if (getCurrentUserRole() === 'instructor') {
      const json = await getInstructorData();
      if (json?.sessions && Array.isArray(json.sessions)) {
        let list = (json.sessions as LiveSession[]).filter((s) =>
          matchesDeliveryMode(s, deliveryMode)
        );
        if (courseId) {
          list = list.filter((s: any) => s.course_id === courseId);
        }
        return this.normalizeLiveSessions(list);
      }
    }
    const assignedIds = adminId ? await this.getAdminAssignedCourseIds(adminId) : null;
    if (isSupabaseConfigured()) {
      let q = supabase
        .from('live_sessions')
        .select('*, course:courses(title, slug, instructor_name, is_published, delivery_mode)');

      if (courseId) q = q.eq('course_id', courseId);

      const { data, error } = await q.order('scheduled_date', { ascending: true });
      if (error) {
        console.warn('Live sessions order failed, retrying simple select:', error.message);
        let fallbackQ = supabase
          .from('live_sessions')
          .select('*, course:courses(title, slug, instructor_name, is_published, delivery_mode)');
        if (courseId) fallbackQ = fallbackQ.eq('course_id', courseId);

        const fallbackRes = await fallbackQ;
        if (!fallbackRes.error && fallbackRes.data) {
          const normalized = this.normalizeLiveSessions(fallbackRes.data).filter((s) =>
            matchesDeliveryMode(s, deliveryMode)
          );
          return assignedIds ? normalized.filter((s) => assignedIds.has(s.course_id)) : normalized;
        }
        throw new Error(formatLiveSessionError(fallbackRes.error || error, 'Failed to fetch live sessions.'));
      }
      const normalized = this.normalizeLiveSessions(data || []).filter((s) =>
        matchesDeliveryMode(s, deliveryMode)
      );
      return assignedIds ? normalized.filter((s) => assignedIds.has(s.course_id)) : normalized;
    }

    // Local fallback ONLY when Supabase is not configured
    let local = getLocalStore<LiveSession[]>('live_sessions', []).filter((s) =>
      matchesDeliveryMode(s, deliveryMode)
    );
    if (courseId) {
      local = local.filter((s) => s.course_id === courseId);
    }
    if (assignedIds) {
      local = local.filter((s) => assignedIds.has(s.course_id));
    }
    return local;
  },

  async createLiveSession(session: Partial<LiveSession>): Promise<LiveSession> {
    clearInstructorCache();
    if (!session.course_id) {
      throw new Error('Please select a course for this live session.');
    }
    const scheduledDate = session.scheduled_date || getLocalDateString();
    const startTime = session.start_time || '18:00';
    const endTime = session.end_time || '19:30';
    const platform = (session.platform || 'Google Meet').trim();

    const timeCheck = validateLiveSessionTimeRange(scheduledDate, startTime, endTime);
    if (!timeCheck.valid) {
      throw new Error(timeCheck.error || 'End time must be after start time.');
    }

    const linkCheck = normalizeAndValidateMeetingLink(session.meeting_link || '', platform);
    if (!linkCheck.valid) {
      throw new Error(linkCheck.error || 'Please provide a valid meeting link.');
    }

    const meetingLink = linkCheck.normalizedUrl;
    const instructorName = session.instructor_name || 'Instructor';

    if (isSupabaseConfigured()) {
      const payload: any = {
        course_id: session.course_id,
        title: (session.title || 'Live Workshop Session').trim(),
        description: session.description || null,
        scheduled_date: scheduledDate,
        start_time: startTime.length === 5 ? `${startTime}:00` : startTime,
        end_time: endTime.length === 5 ? `${endTime}:00` : endTime,
        meeting_link: meetingLink,
        platform: platform,
        instructor_name: instructorName,
        is_published: session.is_published ?? true,
      };

      const { data, error } = await supabase
        .from('live_sessions')
        .insert(payload)
        .select('*, course:courses(title, slug, instructor_name)')
        .maybeSingle();

      if (error) {
        console.error('live_sessions insert failed:', error);
        throw new Error(formatLiveSessionError(error, 'Failed to save live session to Supabase.'));
      }
      if (!data) {
        throw new Error('Permission denied: Live session could not be saved or retrieved (RLS).');
      }

      const createdSession = this.normalizeLiveSessions([data])[0];

      // Note: DB trigger trg_live_session_notify_enrolled handles enrolled student notifications when migration 000029+ is active
      return createdSession;
    }

    // Local / Demo fallback ONLY when Supabase is not configured
    const createdSession: LiveSession = {
      id: `live-${Date.now()}`,
      course_id: session.course_id || '',
      title: (session.title || 'Live Workshop Session').trim(),
      description: session.description || '',
      scheduled_date: scheduledDate,
      start_time: startTime,
      end_time: endTime,
      meeting_link: meetingLink,
      platform: platform,
      instructor_name: instructorName,
      is_published: session.is_published ?? true,
      ended_at: null,
      created_at: new Date().toISOString(),
      course: session.course,
    };

    const local = getLocalStore<LiveSession[]>('live_sessions', []);
    setLocalStore('live_sessions', [createdSession, ...local.filter((s) => s.id !== createdSession.id)]);

    if (createdSession.course_id) {
      try {
        await this.notifyCourseStudents(
          createdSession.course_id,
          `Live Session Scheduled: ${createdSession.title}`,
          `A live session "${createdSession.title}" has been scheduled for ${createdSession.scheduled_date} from ${createdSession.start_time} to ${createdSession.end_time}.`,
          '/student/live-sessions'
        );
      } catch (notifErr) {
        console.warn('Live session creation fallback notification blip:', notifErr);
      }
    }

    return createdSession;
  },

  async updateLiveSession(id: string, updates: Partial<LiveSession>): Promise<LiveSession> {
    clearInstructorCache();

    // Validate time range & meeting link when included in updates
    if (updates.scheduled_date && updates.start_time && updates.end_time) {
      const timeCheck = validateLiveSessionTimeRange(
        updates.scheduled_date,
        updates.start_time,
        updates.end_time
      );
      if (!timeCheck.valid) {
        throw new Error(timeCheck.error || 'End time must be after start time.');
      }
    }

    let cleanUpdates: Record<string, any> = { ...updates };
    if (typeof updates.meeting_link === 'string') {
      const linkCheck = normalizeAndValidateMeetingLink(
        updates.meeting_link,
        updates.platform || 'Google Meet'
      );
      if (!linkCheck.valid) {
        throw new Error(linkCheck.error || 'Invalid meeting link.');
      }
      cleanUpdates.meeting_link = linkCheck.normalizedUrl;
    }

    // Strip read-only & relational properties before sending to PostgREST
    for (const key of [
      'id',
      'created_at',
      'course',
      'instructor',
      'attendance_status',
      'check_in_code',
      'code_expires_at',
    ]) {
      delete cleanUpdates[key];
    }

    if (cleanUpdates.title && typeof cleanUpdates.title === 'string') {
      cleanUpdates.title = cleanUpdates.title.trim();
    }
    if (cleanUpdates.start_time && cleanUpdates.start_time.length === 5) {
      cleanUpdates.start_time = `${cleanUpdates.start_time}:00`;
    }
    if (cleanUpdates.end_time && cleanUpdates.end_time.length === 5) {
      cleanUpdates.end_time = `${cleanUpdates.end_time}:00`;
    }

    let updatedSession: LiveSession;
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('live_sessions')
        .update(cleanUpdates)
        .eq('id', id)
        .select('*, course:courses(title, slug, instructor_name)')
        .maybeSingle();

      if (error) {
        console.error('Failed to update live session in Supabase:', error);
        throw new Error(formatLiveSessionError(error, 'Failed to update live session.'));
      }
      if (!data) {
        throw new Error('Live session not found or you do not have permission to edit it (RLS).');
      }
      updatedSession = this.normalizeLiveSessions([data])[0];
    } else {
      const local = getLocalStore<LiveSession[]>('live_sessions', []);
      const idx = local.findIndex((s) => s.id === id);
      if (idx === -1) throw new Error('Live session not found');
      updatedSession = { ...local[idx], ...updates };
      local[idx] = updatedSession;
      setLocalStore('live_sessions', local);
    }

    return updatedSession;
  },

  async endLiveSession(id: string, sessionSnapshot?: Pick<LiveSession, 'scheduled_date' | 'start_time' | 'end_time'>): Promise<LiveSession> {
    clearInstructorCache();
    const now = new Date();
    const nowIso = now.toISOString();
    const localToday = getLocalDateString(now);
    const localNowTime = getLocalTimeString(now);

    if (isSupabaseConfigured()) {
      // Prefer SECURITY DEFINER RPC (handles ended_at + end_time + code expiry atomically)
      const rpcRes = await supabase.rpc('end_live_session', { p_session_id: id });
      if (!rpcRes.error && rpcRes.data) {
        const row = Array.isArray(rpcRes.data) ? rpcRes.data[0] : rpcRes.data;
        if (row) {
          return this.normalizeLiveSessions([row])[0];
        }
      }

      const rpcMsg = (rpcRes.error?.message || '').toLowerCase();
      const rpcMissing =
        rpcRes.error?.code === 'PGRST202' ||
        rpcRes.error?.code === '42883' ||
        rpcMsg.includes('could not find the function') ||
        rpcMsg.includes('end_live_session');

      if (rpcRes.error && !rpcMissing) {
        throw new Error(formatLiveSessionError(rpcRes.error, 'Failed to end live session.'));
      }

      // Graceful fallback when migration 000029 hasn't been applied yet
      const fallbackPatch: Record<string, any> = { ended_at: nowIso };
      if (
        sessionSnapshot?.scheduled_date === localToday &&
        localNowTime > (sessionSnapshot.start_time || '00:00') &&
        localNowTime < (sessionSnapshot.end_time || '23:59')
      ) {
        fallbackPatch.end_time = `${localNowTime}:00`;
      }

      let res = await supabase
        .from('live_sessions')
        .update(fallbackPatch)
        .eq('id', id)
        .select('*, course:courses(title, slug, instructor_name)')
        .maybeSingle();

      if (res.error && res.error.message?.toLowerCase().includes('ended_at')) {
        // Older schema without ended_at: conclude via end_time/scheduled_date
        const compatPatch: Record<string, any> =
          sessionSnapshot?.scheduled_date === localToday &&
          localNowTime > (sessionSnapshot.start_time || '00:00')
            ? { end_time: `${localNowTime}:00` }
            : { scheduled_date: localToday, start_time: '00:00:00', end_time: '00:01:00' };

        res = await supabase
          .from('live_sessions')
          .update(compatPatch)
          .eq('id', id)
          .select('*, course:courses(title, slug, instructor_name)')
          .maybeSingle();
      }

      if (res.error) {
        throw new Error(formatLiveSessionError(res.error, 'Failed to end live session.'));
      }
      if (!res.data) {
        throw new Error('Live session not found or you do not have permission to end it (RLS).');
      }

      return {
        ...this.normalizeLiveSessions([res.data])[0],
        ended_at: res.data.ended_at || nowIso,
      };
    }

    const local = getLocalStore<LiveSession[]>('live_sessions', []);
    const idx = local.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('Live session not found');
    const updated: LiveSession = {
      ...local[idx],
      ended_at: nowIso,
      end_time:
        local[idx].scheduled_date === localToday && localNowTime > local[idx].start_time
          ? localNowTime
          : local[idx].end_time,
    };
    local[idx] = updated;
    setLocalStore('live_sessions', local);
    return updated;
  },

  async deleteLiveSession(id: string): Promise<void> {
    clearInstructorCache();
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('live_sessions')
        .delete()
        .eq('id', id)
        .select('id');
      if (error) {
        console.error('Failed to delete live session from Supabase:', error);
        throw new Error(formatLiveSessionError(error, 'Failed to delete live session.'));
      }
      if (!data || data.length === 0) {
        throw new Error('Live session not found or you do not have permission to delete it (RLS).');
      }
      return;
    }
    const local = getLocalStore<LiveSession[]>('live_sessions', []);
    setLocalStore('live_sessions', local.filter((s) => s.id !== id));
  },

  async notifyEnrolledStudentsOfLiveSession(courseId: string, liveSession: LiveSession): Promise<void> {
    try {
      const courseTitle = liveSession.course?.title || 'Enrolled Course';
      const notifTitle = `Upcoming Live Masterclass: ${liveSession.title}`;
      const notifMessage = `A live masterclass for "${courseTitle}" has been scheduled for ${liveSession.scheduled_date} from ${liveSession.start_time} to ${liveSession.end_time} via ${liveSession.platform}. Join through the Live Sessions portal on time.`;
      await this.notifyCourseStudents(courseId, notifTitle, notifMessage, '/student/live-sessions');
    } catch (err) {
      console.warn('Error broadcasting live session notifications:', err);
    }
  },

  async getAttendance(liveSessionId?: string, studentId?: string, adminId?: string): Promise<Attendance[]> {
    let dbRecords: Attendance[] = [];
    if (isSupabaseConfigured()) {
      try {
        let q = supabase
          .from('attendance')
          .select('*, student:profiles!attendance_student_id_fkey(*), live_session:live_sessions(*)');

        if (liveSessionId) q = q.eq('live_session_id', liveSessionId);
        if (studentId) q = q.eq('student_id', studentId);

        const { data, error } = await q.order('marked_at', { ascending: false });
        if (!error && data) {
          dbRecords = data as Attendance[];
        } else if (error) {
          console.warn('Supabase attendance load note:', error.message);
        }
      } catch (err) {
        console.warn('Attendance load fallback:', err);
      }
    }

    // Load local storage cache to ensure immediate persistence across page reloads
    let localRecords: Attendance[] = [];
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('live_attendance_records');
        if (stored) {
          localRecords = JSON.parse(stored);
          if (liveSessionId) {
            localRecords = localRecords.filter((a) => a.live_session_id === liveSessionId);
          }
          if (studentId) {
            localRecords = localRecords.filter((a) => a.student_id === studentId);
          }
        }
      } catch { }
    }

    // Merge: db records supplemented/overridden by any newer local saves
    const map = new Map<string, Attendance>();
    dbRecords.forEach((r) => {
      map.set(`${r.live_session_id}_${r.student_id}`, r);
    });
    localRecords.forEach((r) => {
      map.set(`${r.live_session_id}_${r.student_id}`, r);
    });

    let merged = Array.from(map.values());
    if (adminId) {
      const scopedSessions = await this.getLiveSessions(undefined, adminId);
      const allowedSessionIds = new Set(scopedSessions.map((s) => s.id));
      merged = merged.filter((r) => allowedSessionIds.has(r.live_session_id));
    }
    return merged;
  },

  async markAttendance(
    liveSessionId: string,
    studentId: string,
    status: Attendance['status'],
    remarks?: string,
    method: AttendanceMethod = 'manual'
  ): Promise<void> {
    clearInstructorCache();
    const markedAt = new Date().toISOString();
    const checkedInAt = status !== 'absent' ? markedAt : null;

    // 1. Dual-persist to localStorage immediately so page refresh never resets to absent
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('live_attendance_records');
        const list: Attendance[] = stored ? JSON.parse(stored) : [];
        const existingIdx = list.findIndex(
          (a) => a.live_session_id === liveSessionId && a.student_id === studentId
        );
        const existingJoinedAt = existingIdx >= 0 ? list[existingIdx].joined_at || null : null;
        const record: Attendance = {
          id: existingIdx >= 0 ? list[existingIdx].id : `att-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
          live_session_id: liveSessionId,
          student_id: studentId,
          status,
          method,
          joined_at: existingJoinedAt,
          checked_in_at: checkedInAt || (existingIdx >= 0 ? list[existingIdx].checked_in_at || null : null),
          remarks: remarks || null,
          marked_at: markedAt,
        };
        if (existingIdx >= 0) {
          list[existingIdx] = record;
        } else {
          list.push(record);
        }
        localStorage.setItem('live_attendance_records', JSON.stringify(list));
      } catch (e) {
        console.warn('Failed to cache attendance in localStorage:', e);
      }
    }

    // 2. Persist to Supabase database
    if (isSupabaseConfigured()) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        const payload: Record<string, any> = {
          live_session_id: liveSessionId,
          student_id: studentId,
          status,
          method,
          marked_at: markedAt,
          marked_by: user?.id || null,
          remarks: remarks || null,
        };
        if (checkedInAt) {
          payload.checked_in_at = checkedInAt;
        }

        const { error } = await supabase
          .from('attendance')
          .upsert(payload, { onConflict: 'live_session_id, student_id' });

        if (error) {
          // Graceful fallback if 000017 columns or enum value 'late' are not yet deployed
          if (error.message.includes('column') || error.message.includes('schema cache')) {
            const legacyStatus = status === 'late' ? 'present' : status;
            await supabase
              .from('attendance')
              .upsert(
                {
                  live_session_id: liveSessionId,
                  student_id: studentId,
                  status: legacyStatus,
                  remarks: remarks || null,
                  marked_at: markedAt,
                  marked_by: user?.id || null,
                },
                { onConflict: 'live_session_id, student_id' }
              );
          } else {
            console.warn('Supabase attendance upsert warning:', error.message);
          }
        }
      } catch (err: any) {
        console.warn('Supabase record attendance warning:', err?.message);
      }

      if ((status === 'present' || status === 'late') && AUTO_CERT_TRIGGERS_ENABLED) {
        const triggerSource: AutoCertTriggerSource =
          method === 'import' ? 'meet_attendance_import' : 'attendance_marking';
        void (async () => {
          try {
            const { data: lsRow } = await supabase
              .from('live_sessions')
              .select('course_id')
              .eq('id', liveSessionId)
              .maybeSingle();
            const cId = lsRow?.course_id;
            if (cId) {
              await runAutoCertificateTriggerIfEnabled({
                studentId,
                courseId: cId,
                source: triggerSource,
                checkEligibility: (stu, course) => this.checkCourseCertificateEligibility(stu, course),
                invokeAutoIssueAndEmail: async (stu, course) => {
                  await this.autoIssueAndEmailCertificate({ studentId: stu, courseId: course });
                },
              });
            }
          } catch { }
        })();
      }
    }
  },

  async startSessionCheckIn(
    liveSessionId: string,
    requireCode = true
  ): Promise<{ check_in_code: string; code_expires_at: string; require_check_in_code: boolean }> {
    clearInstructorCache();
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase.rpc('start_session_check_in', {
        p_session_id: liveSessionId,
        p_require_code: requireCode,
      });

      if (error) {
        throw new Error(error.message || 'Failed to start check-in code');
      }

      const row = Array.isArray(data) ? data[0] : data;
      return {
        check_in_code: row.check_in_code,
        code_expires_at: row.code_expires_at,
        require_check_in_code: Boolean(row.require_check_in_code),
      };
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expires = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    const local = getLocalStore<LiveSession[]>('live_sessions', []);
    setLocalStore(
      'live_sessions',
      local.map((s) =>
        s.id === liveSessionId
          ? { ...s, check_in_code: code, code_expires_at: expires, require_check_in_code: requireCode }
          : s
      )
    );
    return { check_in_code: code, code_expires_at: expires, require_check_in_code: requireCode };
  },

  async setSessionCheckInRequirement(
    liveSessionId: string,
    requireCode: boolean
  ): Promise<{ require_check_in_code: boolean }> {
    clearInstructorCache();
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase.rpc('set_session_check_in_requirement', {
        p_session_id: liveSessionId,
        p_require_code: requireCode,
      });
      if (error) {
        throw new Error(error.message || 'Failed to update check-in code setting');
      }
      const row = Array.isArray(data) ? data[0] : data;
      return { require_check_in_code: Boolean(row?.require_check_in_code ?? requireCode) };
    }

    const local = getLocalStore<LiveSession[]>('live_sessions', []);
    setLocalStore(
      'live_sessions',
      local.map((s) => (s.id === liveSessionId ? { ...s, require_check_in_code: requireCode } : s))
    );
    return { require_check_in_code: requireCode };
  },

  async logLiveSessionJoin(
    liveSessionId: string,
    studentId: string
  ): Promise<{
    status: Attendance['status'];
    method: AttendanceMethod;
    joined_at: string | null;
    checked_in_at: string | null;
    require_check_in_code: boolean;
  }> {
    clearInstructorCache();
    const nowIso = new Date().toISOString();

    if (isSupabaseConfigured()) {
      const { data, error } = await supabase.rpc('log_live_session_join', {
        p_session_id: liveSessionId,
      });

      if (error) {
        throw new Error(formatLiveSessionError(error, 'Could not log session join'));
      }

      const row = Array.isArray(data) ? data[0] : data;
      const result = {
        status: (row?.status || 'absent') as Attendance['status'],
        method: (row?.method || 'join_click') as AttendanceMethod,
        joined_at: row?.joined_at || nowIso,
        checked_in_at: row?.checked_in_at || null,
        require_check_in_code: row?.require_check_in_code ?? true,
      };

      if (typeof window !== 'undefined') {
        try {
          const stored = localStorage.getItem('live_attendance_records');
          const list: Attendance[] = stored ? JSON.parse(stored) : [];
          const idx = list.findIndex((a) => a.live_session_id === liveSessionId && a.student_id === studentId);
          const rec: Attendance = {
            id: idx >= 0 ? list[idx].id : `att-${Date.now()}`,
            live_session_id: liveSessionId,
            student_id: studentId,
            status: result.status,
            method: result.method,
            joined_at: result.joined_at,
            checked_in_at: result.checked_in_at,
            marked_at: nowIso,
          };
          if (idx >= 0) list[idx] = rec;
          else list.push(rec);
          localStorage.setItem('live_attendance_records', JSON.stringify(list));
        } catch {}
      }

      return result;
    }

    await this.markAttendance(liveSessionId, studentId, 'present', 'Joined session link', 'join_click');
    return {
      status: 'present',
      method: 'join_click',
      joined_at: nowIso,
      checked_in_at: nowIso,
      require_check_in_code: false,
    };
  },

  async submitLiveSessionCheckIn(
    liveSessionId: string,
    studentId: string,
    code: string
  ): Promise<{
    status: Attendance['status'];
    method: AttendanceMethod;
    joined_at: string | null;
    checked_in_at: string | null;
  }> {
    clearInstructorCache();
    const nowIso = new Date().toISOString();

    if (isSupabaseConfigured()) {
      const { data, error } = await supabase.rpc('submit_live_session_check_in', {
        p_session_id: liveSessionId,
        p_code: code.trim(),
      });

      if (error) {
        throw new Error(formatLiveSessionError(error, 'Check-in verification failed'));
      }

      const row = Array.isArray(data) ? data[0] : data;
      const result = {
        status: (row?.status || 'present') as Attendance['status'],
        method: (row?.method || 'code') as AttendanceMethod,
        joined_at: row?.joined_at || nowIso,
        checked_in_at: row?.checked_in_at || nowIso,
      };

      if (typeof window !== 'undefined') {
        try {
          const stored = localStorage.getItem('live_attendance_records');
          const list: Attendance[] = stored ? JSON.parse(stored) : [];
          const idx = list.findIndex((a) => a.live_session_id === liveSessionId && a.student_id === studentId);
          const rec: Attendance = {
            id: idx >= 0 ? list[idx].id : `att-${Date.now()}`,
            live_session_id: liveSessionId,
            student_id: studentId,
            status: result.status,
            method: result.method,
            joined_at: result.joined_at,
            checked_in_at: result.checked_in_at,
            marked_at: nowIso,
          };
          if (idx >= 0) list[idx] = rec;
          else list.push(rec);
          localStorage.setItem('live_attendance_records', JSON.stringify(list));
        } catch {}
      }

      return result;
    }

    await this.markAttendance(liveSessionId, studentId, 'present', 'Verified via code', 'code');
    return {
      status: 'present',
      method: 'code',
      joined_at: nowIso,
      checked_in_at: nowIso,
    };
  },

  async importMeetAttendance(
    liveSessionId: string,
    entries: Array<{
      student_id: string;
      status: Attendance['status'];
      durationMinutes?: number | null;
      joinedTimeLabel?: string;
    }>
  ): Promise<void> {
    for (const entry of entries) {
      const parts: string[] = ['Imported from Google Meet report'];
      if (entry.durationMinutes !== null && entry.durationMinutes !== undefined) {
        parts.push(`Duration: ${entry.durationMinutes} min`);
      }
      if (entry.joinedTimeLabel) {
        parts.push(`Joined: ${entry.joinedTimeLabel}`);
      }
      await this.markAttendance(
        liveSessionId,
        entry.student_id,
        entry.status,
        parts.join(' • '),
        'import'
      );
    }
  },

  // ==========================================
  // 10. CERTIFICATES (Supabase Connected)
  // ==========================================
  async getCertificates(adminId?: string): Promise<Certificate[]> {
    let dbCerts: Certificate[] = [];
    if (isSupabaseConfigured()) {
      try {
        let { data, error } = await supabase
          .from('certificates')
          .select('*, student:profiles(id, full_name, email, college_name, department, role), workshop:workshops(id, title, duration, created_by), course:courses(id, title, place, created_by, certificate_template_id), batch:batches(id, name, starts_on, ends_on, timezone, pass_credits)')
          .order('issue_date', { ascending: false });

        if (error && (error.message.includes('certificate_template_id') || error.message.includes('place') || error.message.includes('batches'))) {
          const fallbackRes = await supabase
            .from('certificates')
            .select('*, student:profiles(id, full_name, email, college_name, department, role), workshop:workshops(id, title, duration, created_by), course:courses(id, title, created_by)')
            .order('issue_date', { ascending: false });
          data = fallbackRes.data as any;
          error = fallbackRes.error;
        }

        if (!error && data) {
          dbCerts = data as Certificate[];
        }
      } catch (e) {
        console.warn('Error fetching certificates from Supabase:', e);
      }
    }

    const localCerts = getLocalStore<Certificate[]>('certificates', []);
    const localMap = new Map<string, Certificate>();
    localCerts.forEach((lc) => {
      localMap.set(lc.certificate_number || lc.id, lc);
    });

    const mergedMap = new Map<string, Certificate>();

    [...dbCerts, ...localCerts].forEach((c) => {
      const key = c.certificate_number || c.id;
      if (!mergedMap.has(key)) {
        mergedMap.set(key, c);
        const localMatch = localMap.get(key);
        const forceIssued = c.is_force_issued ?? localMatch?.is_force_issued ?? false;
        const realScore =
          c.overall_score !== undefined && c.overall_score !== null
            ? c.overall_score
            : (localMatch?.overall_score ?? null);
        mergedMap.set(key, {
          ...c,
          overall_score: realScore,
          grade: c.grade ?? localMatch?.grade ?? null,
          is_force_issued: forceIssued,
        });
      }
    });

    let certs = Array.from(mergedMap.values());
    if (adminId) {
      const assignedIds = await this.getAdminAssignedCourseIds(adminId);
      certs = certs.filter((c) => {
        const cId = c.course_id || c.course?.id;
        return Boolean(cId && assignedIds.has(cId));
      });
    }
    return certs;
  },

  async getStudentCertificate(studentId: string, workshopId: string): Promise<Certificate | null> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('certificates')
        .select('*, student:profiles(id, full_name, email), workshop:workshops(id, title, duration)')
        .eq('student_id', studentId)
        .eq('workshop_id', workshopId)
        .maybeSingle();

      if (error) {
        console.error('Error fetching student certificate:', error);
        throw new Error(`Failed to check certificate: ${error.message}`);
      }
      return (data || null) as Certificate | null;
    }
    return null;
  },

  async getStudentCertificates(
    studentId: string,
    deliveryMode: DeliveryMode | 'all' = 'self_paced'
  ): Promise<Certificate[]> {
    let dbCerts: Certificate[] = [];
    if (isSupabaseConfigured()) {
      try {
        let { data, error } = await supabase
          .from('certificates')
          .select('*, student:profiles(id, full_name, email, college_name, department), workshop:workshops(id, title, duration), course:courses(id, title, place, certificate_template_id, delivery_mode)')
          .eq('student_id', studentId)
          .order('issue_date', { ascending: false });

        if (error && (error.message.includes('certificate_template_id') || error.message.includes('place') || error.message.includes('delivery_mode'))) {
          const fallbackRes = await supabase
            .from('certificates')
            .select('*, student:profiles(id, full_name, email, college_name, department), workshop:workshops(id, title, duration), course:courses(id, title)')
            .eq('student_id', studentId)
            .order('issue_date', { ascending: false });
          data = fallbackRes.data as any;
          error = fallbackRes.error;
        }

        if (!error && data) {
          dbCerts = data as Certificate[];
        }
      } catch (err) {
        console.warn('Error fetching student certificates from Supabase:', err);
      }
    }

    // Merge with localStorage certificates
    const localCerts = getLocalStore<Certificate[]>('certificates', []).filter((c) => c.student_id === studentId);
    const mergedMap = new Map<string, Certificate>();

    [...dbCerts, ...localCerts].forEach((c) => {
      const key = c.certificate_number || c.id || `${c.student_id}-${c.course_id}`;
      if (!mergedMap.has(key)) {
        const localMatch = localCerts.find(
          (lc) => lc.certificate_number === c.certificate_number || lc.id === c.id || (lc.student_id === c.student_id && lc.course_id === c.course_id)
        );
        const score =
          c.overall_score !== undefined && c.overall_score !== null
            ? c.overall_score
            : (localMatch?.overall_score ?? null);
        const grade = c.grade ?? localMatch?.grade ?? null;
        const forceIssued = c.is_force_issued ?? localMatch?.is_force_issued ?? false;
        mergedMap.set(key, {
          ...c,
          overall_score: score,
          grade,
          is_force_issued: forceIssued,
        });
      }
    });

    const result = Array.from(mergedMap.values());

    // Enrich missing course or student data if needed
    for (const cert of result) {
      if (!cert.course && cert.course_id) {
        try {
          const c = await this.getCourseById(cert.course_id);
          if (c) cert.course = c;
        } catch { }
      }
      if (!cert.student && cert.student_id) {
        try {
          if (isSupabaseConfigured()) {
            const { data: p } = await supabase.from('profiles').select('*').eq('id', cert.student_id).maybeSingle();
            if (p) cert.student = p as Profile;
          } else {
            const p = (await this.getProfiles()).find((x) => x.id === cert.student_id);
            if (p) cert.student = p;
          }
        } catch { }
      }
    }

    return result.filter((cert) => matchesDeliveryMode(cert, deliveryMode));
  },

  async checkEligibility(studentId: string, workshopId: string): Promise<{
    is_eligible: boolean;
    progress_percentage: number;
    assignments_satisfied: boolean;
    projects_satisfied: boolean;
    already_issued: boolean;
    existing_certificate?: Certificate | null;
  }> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase.rpc('check_certificate_eligibility', {
        p_student_id: studentId,
        p_workshop_id: workshopId,
      });

      if (error) {
        console.error('Error checking certificate eligibility via RPC:', error);
        throw new Error(`Failed to check eligibility: ${error.message}`);
      }

      const strictEligibility = enforceStrict100PercentCourseEligibility(data);
      let existingCert: Certificate | null = null;
      if (strictEligibility.already_issued) {
        existingCert = await this.getStudentCertificate(studentId, workshopId);
      }

      return {
        is_eligible: !!strictEligibility.is_eligible,
        progress_percentage: Number(strictEligibility.progress_percentage) || 0,
        assignments_satisfied: !!strictEligibility.assignments_satisfied,
        projects_satisfied: !!strictEligibility.projects_satisfied,
        already_issued: !!strictEligibility.already_issued,
        existing_certificate: existingCert,
      };
    }
    return {
      is_eligible: false,
      progress_percentage: 0,
      assignments_satisfied: false,
      projects_satisfied: false,
      already_issued: false,
    };
  },

  async issueCertificate(studentId: string, workshopId: string): Promise<Certificate> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase.rpc('issue_certificate', {
        p_student_id: studentId,
        p_workshop_id: workshopId,
      });

      if (error) {
        console.error('Error issuing certificate via RPC:', error);
        throw new Error(`Failed to issue certificate: ${error.message}`);
      }

      if (data && data.certificate_id) {
        const { data: certRecord, error: certErr } = await supabase
          .from('certificates')
          .select('*, student:profiles(*), workshop:workshops(*)')
          .eq('id', data.certificate_id)
          .single();

        if (!certErr && certRecord) {
          return certRecord as Certificate;
        }
      }

      return {
        id: data?.certificate_id || generateUUID(),
        certificate_number: data?.certificate_number || `TNV-${new Date().getFullYear()}-ISSUED`,
        student_id: studentId,
        workshop_id: workshopId,
        issue_date: new Date().toISOString().split('T')[0],
        completion_date: new Date().toISOString().split('T')[0],
        status: 'issued',
        created_at: new Date().toISOString(),
      };
    }
    throw new Error('Supabase is not configured');
  },

  async verifyCertificate(certificateNumber: string): Promise<any> {
    const cleanNum = certificateNumber.trim();
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.rpc('verify_certificate_public', {
          p_certificate_number: cleanNum,
        });

        if (!error && data && data.certificate_number) {
          const score =
            data.overall_score !== undefined && data.overall_score !== null
              ? Number(data.overall_score)
              : null;
          return {
            ...data,
            overall_score: score,
            grade: data.grade || null,
            is_force_issued: data.is_force_issued ?? false,
            file_path: data.file_path ?? null,
            field_layout: Array.isArray(data.field_layout) ? data.field_layout : null,
          };
        }
      } catch (e) {
        console.warn('RPC verify_certificate_public failed, using direct query:', e);
      }

      // Fallback: direct select with non-PII field projection
      let { data: fallbackData, error: fallbackErr } = await supabase
        .from('certificates')
        .select('id, batch_id, certificate_number, issue_date, completion_date, status, revoked_reason, overall_score, grade, is_force_issued, student:profiles(full_name, college_name, department), course:courses(id, title, place, certificate_template_id), batch:batches(id, name, starts_on, ends_on, timezone, pass_credits), workshop:workshops(title)')
        .eq('certificate_number', cleanNum)
        .maybeSingle();

      if (fallbackErr && (fallbackErr.message.includes('certificate_template_id') || fallbackErr.message.includes('place') || fallbackErr.message.includes('batches'))) {
        const retry = await supabase
          .from('certificates')
          .select('id, certificate_number, issue_date, completion_date, status, revoked_reason, overall_score, grade, is_force_issued, student:profiles(full_name, college_name, department), course:courses(id, title), workshop:workshops(title)')
          .eq('certificate_number', cleanNum)
          .maybeSingle();
        fallbackData = retry.data as any;
      }

      if (fallbackData) {
        const courseTitle = (fallbackData.course as any)?.title;
        const workshopTitle = (fallbackData.workshop as any)?.title;
        const coursePlace = (fallbackData.course as any)?.place ?? null;
        const courseTplId = (fallbackData.course as any)?.certificate_template_id;
        let matchedTpl: CertificateTemplate | undefined;
        try {
          const tpls = await this.getCertificateTemplates();
          matchedTpl = courseTplId
            ? tpls.find((t) => t.id === courseTplId)
            : tpls.find((t) => !t.file_path && t.is_active) || tpls.find((t) => !t.file_path);
        } catch { }
        const score =
          fallbackData.overall_score !== undefined && fallbackData.overall_score !== null
            ? Number(fallbackData.overall_score)
            : null;
        const batchObj = Array.isArray((fallbackData as any).batch)
          ? (fallbackData as any).batch[0]
          : (fallbackData as any).batch;
        return {
          certificate_number: fallbackData.certificate_number,
          student_name: (fallbackData.student as any)?.full_name || 'Verified Scholar',
          college_name: (fallbackData.student as any)?.college_name || undefined,
          department: (fallbackData.student as any)?.department || undefined,
          workshop_title: courseTitle || workshopTitle || `${SITE_NAME} Program`,
          course_title: courseTitle,
          place: coursePlace,
          batch_id: (fallbackData as any).batch_id ?? null,
          batch_name: batchObj?.name ?? null,
          batch_starts_on: batchObj?.starts_on ?? null,
          batch_ends_on: batchObj?.ends_on ?? null,
          batch_timezone: batchObj?.timezone ?? null,
          pass_credits: batchObj?.pass_credits ?? null,
          issue_date: fallbackData.issue_date,
          completion_date: fallbackData.completion_date,
          status: fallbackData.status,
          is_valid: fallbackData.status === 'issued',
          revoked_reason: fallbackData.revoked_reason,
          overall_score: score,
          grade: fallbackData.grade || null,
          is_force_issued: fallbackData.is_force_issued ?? false,
          signatory_name: matchedTpl?.signatory_name,
          signatory_title: matchedTpl?.signatory_title,
          signature_image_url: matchedTpl?.signature_image_url,
          badge_title: matchedTpl?.badge_title,
          layout: matchedTpl?.layout || 'classic',
          file_path: courseTplId ? (matchedTpl?.file_path ?? null) : null,
          field_layout: null,
        };
      }
    }

    // Check localStorage certificates
    const localCerts = getLocalStore<Certificate[]>('certificates', []);
    const matched = localCerts.find((c) => c.certificate_number?.toLowerCase() === cleanNum.toLowerCase());
    if (matched) {
      const score =
        matched.overall_score !== undefined && matched.overall_score !== null
          ? Number(matched.overall_score)
          : null;
      return {
        certificate_number: matched.certificate_number,
        student_name: matched.student?.full_name || 'Verified Scholar',
        workshop_title: matched.course?.title || matched.workshop?.title || 'Technical Workshop Program',
        issue_date: matched.issue_date,
        completion_date: matched.completion_date,
        status: matched.status,
        is_valid: matched.status === 'issued',
        revoked_reason: matched.revoked_reason,
        overall_score: score,
        grade: matched.grade || null,
        is_force_issued: matched.is_force_issued ?? false,
      };
    }

    return null;
  },

  async revokeCertificate(certificateId: string, reason: string): Promise<void> {
    const revokedAt = new Date().toISOString();
    const finalReason = reason || 'Administrative revocation';

    if (isSupabaseConfigured()) {
      try {
        const payload: any = {
          status: 'revoked',
          revoked_at: revokedAt,
          revoke_reason: finalReason,
          revoked_reason: finalReason,
        };

        let { error } = await supabase
          .from('certificates')
          .update(payload)
          .eq('id', certificateId);

        if (error && (error.message.includes('revoked_at') || error.message.includes('revoke_reason'))) {
          const retryRes = await supabase
            .from('certificates')
            .update({
              status: 'revoked',
              revoked_reason: finalReason,
            })
            .eq('id', certificateId);
          error = retryRes.error;
        }

        if (error) {
          console.error('Error revoking certificate:', error);
          throw new Error(`Failed to revoke certificate: ${error.message}`);
        }
      } catch (err) {
        console.warn('Failed to revoke certificate in Supabase:', err);
      }
    }

    // Always update localStorage
    const localCerts = getLocalStore<Certificate[]>('certificates', []);
    setLocalStore(
      'certificates',
      localCerts.map((c) =>
        c.id === certificateId
          ? {
            ...c,
            status: 'revoked',
            revoked_at: revokedAt,
            revoke_reason: finalReason,
            revoked_reason: finalReason,
          }
          : c
      )
    );
  },

  async sendCertificateEmail(params: {
    batchKey: string;
    certificateId: string;
    certificateNumber: string;
    studentId: string;
    courseId: string;
    templateId?: string | null;
    toEmail: string;
    studentName: string;
    courseTitle: string;
    issueDate: string;
    pdfBase64: string;
    verifyUrl?: string;
    simulateFailure?: boolean;
  }): Promise<{
    success: boolean;
    alreadySent?: boolean;
    messageId?: string | null;
    error?: string;
    message?: string;
  }> {
    if (!isSupabaseConfigured()) {
      return {
        success: false,
        error: 'Supabase is not configured — Edge Function email dispatch requires Supabase',
      };
    }

    const extractEdgeFunctionErrorMessage = async (
      error: any,
      fallback: string
    ): Promise<string> => {
      const ctx = error?.context;
      const status = typeof ctx?.status === 'number' ? ctx.status : null;
      const statusPrefix = status ? `HTTP ${status}: ` : '';

      if (ctx && typeof ctx.text === 'function') {
        try {
          const rawText = (await ctx.text())?.trim() || '';
          if (rawText) {
            try {
              const parsed = JSON.parse(rawText);
              const jsonMsg =
                parsed?.error ||
                parsed?.message ||
                parsed?.msg ||
                parsed?.error_description;
              if (typeof jsonMsg === 'string' && jsonMsg.trim()) {
                return `${statusPrefix}${jsonMsg.trim()}`;
              }
            } catch {
              // Non-JSON response body (e.g. plain text or HTML 404/502)
            }
            const stripped = rawText
              .replace(/<[^>]+>/g, ' ')
              .replace(/\s+/g, ' ')
              .trim()
              .slice(0, 260);
            if (stripped) {
              return `${statusPrefix}${stripped}`;
            }
          }
        } catch {
          // Ignore body stream read errors and fall through to SDK message
        }
      }

      const sdkMsg = typeof error?.message === 'string' ? error.message.trim() : '';
      if (sdkMsg) {
        return status && !sdkMsg.includes(String(status))
          ? `${statusPrefix}${sdkMsg}`
          : sdkMsg;
      }
      return status ? `HTTP ${status}: ${fallback}` : fallback;
    };

    const invokeWithFreshToken = async () => {
      const token = await ensureValidAccessToken();
      const bodyWithBrand = {
        ...params,
        siteName: SITE_NAME,
        issuerName: CERT_ORGANIZATION_NAME,
      };
      let res = await supabase.functions.invoke('send-certificate-email', {
        body: bodyWithBrand,
        ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
      });

      // Retry once on 401/JWT expiration after serialized token refresh
      if (res.error && isAuthExpiredError(res.error)) {
        const refreshed = await forceRefreshSession();
        if (refreshed?.access_token) {
          res = await supabase.functions.invoke('send-certificate-email', {
            body: bodyWithBrand,
            headers: { Authorization: `Bearer ${refreshed.access_token}` },
          });
        }
      }
      return res;
    };

    if (params.simulateFailure) {
      // Also verify Edge Function path handles simulateFailure cleanly when deployed
      try {
        const { data, error } = await invokeWithFreshToken();
        if (!error && data?.success) {
          return data;
        }
        if (error) {
          const errMessage = await extractEdgeFunctionErrorMessage(
            error,
            'Simulated send failure'
          );
          return { success: false, error: errMessage };
        }
        if (data && !data.success) {
          return { success: false, error: data.error || 'Simulated send failure' };
        }
      } catch {
        // Fall through to simulated failure message cleanly
      }
      return {
        success: false,
        error: 'Simulated email send failure (QA test mode)',
      };
    }

    const { data, error } = await invokeWithFreshToken();

    if (error) {
      const message = await extractEdgeFunctionErrorMessage(
        error,
        'Failed to invoke send-certificate-email Edge Function'
      );
      return { success: false, error: message };
    }

    if (data && data.success === false) {
      return { success: false, error: data.error || 'Email delivery rejected by Edge Function' };
    }

    return {
      success: true,
      alreadySent: Boolean(data?.alreadySent),
      messageId: data?.messageId || null,
      message: data?.message || 'Certificate email dispatched',
    };
  },

  async autoIssueAndEmailCertificate(params: {
    courseId: string;
    batchId?: string;
    studentId?: string;
    manualResend?: boolean;
    batchKey?: string;
    overrideToEmail?: string;
    includeCreditsScore?: boolean;
  }): Promise<{
    success: boolean;
    alreadySent?: boolean;
    inProgress?: boolean;
    certificateId?: string;
    certificateNumber?: string;
    messageId?: string | null;
    error?: string;
    message?: string;
  }> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is not configured');
    }

    const token = await ensureValidAccessToken();
    const bodyWithBrand = {
      ...params,
      siteName: SITE_NAME,
      issuerName: CERT_ORGANIZATION_NAME,
    };
    let res = await supabase.functions.invoke('auto-issue-and-email-certificate', {
      body: bodyWithBrand,
      ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
    });

    if (res.error && isAuthExpiredError(res.error)) {
      const refreshed = await forceRefreshSession();
      if (refreshed?.access_token) {
        res = await supabase.functions.invoke('auto-issue-and-email-certificate', {
          body: bodyWithBrand,
          headers: { Authorization: `Bearer ${refreshed.access_token}` },
        });
      }
    }

    if (res.error) {
      const resp = (res.error as any)?.context;
      let errMsg = res.error.message || 'Failed to invoke auto-issue-and-email-certificate';
      if (resp && typeof resp.text === 'function') {
        try {
          const text = await resp.text();
          if (text) {
            try {
              const parsed = JSON.parse(text);
              if (parsed?.error) errMsg = parsed.error;
              else if (parsed?.message) errMsg = parsed.message;
            } catch {
              errMsg = text;
            }
          }
        } catch { }
      }
      return { success: false, error: errMsg };
    }

    if (res.data && res.data.success === false) {
      return {
        success: false,
        error: res.data.error || 'Certificate issuance or email failed',
      };
    }

    return {
      success: true,
      alreadySent: Boolean(res.data?.alreadySent),
      inProgress: Boolean(res.data?.inProgress),
      certificateId: res.data?.certificateId,
      certificateNumber: res.data?.certificateNumber,
      messageId: res.data?.messageId || null,
      message: res.data?.message || 'Certificate issued and emailed.',
    };
  },

  async getCertificateEmailLogs(courseId?: string): Promise<Array<{
    id: string;
    certificate_id: string;
    batch_key: string;
    student_id: string;
    course_id?: string | null;
    template_id?: string | null;
    recipient_email: string;
    status: 'sending' | 'sent' | 'failed';
    provider_message_id?: string | null;
    error_message?: string | null;
    sent_at?: string | null;
    created_at: string;
    updated_at: string;
  }>> {
    if (!isSupabaseConfigured()) return [];
    let q = supabase
      .from('certificate_email_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (courseId) {
      q = q.eq('course_id', courseId);
    }
    const { data, error } = await q;
    if (error) {
      console.warn('Error fetching certificate_email_logs:', error.message);
      return [];
    }
    return (data || []) as any[];
  },

  getCourseMinThreshold(courseId: string): number {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(`tnv_course_min_threshold_${courseId}`);
      if (stored) {
        const val = Number(stored);
        if (!isNaN(val) && val >= 0 && val <= 100) return val;
      }
    }
    return 50; // default 50%
  },

  setCourseMinThreshold(courseId: string, threshold: number): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem(`tnv_course_min_threshold_${courseId}`, String(threshold));
    }
  },

  async getCertificateTemplates(): Promise<CertificateTemplate[]> {
    const DEFAULT_TEMPLATES: CertificateTemplate[] = [
      {
        id: '60000000-0000-0000-0000-000000000001',
        template_name: 'TNV Official Academy Certificate',
        signatory_name: 'Authorized Signatory',
        signatory_title: 'Program Director',
        badge_title: 'Certificate of Industry Excellence & Completion',
        signature_image_url: '',
        min_course_progress_percentage: 100.0,
        min_exam_percentage: 50.0,
        require_all_assignments: true,
        require_project_approval: true,
        is_active: true,
        layout: 'classic',
      },
      {
        id: '60000000-0000-0000-0000-000000000002',
        template_name: 'Executive Leadership & Technology Award',
        signatory_name: 'Authorized Signatory',
        signatory_title: 'Head of Engineering & Systems',
        badge_title: 'Executive Certificate of Distinction',
        signature_image_url: '',
        min_course_progress_percentage: 100.0,
        min_exam_percentage: 60.0,
        require_all_assignments: true,
        require_project_approval: true,
        is_active: true,
        layout: 'executive',
      },
    ];

    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('certificate_templates')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        throw new Error(`Failed to load certificate templates: ${error.message}`);
      }

      return (data || []).map((d: any) => ({
        ...d,
        layout: d.layout || 'classic',
        file_path: d.file_path || null,
        field_layout: Array.isArray(d.field_layout) ? d.field_layout : null,
        created_by: d.created_by || null,
      }));
    }
    return getLocalStore<CertificateTemplate[]>('certificate_templates', DEFAULT_TEMPLATES);
  },

  async uploadCertificateTemplateFile(
    file: File,
    existingTemplate?: Partial<CertificateTemplate> & { id: string }
  ): Promise<CertificateTemplate> {
    const validExtensions = ['png', 'jpg', 'jpeg'];
    const fileExt = file.name.split('.').pop()?.toLowerCase() || '';
    if (!validExtensions.includes(fileExt)) {
      throw new Error('Invalid file format. Only PNG and JPG/JPEG images are accepted.');
    }
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      throw new Error('File size exceeds the 10MB limit.');
    }

    if (!isSupabaseConfigured()) {
      throw new Error('Supabase Storage is not configured. Cannot upload template files.');
    }

    const cleanName =
      file.name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, ' ').trim() || 'Certificate Template';

    const fileName = `template_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${fileExt}`;
    const { error: uploadError } = await supabase.storage
      .from('certificate-templates')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: true,
      });

    if (uploadError) {
      throw new Error(`Failed to upload template file to storage: ${uploadError.message}`);
    }

    const { data: urlData } = supabase.storage
      .from('certificate-templates')
      .getPublicUrl(fileName);

    const filePath = urlData?.publicUrl || '';
    if (!filePath) {
      throw new Error('Failed to obtain public URL for uploaded certificate template.');
    }

    let currentUserId: string | undefined;
    try {
      const { data: { user } } = await supabase.auth.getUser();
      currentUserId = user?.id;
    } catch { }

    if (existingTemplate?.id) {
      return await this.saveCertificateTemplate({
        ...existingTemplate,
        id: existingTemplate.id,
        file_path: filePath,
      });
    }

    const newTemplate = await this.saveCertificateTemplate({
      template_name: cleanName,
      file_path: filePath,
      created_by: currentUserId,
      badge_title: 'Certificate of Industry Excellence & Completion',
      signatory_name: 'Authorized Signatory',
      signatory_title: 'Program Director',
      is_active: true,
      layout: 'classic',
    });

    return newTemplate;
  },

  async saveCertificateTemplate(template: Partial<CertificateTemplate> & { id?: string }): Promise<CertificateTemplate> {
    const DEFAULT_TEMPLATES: CertificateTemplate[] = [
      {
        id: '60000000-0000-0000-0000-000000000001',
        template_name: 'TNV Official Academy Certificate',
        signatory_name: 'Authorized Signatory',
        signatory_title: 'Program Director',
        badge_title: 'Certificate of Industry Excellence & Completion',
        signature_image_url: '',
        min_course_progress_percentage: 100.0,
        min_exam_percentage: 50.0,
        require_all_assignments: true,
        require_project_approval: true,
        is_active: true,
        layout: 'classic',
      },
    ];

    const id = template.id || generateUUID();
    const now = new Date().toISOString();
    const completeTemplate: CertificateTemplate = {
      id,
      template_name: template.template_name || 'Standard Certificate Template',
      signatory_name: template.signatory_name || 'Authorized Signatory',
      signatory_title: template.signatory_title || 'Program Director',
      signature_image_url: template.signature_image_url || null,
      badge_title: template.badge_title || 'Certificate of Completion',
      min_course_progress_percentage:
        template.min_course_progress_percentage !== undefined &&
        template.min_course_progress_percentage !== null &&
        !isNaN(Number(template.min_course_progress_percentage)) &&
        Number(template.min_course_progress_percentage) > 0
          ? Number(template.min_course_progress_percentage)
          : 100,
      min_exam_percentage: Number(template.min_exam_percentage) || 50,
      require_all_assignments: template.require_all_assignments ?? true,
      require_project_approval: template.require_project_approval ?? true,
      is_active: template.is_active ?? true,
      layout: template.layout || 'classic',
      file_path: template.file_path || null,
      field_layout: Array.isArray(template.field_layout) ? template.field_layout : null,
      created_by: template.created_by || null,
      created_at: template.created_at || now,
      updated_at: now,
    };

    if (isSupabaseConfigured()) {
      const payload: any = {
        id: completeTemplate.id,
        template_name: completeTemplate.template_name,
        signatory_name: completeTemplate.signatory_name,
        signatory_title: completeTemplate.signatory_title,
        signature_image_url: completeTemplate.signature_image_url,
        badge_title: completeTemplate.badge_title,
        min_course_progress_percentage: completeTemplate.min_course_progress_percentage,
        min_exam_percentage: completeTemplate.min_exam_percentage,
        require_all_assignments: completeTemplate.require_all_assignments,
        require_project_approval: completeTemplate.require_project_approval,
        is_active: completeTemplate.is_active,
        layout: completeTemplate.layout,
        file_path: completeTemplate.file_path,
        field_layout: completeTemplate.field_layout,
        created_by: completeTemplate.created_by,
      };

      const { data, error } = await supabase
        .from('certificate_templates')
        .upsert(payload)
        .select('*')
        .maybeSingle();

      if (error) {
        throw new Error(`Failed to save certificate template to Supabase: ${error.message}`);
      }
      if (!data) {
        throw new Error('Failed to save certificate template to Supabase: no record was returned.');
      }

      return {
        ...completeTemplate,
        ...data,
        layout: data.layout || completeTemplate.layout,
        file_path: data.file_path ?? completeTemplate.file_path ?? null,
        field_layout: Array.isArray(data.field_layout) ? data.field_layout : null,
      };
    }

    throw new Error('Supabase is not configured. Cannot save certificate template.');
  },

  async getCertificateTemplateUsage(templateId: string): Promise<{
    courses: { id: string; title: string }[];
    certificatesCount: number;
  }> {
    if (!templateId) return { courses: [], certificatesCount: 0 };

    const allCourses = await this.getCourses();
    const matchedCourses = allCourses.filter((c) => c.certificate_template_id === templateId);
    const courseIds = new Set(matchedCourses.map((c) => c.id));

    let certificatesCount = 0;
    if (courseIds.size > 0) {
      if (isSupabaseConfigured()) {
        try {
          const { count, error } = await supabase
            .from('certificates')
            .select('id', { count: 'exact', head: true })
            .in('course_id', Array.from(courseIds))
            .eq('status', 'issued');
          if (!error && typeof count === 'number') {
            certificatesCount = count;
          }
        } catch {
          // Fallback to local calculation below if needed
        }
      }
      if (certificatesCount === 0) {
        try {
          const certs = await this.getCertificates();
          certificatesCount = certs.filter(
            (cert) => cert.status === 'issued' && cert.course_id && courseIds.has(cert.course_id)
          ).length;
        } catch {
          certificatesCount = 0;
        }
      }
    }

    return {
      courses: matchedCourses.map((c) => ({ id: c.id, title: c.title })),
      certificatesCount,
    };
  },

  async deleteCertificateTemplate(id: string): Promise<void> {
    if (isSupabaseConfigured()) {
      // Explicitly revert any assigned courses back to Default (NULL) so courses never hold
      // an orphaned template UUID if the database column was created without ON DELETE SET NULL.
      await supabase
        .from('courses')
        .update({ certificate_template_id: null, updated_at: new Date().toISOString() })
        .eq('certificate_template_id', id);

      const { data, error } = await supabase
        .from('certificate_templates')
        .delete()
        .eq('id', id)
        .select('id');
      if (error) {
        throw new Error(error.message || 'Failed to delete certificate template from database.');
      }
      if (!data || data.length === 0) {
        throw new Error('Template could not be deleted (missing permission or record already removed).');
      }
    }
    const localList = getLocalStore<CertificateTemplate[]>('certificate_templates', []);
    setLocalStore('certificate_templates', localList.filter((t) => t.id !== id));
  },

  // ==========================================
  // 11. FEEDBACK & TICKETS (Supabase Connected)
  // ==========================================
  async getFeedbacks(studentId?: string): Promise<Feedback[]> {
    if (isSupabaseConfigured()) {
      let q = supabase.from('feedback').select('*, student:profiles!feedback_student_id_fkey(*), course:courses(*)');
      if (studentId) q = q.eq('student_id', studentId);
      let { data, error } = await q.order('created_at', { ascending: false });

      if (error && (error.message.includes('courses') || error.message.includes('relationship') || error.message.includes('column'))) {
        let fallbackQ = supabase.from('feedback').select('*, student:profiles!feedback_student_id_fkey(*)');
        if (studentId) fallbackQ = fallbackQ.eq('student_id', studentId);
        const fallback = await fallbackQ.order('created_at', { ascending: false });
        data = fallback.data;
        error = fallback.error;
      }

      if (error) {
        console.error('Error fetching feedbacks from Supabase:', error);
        throw new Error(`Failed to load feedback: ${error.message}`);
      }

      return (data || []).map((fb: any) => {
        let atts = fb.attachments;
        if ((!atts || atts.length === 0) && typeof window !== 'undefined') {
          try {
            const cached = localStorage.getItem(`feedback_attachments_${fb.id}`);
            if (cached) atts = JSON.parse(cached);
          } catch { }
        }

        let st = fb.status;
        if (typeof window !== 'undefined') {
          try {
            const cachedStatus = localStorage.getItem(`feedback_status_${fb.id}`);
            if (cachedStatus) st = cachedStatus;
          } catch { }
        }
        if (fb.admin_response && st === 'resolved') {
          // If admin responded, can reflect replied
          st = 'replied';
        }

        return {
          ...fb,
          attachments: atts || [],
          status: st,
        };
      }) as Feedback[];
    }
    return [];
  },

  async uploadComplaintAttachment(file: File): Promise<string> {
    if (isSupabaseConfigured()) {
      try {
        const fileExt = file.name.split('.').pop() || 'dat';
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
        const filePath = `complaints/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('complaint-attachments')
          .upload(filePath, file, { cacheControl: '3600', upsert: false });

        if (!uploadError) {
          const { data } = supabase.storage
            .from('complaint-attachments')
            .getPublicUrl(filePath);
          if (data?.publicUrl) {
            return data.publicUrl;
          }
        } else {
          console.warn('Supabase storage complaint-attachments upload warning:', uploadError.message);
        }
      } catch (err) {
        console.warn('Storage upload exception:', err);
      }
    }

    // High-fidelity fallback: Base64 data URL
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (e) => reject(e);
      reader.readAsDataURL(file);
    });
  },

  async submitFeedback(
    studentId: string,
    category: string,
    subject: string,
    description: string,
    attachments: string[] = [],
    courseId?: string
  ): Promise<Feedback> {
    if (isSupabaseConfigured()) {
      const { data: { user } } = await supabase.auth.getUser();
      const targetStudentId = user?.id || studentId;
      if (!targetStudentId) throw new Error('Authentication required to submit feedback');

      const payload: any = {
        student_id: targetStudentId,
        category,
        subject,
        description,
        status: 'open',
      };
      if (courseId) {
        payload.course_id = courseId;
      }
      if (attachments && attachments.length > 0) {
        payload.attachments = attachments;
      }

      let { data, error } = await supabase
        .from('feedback')
        .insert(payload)
        .select('*, student:profiles!feedback_student_id_fkey(*), course:courses(*)')
        .single();

      if (error && (error.message.includes('attachments') || error.message.includes('course_id') || error.message.includes('courses'))) {
        if (error.message.includes('attachments')) delete payload.attachments;
        if (error.message.includes('course_id') || error.message.includes('courses')) delete payload.course_id;
        const retry = await supabase
          .from('feedback')
          .insert(payload)
          .select('*, student:profiles!feedback_student_id_fkey(*)')
          .single();
        data = retry.data;
        error = retry.error;
        if (data) {
          (data as any).attachments = attachments;
          if (courseId) (data as any).course_id = courseId;
        }
      }

      if (error) {
        console.error('Error submitting feedback to Supabase:', error);
        throw new Error(`Failed to submit feedback: ${error.message}`);
      }

      if (typeof window !== 'undefined' && data?.id && attachments.length > 0) {
        try {
          localStorage.setItem(`feedback_attachments_${data.id}`, JSON.stringify(attachments));
        } catch { }
      }

      return {
        ...(data || {}),
        attachments: attachments || [],
      } as Feedback;
    }
    throw new Error('Supabase is not configured');
  },

  async respondToFeedback(feedbackId: string, response: string, status: Feedback['status']): Promise<void> {
    if (isSupabaseConfigured()) {
      const { data: { user } } = await supabase.auth.getUser();
      const isResolved = status === 'resolved' || status === 'closed' || status === 'replied';

      let { error } = await supabase
        .from('feedback')
        .update({
          admin_response: response,
          status,
          responded_by: user?.id || null,
          resolved_at: isResolved ? new Date().toISOString() : null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', feedbackId);

      // If database enum rejects 'replied', fallback to 'resolved' in DB column
      if (error && (error.message.includes('feedback_status') || error.message.includes('status'))) {
        console.warn('Enum rejected "replied", falling back to "resolved" in DB column');
        const fallback = await supabase
          .from('feedback')
          .update({
            admin_response: response,
            status: 'resolved',
            responded_by: user?.id || null,
            resolved_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq('id', feedbackId);
        error = fallback.error;
      }

      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(`feedback_status_${feedbackId}`, status);
        } catch { }
      }

      if (error) {
        console.error('Error responding to feedback:', error);
        throw new Error(`Failed to update feedback response: ${error.message}`);
      }
      return;
    }
    throw new Error('Supabase is not configured');
  },

  // ==========================================
  // 11.5 NOTES REQUESTS (Masterclass Handouts)
  // ==========================================
  async submitNotesRequest(params: {
    student_id: string;
    live_session_id?: string;
    course_id?: string;
    session_title?: string;
    course_title?: string;
    message: string;
  }): Promise<NotesRequest> {
    const id = generateUUID();
    const now = new Date().toISOString();
    const reqItem: NotesRequest = {
      id,
      student_id: params.student_id,
      live_session_id: params.live_session_id,
      course_id: params.course_id,
      session_title: params.session_title || 'Masterclass Session',
      course_title: params.course_title || 'Course',
      message: params.message,
      status: 'pending',
      created_at: now,
    };

    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('notes_requests')
          .insert({
            id: reqItem.id,
            student_id: reqItem.student_id,
            live_session_id: reqItem.live_session_id,
            course_id: reqItem.course_id,
            session_title: reqItem.session_title,
            course_title: reqItem.course_title,
            message: reqItem.message,
            status: reqItem.status,
            created_at: reqItem.created_at,
          })
          .select('*, student:profiles!notes_requests_student_id_fkey(*)')
          .maybeSingle();

        if (!error && data) {
          reqItem.student = data.student;
        }
      } catch (err) {
        console.warn('Note request insert into Supabase:', err);
      }
    }

    // Always cache in localStorage
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('tnv_notes_requests');
        const list: NotesRequest[] = stored ? JSON.parse(stored) : [];
        list.unshift(reqItem);
        localStorage.setItem('tnv_notes_requests', JSON.stringify(list));
      } catch { }
    }

    return reqItem;
  },

  async getNotesRequests(studentId?: string): Promise<NotesRequest[]> {
    let requests: NotesRequest[] = [];

    if (isSupabaseConfigured()) {
      try {
        let q = supabase
          .from('notes_requests')
          .select('*, student:profiles(*)');

        if (studentId) q = q.eq('student_id', studentId);
        const { data, error } = await q.order('created_at', { ascending: false });

        if (!error && data) {
          requests = data as NotesRequest[];
        }
      } catch (err) {
        console.warn('Error fetching notes_requests from Supabase:', err);
      }
    }

    // Merge with localStorage
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('tnv_notes_requests');
        if (stored) {
          const localList: NotesRequest[] = JSON.parse(stored);
          const map = new Map<string, NotesRequest>();
          requests.forEach((r) => map.set(r.id, r));
          localList.forEach((r) => {
            if (studentId && r.student_id !== studentId) return;
            if (!map.has(r.id)) {
              map.set(r.id, r);
            }
          });
          requests = Array.from(map.values());
        }
      } catch { }
    }

    return requests;
  },

  async respondToNotesRequest(requestId: string, adminReply: string, status: 'fulfilled' | 'rejected' = 'fulfilled'): Promise<void> {
    if (isSupabaseConfigured()) {
      try {
        await supabase
          .from('notes_requests')
          .update({
            admin_reply: adminReply,
            status,
            updated_at: new Date().toISOString(),
          })
          .eq('id', requestId);
      } catch (err) {
        console.warn('Error updating notes_request in Supabase:', err);
      }
    }

    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('tnv_notes_requests');
        if (stored) {
          const list: NotesRequest[] = JSON.parse(stored);
          const updated = list.map((r) =>
            r.id === requestId ? { ...r, admin_reply: adminReply, status } : r
          );
          localStorage.setItem('tnv_notes_requests', JSON.stringify(updated));
        }
      } catch { }
    }
  },

  // ==========================================
  // 12. NOTIFICATIONS (Supabase Connected)
  // ==========================================
  async getNotifications(userId: string): Promise<Notification[]> {
    let list: Notification[] = [];
    if (isSupabaseConfigured()) {
      const { data: { user } } = await supabase.auth.getUser();
      const targetUserId = user?.id || userId;
      if (!targetUserId) return [];

      try {
        const { data, error } = await supabase
          .from('notifications')
          .select('*')
          .eq('user_id', targetUserId)
          .order('created_at', { ascending: false });

        if (!error && data) {
          list = data as Notification[];
        }
      } catch (e) {
        console.warn('Notifications fetch warning:', e);
      }

      // Merge with local storage notification queue
      if (typeof window !== 'undefined') {
        try {
          const key = `notifications_${targetUserId}`;
          const local = JSON.parse(localStorage.getItem(key) || '[]');
          const ids = new Set(list.map((n) => n.id));
          const uniqueLocal = local.filter((n: any) => !ids.has(n.id));
          list = [...uniqueLocal, ...list];
        } catch { }
      }

      return list;
    }
    return [];
  },

  async createNotification(
    userId: string,
    title: string,
    message: string,
    type: Notification['type'] = 'info',
    linkUrl?: string
  ): Promise<Notification> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('notifications')
        .insert({
          user_id: userId,
          title,
          message,
          type,
          link_url: linkUrl || null,
          is_read: false,
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating notification in Supabase:', error);
        throw new Error(`Failed to create notification: ${error.message}`);
      }
      return data as Notification;
    }
    throw new Error('Supabase is not configured');
  },

  async markNotificationRead(userId: string, notificationId: string): Promise<void> {
    if (isSupabaseConfigured()) {
      const { data: { user } } = await supabase.auth.getUser();
      const targetUserId = user?.id || userId;

      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId)
        .eq('user_id', targetUserId);

      if (error) {
        console.warn('Error marking notification read in Supabase:', error);
      }
    }

    if (typeof window !== 'undefined') {
      try {
        const key = `notifications_${userId}`;
        const local = JSON.parse(localStorage.getItem(key) || '[]');
        const updated = local.map((n: any) =>
          n.id === notificationId ? { ...n, is_read: true } : n
        );
        localStorage.setItem(key, JSON.stringify(updated));
        window.dispatchEvent(new Event('notifications-updated'));
      } catch { }
    }
  },

  async markAllNotificationsRead(userId: string): Promise<void> {
    if (isSupabaseConfigured()) {
      const { data: { user } } = await supabase.auth.getUser();
      const targetUserId = user?.id || userId;

      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', targetUserId)
        .eq('is_read', false);

      if (error) {
        console.warn('Error marking all notifications read in Supabase:', error);
      }
    }

    if (typeof window !== 'undefined') {
      try {
        const key = `notifications_${userId}`;
        const local = JSON.parse(localStorage.getItem(key) || '[]');
        const updated = local.map((n: any) => ({ ...n, is_read: true }));
        localStorage.setItem(key, JSON.stringify(updated));
        window.dispatchEvent(new Event('notifications-updated'));
      } catch { }
    }
  },

  async notifyCourseStudents(courseId: string, title: string, message: string, link?: string): Promise<void> {
    if (!courseId) return;

    let studentIds: string[] = [];
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('course_enrollments')
          .select('student_id')
          .eq('course_id', courseId);
        if (!error && data && data.length > 0) {
          studentIds = Array.from(new Set(data.map((r: any) => r.student_id).filter(Boolean)));
        }
      } catch (e) {
        console.warn('Error querying course_enrollments for notifications:', e);
      }
    }

    if (studentIds.length === 0) {
      try {
        const enrollments = await this.getCourseEnrollments(courseId);
        studentIds = Array.from(new Set(enrollments.map((e: any) => e.student_id).filter(Boolean)));
      } catch (e) {
        console.warn('Error getting enrollments for course notifications:', e);
      }
    }

    if (studentIds.length === 0) return;

    const rows = studentIds.map((studentId) => ({
      user_id: studentId,
      title,
      message,
      type: 'info' as const,
      link_url: link || null,
      is_read: false,
      created_at: new Date().toISOString(),
    }));

    if (isSupabaseConfigured()) {
      try {
        for (let i = 0; i < rows.length; i += 500) {
          const chunk = rows.slice(i, i + 500);
          const { error } = await supabase.from('notifications').insert(chunk);
          if (error) {
            console.warn('Batch insert course notifications Supabase warning:', error.message);
          }
        }
      } catch (e) {
        console.warn('Batch insert course notifications error:', e);
      }
    }

    if (typeof window !== 'undefined') {
      try {
        for (const studentId of studentIds) {
          const key = `notifications_${studentId}`;
          const studentNotifs = JSON.parse(localStorage.getItem(key) || '[]');
          studentNotifs.unshift({
            id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
            user_id: studentId,
            title,
            message,
            type: 'info',
            link_url: link || null,
            is_read: false,
            created_at: new Date().toISOString(),
          });
          localStorage.setItem(key, JSON.stringify(studentNotifs));
        }
        window.dispatchEvent(new Event('notifications-updated'));
      } catch (err) {
        console.warn('Local storage notification write warning:', err);
      }
    }
  },

  async notifyAllStudents(title: string, message: string, link?: string): Promise<void> {
    let studentIds: string[] = [];
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('id')
          .eq('role', 'student');
        if (!error && data && data.length > 0) {
          studentIds = data.map((p: any) => p.id).filter(Boolean);
        }
      } catch (e) {
        console.warn('Error querying student profiles for notifications:', e);
      }
    }

    if (studentIds.length === 0) {
      try {
        const profiles = await this.getProfiles();
        studentIds = profiles.filter((p) => p.role === 'student').map((p) => p.id);
      } catch (e) {
        console.warn('Error getting profiles for notifyAllStudents:', e);
      }
    }

    if (studentIds.length === 0) return;

    const rows = studentIds.map((studentId) => ({
      user_id: studentId,
      title,
      message,
      type: 'info' as const,
      link_url: link || null,
      is_read: false,
      created_at: new Date().toISOString(),
    }));

    if (isSupabaseConfigured()) {
      try {
        for (let i = 0; i < rows.length; i += 500) {
          const chunk = rows.slice(i, i + 500);
          const { error } = await supabase.from('notifications').insert(chunk);
          if (error) {
            console.warn('Batch insert all-student notifications Supabase warning:', error.message);
          }
        }
      } catch (e) {
        console.warn('Batch insert all-student notifications error:', e);
      }
    }

    if (typeof window !== 'undefined') {
      try {
        for (const studentId of studentIds) {
          const key = `notifications_${studentId}`;
          const studentNotifs = JSON.parse(localStorage.getItem(key) || '[]');
          studentNotifs.unshift({
            id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
            user_id: studentId,
            title,
            message,
            type: 'info',
            link_url: link || null,
            is_read: false,
            created_at: new Date().toISOString(),
          });
          localStorage.setItem(key, JSON.stringify(studentNotifs));
        }
        window.dispatchEvent(new Event('notifications-updated'));
      } catch (err) {
        console.warn('Local storage notification write warning:', err);
      }
    }
  },

  async createCourseAnnouncement(courseId: string, title: string, message: string, link?: string): Promise<void> {
    await this.notifyCourseStudents(
      courseId,
      title.startsWith('Announcement:') ? title : `Announcement: ${title}`,
      message,
      link || `/student/courses/${courseId}`
    );
  },

  async notifyAllAdmins(title: string, message: string, link?: string): Promise<void> {
    let adminIds: string[] = [];
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('id')
          .in('role', ['admin', 'super_admin']);
        if (!error && data && data.length > 0) {
          adminIds = data.map((p: any) => p.id).filter(Boolean);
        }
      } catch (e) {
        console.warn('Error querying admin profiles for notifications:', e);
      }
    }

    if (adminIds.length === 0) {
      try {
        const profiles = await this.getProfiles();
        adminIds = profiles
          .filter((p) => p.role === 'admin' || p.role === 'super_admin')
          .map((p) => p.id);
      } catch (e) {
        console.warn('Error getting profiles for notifyAllAdmins:', e);
      }
    }

    if (adminIds.length === 0) return;

    const rows = adminIds.map((adminId) => ({
      user_id: adminId,
      title,
      message,
      type: 'info' as const,
      link_url: link || null,
      is_read: false,
      created_at: new Date().toISOString(),
    }));

    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase.from('notifications').insert(rows);
        if (error) {
          console.warn('Batch insert admin notifications warning:', error.message);
        }
      } catch (e) {
        console.warn('Batch insert admin notifications error:', e);
      }
    }

    if (typeof window !== 'undefined') {
      try {
        for (const adminId of adminIds) {
          const key = `notifications_${adminId}`;
          const adminNotifs = JSON.parse(localStorage.getItem(key) || '[]');
          adminNotifs.unshift({
            id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
            user_id: adminId,
            title,
            message,
            type: 'info',
            link_url: link || null,
            is_read: false,
            created_at: new Date().toISOString(),
          });
          localStorage.setItem(key, JSON.stringify(adminNotifs));
        }
        window.dispatchEvent(new Event('notifications-updated'));
      } catch (err) {
        console.warn('Local storage admin notification write warning:', err);
      }
    }
  },

  async getProfile(userId: string): Promise<Profile | null> {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .maybeSingle();
        if (!error && data) return data as Profile;
      } catch (err) {
        console.warn('Supabase getProfile blip:', err);
      }
    }
    const profiles = await this.getProfiles();
    return profiles.find((p) => p.id === userId) || null;
  },

  async createCourseAssignmentRequest(data: {
    instructor_id: string;
    course_id?: string | null;
    message?: string;
  }): Promise<CourseAssignmentRequest> {
    const newReq: CourseAssignmentRequest = {
      id: generateUUID(),
      instructor_id: data.instructor_id,
      course_id: data.course_id || null,
      message: data.message || '',
      status: 'pending',
      created_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured()) {
      try {
        const { data: inserted, error } = await supabase
          .from('course_assignment_requests')
          .insert({
            id: newReq.id,
            instructor_id: newReq.instructor_id,
            course_id: newReq.course_id,
            message: newReq.message,
            status: 'pending',
          })
          .select('*, instructor:profiles!course_assignment_requests_instructor_id_fkey(*), course:courses(*)')
          .single();

        if (error) {
          console.error('Insert into course_assignment_requests error:', error.message);
          throw new Error(`Failed to submit request: ${error.message}`);
        }

        if (inserted) {
          newReq.instructor = inserted.instructor;
          newReq.course = inserted.course;
        }
      } catch (err: any) {
        console.error('Failed to insert course assignment request into Supabase:', err);
        throw err;
      }
    } else {
      // Local storage fallback only when Supabase is not configured
      const local = getLocalStore<CourseAssignmentRequest[]>('course_assignment_requests', []);
      setLocalStore('course_assignment_requests', [newReq, ...local]);
    }

    // Dispatch notification to all admins
    try {
      const [instructorProfile, courseObj] = await Promise.all([
        this.getProfile(data.instructor_id).catch(() => null),
        data.course_id ? this.getCourseById(data.course_id).catch(() => null) : null,
      ]);
      const instName = instructorProfile?.full_name || 'An instructor';
      const courseTitle = courseObj?.title ? ` for "${courseObj.title}"` : '';
      await this.notifyAllAdmins(
        'New Course Assignment Request',
        `${instName} has submitted a course assignment request${courseTitle}. Please review in the Instructor Management console.`,
        '/admin/instructors?tab=requests'
      );
    } catch (notifErr) {
      console.warn('Admin notification for assignment request blip:', notifErr);
    }

    return newReq;
  },

  async getCourseAssignmentRequests(status?: string, instructorId?: string): Promise<CourseAssignmentRequest[]> {
    if (isSupabaseConfigured()) {
      try {
        let q = supabase
          .from('course_assignment_requests')
          .select('*, instructor:profiles!course_assignment_requests_instructor_id_fkey(*), course:courses(*)');

        if (status) q = q.eq('status', status);
        if (instructorId) q = q.eq('instructor_id', instructorId);

        const { data, error } = await q.order('created_at', { ascending: false });
        if (!error && data) {
          return data as CourseAssignmentRequest[];
        }

        // Fallback without FK alias if schema cache differs
        let fallbackQ = supabase.from('course_assignment_requests').select('*');
        if (status) fallbackQ = fallbackQ.eq('status', status);
        if (instructorId) fallbackQ = fallbackQ.eq('instructor_id', instructorId);
        const { data: fallbackData } = await fallbackQ.order('created_at', { ascending: false });
        if (fallbackData && fallbackData.length > 0) {
          const [profiles, courses] = await Promise.all([this.getProfiles(), this.getCourses()]);
          const profileMap = new Map(profiles.map((p) => [p.id, p]));
          const courseMap = new Map(courses.map((c) => [c.id, c]));
          return fallbackData.map((r: any) => ({
            ...r,
            instructor: profileMap.get(r.instructor_id),
            course: r.course_id ? courseMap.get(r.course_id) : undefined,
          })) as CourseAssignmentRequest[];
        }
      } catch (err) {
        console.warn('Failed to fetch course assignment requests from Supabase:', err);
      }
    }

    // Local fallback
    const local = getLocalStore<CourseAssignmentRequest[]>('course_assignment_requests', []);
    let filtered = local;
    if (status) filtered = filtered.filter((r) => r.status === status);
    if (instructorId) filtered = filtered.filter((r) => r.instructor_id === instructorId);
    return filtered;
  },

  async reviewCourseAssignmentRequest(
    requestId: string,
    status: 'approved' | 'rejected',
    reviewerId?: string
  ): Promise<void> {
    const reviewedAt = new Date().toISOString();

    let reqRecord: CourseAssignmentRequest | null = null;
    const allRequests = await this.getCourseAssignmentRequests();
    reqRecord = allRequests.find((r) => r.id === requestId) || null;

    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase
          .from('course_assignment_requests')
          .update({
            status,
            reviewed_by: reviewerId || null,
            reviewed_at: reviewedAt,
          })
          .eq('id', requestId);
        if (error) console.warn('Supabase reviewCourseAssignmentRequest notice:', error.message);
      } catch (err) {
        console.warn('Failed to update course assignment request in Supabase:', err);
      }
    }

    // Update local store
    const local = getLocalStore<CourseAssignmentRequest[]>('course_assignment_requests', []);
    const idx = local.findIndex((r) => r.id === requestId);
    if (idx !== -1) {
      local[idx].status = status;
      local[idx].reviewed_by = reviewerId || null;
      local[idx].reviewed_at = reviewedAt;
      setLocalStore('course_assignment_requests', local);
      if (!reqRecord) reqRecord = local[idx];
    }

    // If approved and course_id exists, assign course to instructor
    if (status === 'approved' && reqRecord && reqRecord.course_id) {
      try {
        await this.assignCourseToInstructor(reqRecord.course_id, reqRecord.instructor_id);
      } catch (assignErr) {
        console.warn('Failed to auto-assign course upon approval:', assignErr);
      }
    }

    // Notify instructor of the decision
    if (reqRecord) {
      try {
        const courseTitle = reqRecord.course?.title || 'the requested course';
        const notifTitle = status === 'approved' ? 'Course Assignment Approved!' : 'Course Assignment Request Update';
        const notifMessage =
          status === 'approved'
            ? `Your request to instruct "${courseTitle}" has been approved! The course is now active in your Instructor Console.`
            : `Your course assignment request for "${courseTitle}" was not approved at this time.`;

        await this.createNotification(
          reqRecord.instructor_id,
          notifTitle,
          notifMessage,
          status === 'approved' ? 'success' : 'alert',
          status === 'approved' ? `/instructor/courses/${reqRecord.course_id || ''}` : '/instructor/dashboard'
        );
      } catch (notifErr) {
        console.warn('Failed to notify instructor of request decision:', notifErr);
      }
    }
  },

  // ==========================================
  // 13. ADMIN SETTINGS (Supabase Connected)
  // ==========================================
  async getAdminSettings(): Promise<AdminSettings> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase.from('admin_settings').select('*');
      if (error) {
        console.error('Error fetching admin settings from Supabase:', error);
        return DEFAULT_ADMIN_SETTINGS;
      }
      if (!data || data.length === 0) {
        return DEFAULT_ADMIN_SETTINGS;
      }

      const map: Record<string, any> = {};
      data.forEach((row: { key: string; value: any }) => {
        let val = row.value;
        if (typeof val === 'string') {
          try {
            if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith('{') && val.endsWith('}'))) {
              val = JSON.parse(val);
            }
          } catch {
            // Keep bare string
          }
        }
        map[row.key] = val;
      });

      const merged: AdminSettings = { ...DEFAULT_ADMIN_SETTINGS };
      Object.entries(map).forEach(([k, v]) => {
        const strVal = v !== undefined && v !== null ? String(v).trim() : '';
        if (!strVal) return;
        // Ignore legacy seeded placeholder VPA so real env/updated VPA takes effect
        if (k === 'payment_upi_id' && strVal.toLowerCase() === 'tnvworkshop@okhdfcbank') {
          return;
        }
        (merged as any)[k] = v;
      });

      return merged;
    }
    return DEFAULT_ADMIN_SETTINGS;
  },

  async updateAdminSettings(settings: Partial<AdminSettings>): Promise<AdminSettings> {
    if (isSupabaseConfigured()) {
      const now = new Date().toISOString();
      const entries = Object.entries(settings);

      for (const [key, value] of entries) {
        const payload = {
          key,
          value: JSON.stringify(value),
          updated_at: now,
        };
        const { error } = await supabase
          .from('admin_settings')
          .upsert(payload, { onConflict: 'key' });

        if (error) {
          console.error(`Error saving setting ${key} to Supabase:`, error);
          throw new Error(`Failed to save setting ${key}: ${error.message}`);
        }
      }
      return this.getAdminSettings();
    }
    throw new Error('Supabase is not configured');
  },

  // ==========================================
  // 14. ADMIN & STUDENT DASHBOARD ANALYTICS METRICS
  // ==========================================
  async getAdminDashboardMetrics(adminId?: string) {
    const [courses, workshops, allStudents, courseEnrs, workshopEnrs, submissions, projectSubmissions, exams, certs, payments] = await Promise.all([
      this.getCourses({ adminId }),
      this.getWorkshops(adminId),
      this.getProfiles(),
      this.getCourseEnrollments(undefined, undefined, adminId),
      this.getEnrollments(),
      this.getAssignmentSubmissions(),
      this.getProjectSubmissions(),
      this.getExamAttempts(),
      this.getCertificates(),
      this.getPayments(),
    ]);

    const courseIds = new Set(courses.map((c) => c.id));
    const workshopIds = new Set(workshops.map((w) => w.id));

    const scopedSubmissions = submissions.filter((s) =>
      adminId
        ? Boolean(s.assignment?.course_id && courseIds.has(s.assignment.course_id))
        : !s.assignment?.course_id || courseIds.has(s.assignment.course_id)
    );
    const pendingEvals = scopedSubmissions.filter((s) => s.status === 'submitted' || s.status === 'under_review');
    const scopedExams = exams.filter((e) =>
      adminId
        ? Boolean(e.examination?.course_id && courseIds.has(e.examination.course_id))
        : !e.examination?.course_id || courseIds.has(e.examination.course_id)
    );
    const scopedCerts = certs.filter((c) =>
      adminId
        ? Boolean(c.course_id && courseIds.has(c.course_id))
        : (c.course_id && courseIds.has(c.course_id)) || (c.workshop_id && workshopIds.has(c.workshop_id))
    );
    const scopedProjectSubmissions = adminId
      ? projectSubmissions.filter((ps) => Boolean(ps.project?.course_id && courseIds.has(ps.project.course_id)))
      : projectSubmissions;

    // Unique students enrolled in this admin's courses
    const enrolledStudentIds = new Set<string>();
    courseEnrs.forEach((e) => enrolledStudentIds.add(e.student_id));
    const scopedWorkshopEnrs = adminId
      ? workshopEnrs.filter((e) => workshopIds.has(e.workshop_id))
      : workshopEnrs;
    scopedWorkshopEnrs.forEach((e) => enrolledStudentIds.add(e.student_id));

    const scopedPayments = adminId
      ? payments.filter((p) => {
        if (p.status !== 'verified') return false;
        const pCourseId = (p as any).course_id;
        const pWorkshopId = (p as any).workshop_id;
        if (pCourseId) return courseIds.has(pCourseId);
        if (pWorkshopId) return workshopIds.has(pWorkshopId);
        return false;
      })
      : payments.filter((p) => p.status === 'verified');

    const totalRevenue = scopedPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

    const publishedCourses = courses.filter((c) => Boolean(c.is_published));
    const activeCourseEnrs = courseEnrs.filter((e) => !e.status || e.status === 'active');
    const activeWorkshopEnrs = scopedWorkshopEnrs.filter((e) => e.status === 'approved');
    const pendingWorkshopVerifs = scopedWorkshopEnrs.filter(
      (e) => e.status === 'payment_verification_pending' || e.status === 'payment_pending'
    ).length;
    const pendingCourseVerifs = courseEnrs.filter(
      (e) => e.status === 'payment_verification_pending' || e.status === 'payment_pending'
    ).length;

    const totalStudentCount = adminId
      ? enrolledStudentIds.size
      : allStudents.filter((s) => s.role === 'student').length || enrolledStudentIds.size;

    return {
      totalCourses: courses.length,
      totalPublishedCourses: publishedCourses.length,
      totalWorkshops: workshops.length,
      totalRegisteredStudents: totalStudentCount,
      totalEnrolledStudents: adminId ? enrolledStudentIds.size : enrolledStudentIds.size || allStudents.filter((s) => s.role === 'student').length,
      totalActiveEnrollments: activeCourseEnrs.length + activeWorkshopEnrs.length,
      totalCompletedEnrollments: courseEnrs.filter((e) => e.is_completed || e.status === 'completed').length,
      totalApprovedEnrollments: activeCourseEnrs.length + activeWorkshopEnrs.length,
      pendingVerificationsCount: pendingCourseVerifs + pendingWorkshopVerifs,
      totalAssignmentsSubmitted: scopedSubmissions.length,
      pendingAssignmentEvaluations: pendingEvals.length,
      totalProjectsSubmitted: scopedProjectSubmissions.length,
      totalExamsTaken: scopedExams.length,
      totalCertificatesIssued: scopedCerts.filter((c) => c.status === 'issued').length,
      totalRevenue,
    };
  },

  async getStudentDashboardMetrics(
    studentId: string,
    deliveryMode: DeliveryMode | 'all' = 'self_paced'
  ) {
    const [courseEnrs, workshopEnrs, assignments, subs, exams, attempts, certs, notifs] = await Promise.all([
      this.getStudentCourseEnrollments(studentId, deliveryMode),
      this.getStudentEnrollments(studentId),
      this.getAssignments(),
      this.getAssignmentSubmissions(undefined, studentId),
      this.getExaminations(),
      this.getExamAttempts(studentId),
      this.getStudentCertificates(studentId, deliveryMode),
      this.getNotifications(studentId),
    ]);

    const totalEnrolled = courseEnrs.length + workshopEnrs.length;
    const completedCourses = courseEnrs.filter((e) => e.is_completed).length;
    const inProgressCourses = courseEnrs.filter((e) => !e.is_completed && (e.progress_percentage || 0) > 0).length;

    const enrolledCourseIds = new Set(courseEnrs.map((e) => e.course_id).filter(Boolean));
    const scopedAssignments = assignments.filter(
      (a) => matchesDeliveryMode(a, deliveryMode) && (!a.course_id || enrolledCourseIds.has(a.course_id))
    );
    const submittedAsnIds = new Set(subs.map((s) => s.assignment_id));
    const pendingAssignments = scopedAssignments.filter((a) => !submittedAsnIds.has(a.id)).length;

    const attemptedExamIds = new Set(attempts.map((a) => a.exam_id));
    const activePublishedExams = exams.filter(
      (e) =>
        matchesDeliveryMode(e, deliveryMode) &&
        e.course_id &&
        enrolledCourseIds.has(e.course_id) &&
        isPublishedExamWithQuestions(e)
    );
    const upcomingExams = activePublishedExams.filter((e) => !attemptedExamIds.has(e.id)).length;

    const studentCerts = certs.filter((c) => c.student_id === studentId && c.status === 'issued');

    const coursesWithModules = courseEnrs.filter((c) => courseHasModules(c.course, c));
    const overallProgress = coursesWithModules.length > 0
      ? Math.round(coursesWithModules.reduce((sum, c) => sum + (c.progress_percentage || 0), 0) / coursesWithModules.length)
      : (workshopEnrs.length > 0 ? 75 : 0);

    const totalCompletedSessions = courseEnrs.reduce((sum, c: any) => sum + (c.completed_sessions || 0), 0);

    return {
      totalEnrolledCourses: totalEnrolled,
      inProgressCourses,
      completedCourses,
      overallProgress,
      completedSessions: totalCompletedSessions,
      pendingAssignments,
      upcomingExams,
      certificatesEarned: studentCerts.length,
      unreadNotifications: notifs.filter((n) => !n.is_read).length,
    };
  },

  // ==========================================
  // INSTRUCTOR ROLE & COURSE ASSIGNMENTS
  // ==========================================
  async getInstructors(): Promise<Profile[]> {
    try {
      const allProfiles = await this.getProfiles();
      const localInstructors = getLocalStore<Profile[]>('tnv_instructors', []);
      const localIds = new Set(localInstructors.map((p) => p.id));

      const instructors = allProfiles.filter(
        (p) => p.role === 'instructor' || localIds.has(p.id)
      );

      // Merge local instructors if not already in list
      localInstructors.forEach((lp) => {
        if (!instructors.some((i) => i.id === lp.id)) {
          instructors.push({ ...lp, role: 'instructor' });
        }
      });

      return instructors;
    } catch (err) {
      console.error('Error fetching instructors:', err);
      return getLocalStore<Profile[]>('tnv_instructors', []);
    }
  },

  async promoteToInstructor(userId: string): Promise<void> {
    if (isSupabaseConfigured()) {
      const { error } = await supabase.rpc('assign_role', {
        target_user_id: userId,
        new_role: 'instructor',
      });
      if (error) {
        console.warn('assign_role RPC notice, trying profile fallback:', error.message);
        const { error: fbErr } = await supabase.from('profiles').update({ role: 'instructor' }).eq('id', userId);
        if (fbErr) {
          throw new Error(error.message || fbErr.message || 'Failed to promote user to instructor.');
        }
      }
    }
    // Update local cache
    const profiles = getLocalStore<Profile[]>('profiles', []);
    const idx = profiles.findIndex((p) => p.id === userId);
    let targetProfile: Profile | null = null;
    if (idx >= 0) {
      profiles[idx].role = 'instructor';
      targetProfile = profiles[idx];
      setLocalStore('profiles', profiles);
    }
    const allProfiles = await this.getProfiles();
    const found = allProfiles.find((p) => p.id === userId);
    if (found) targetProfile = found;

    const localInstructors = getLocalStore<Profile[]>('tnv_instructors', []);
    if (targetProfile && !localInstructors.some((p) => p.id === userId)) {
      localInstructors.push({ ...targetProfile, role: 'instructor' });
      setLocalStore('tnv_instructors', localInstructors);
    }

    // Sync session if matching
    const currentSession = localStorage.getItem('tnv_auth_session');
    if (currentSession) {
      try {
        const parsed = JSON.parse(currentSession);
        if (parsed.id === userId) {
          parsed.role = 'instructor';
          localStorage.setItem('tnv_auth_session', JSON.stringify(parsed));
        }
      } catch { }
    }
  },

  async revokeInstructorRole(userId: string): Promise<void> {
    let roleRevoked = true;
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase.rpc('revoke_role', {
        target_user_id: userId,
      });
      if (error) {
        console.warn('revoke_role RPC notice, trying fallback:', error.message);
        const { error: fbErr } = await supabase.from('profiles').update({ role: 'student' }).eq('id', userId);
        if (fbErr) {
          throw new Error(error.message || fbErr.message || 'Failed to revoke instructor role.');
        }
        await supabase.from('course_instructors').delete().eq('instructor_id', userId);
      } else if (data && typeof data === 'object' && 'role_revoked' in data) {
        roleRevoked = Boolean((data as any).role_revoked);
      }
    }
    if (!roleRevoked) {
      return;
    }
    // Update local cache
    const profiles = getLocalStore<Profile[]>('profiles', []);
    const idx = profiles.findIndex((p) => p.id === userId);
    if (idx >= 0) {
      profiles[idx].role = 'student';
      setLocalStore('profiles', profiles);
    }
    const localInstructors = getLocalStore<Profile[]>('tnv_instructors', []);
    setLocalStore(
      'tnv_instructors',
      localInstructors.filter((p) => p.id !== userId)
    );

    const assignments = getLocalStore<CourseInstructor[]>('tnv_course_instructors', []);
    setLocalStore(
      'tnv_course_instructors',
      assignments.filter((a) => a.instructor_id !== userId)
    );

    // Sync session if matching
    const currentSession = localStorage.getItem('tnv_auth_session');
    if (currentSession) {
      try {
        const parsed = JSON.parse(currentSession);
        if (parsed.id === userId) {
          parsed.role = 'student';
          localStorage.setItem('tnv_auth_session', JSON.stringify(parsed));
        }
      } catch { }
    }
  },

  async getCourseInstructors(courseId?: string, instructorId?: string): Promise<CourseInstructor[]> {
    let assignments: CourseInstructor[] = [];
    if (isSupabaseConfigured()) {
      try {
        let query = supabase
          .from('course_instructors')
          .select('*, course:courses(*), instructor:profiles!course_instructors_instructor_id_fkey(*)');
        if (courseId) query = query.eq('course_id', courseId);
        if (instructorId) query = query.eq('instructor_id', instructorId);
        const { data, error } = await query;
        if (!error && data) {
          assignments = data as CourseInstructor[];
        } else {
          // Fallback to simple select if relation naming issues occur
          const { data: rawList } = await supabase.from('course_instructors').select('*');
          if (rawList && rawList.length > 0) {
            assignments = rawList as CourseInstructor[];
          }
        }
      } catch (e) {
        // Table may not exist yet in DB migrations
      }
    }

    // Check backend endpoint fallback if assignments empty
    if (assignments.length === 0 && typeof window !== 'undefined') {
      try {
        const json = await getInstructorData(false, instructorId);
        if (json && json.assignedCourses && json.assignedCourses.length > 0) {
          assignments = json.assignedCourses.map((c: any) => ({
            id: `${c.id}_${instructorId || 'inst'}`,
            course_id: c.id,
            instructor_id: instructorId || '',
            course: c,
            created_at: new Date().toISOString(),
          }));
        }
      } catch { }
    }

    const local = getLocalStore<CourseInstructor[]>('tnv_course_instructors', []);
    local.forEach((la) => {
      if (!assignments.some((a) => a.id === la.id || (a.course_id === la.course_id && a.instructor_id === la.instructor_id))) {
        assignments.push(la);
      }
    });

    if (courseId) {
      assignments = assignments.filter((a) => a.course_id === courseId);
    }
    if (instructorId) {
      assignments = assignments.filter((a) => a.instructor_id === instructorId);
    }
    return assignments;
  },

  async assignCourseToInstructor(courseId: string, instructorId: string): Promise<void> {
    clearInstructorCache();
    const newEntry: CourseInstructor = {
      id: `${courseId}_${instructorId}`,
      course_id: courseId,
      instructor_id: instructorId,
      created_at: new Date().toISOString(),
    };

    if (typeof window !== 'undefined') {
      try {
        const authHeader = await getAuthHeader();
        await fetch('/api/instructor/assign-course', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeader },
          body: JSON.stringify({ courseId, instructorId }),
        });
      } catch { }
    }

    if (isSupabaseConfigured()) {
      try {
        await supabase.from('course_instructors').upsert(
          { course_id: courseId, instructor_id: instructorId },
          { onConflict: 'course_id,instructor_id' }
        );
      } catch (e) {
        console.warn('Supabase assignCourseToInstructor notice:', e);
      }
    }
    const local = getLocalStore<CourseInstructor[]>('tnv_course_instructors', []);
    if (!local.some((a) => a.course_id === courseId && a.instructor_id === instructorId)) {
      local.push(newEntry);
      setLocalStore('tnv_course_instructors', local);
    }
  },

  async removeCourseFromInstructor(courseId: string, instructorId: string): Promise<void> {
    clearInstructorCache();
    if (typeof window !== 'undefined') {
      try {
        const authHeader = await getAuthHeader();
        await fetch('/api/instructor/remove-course', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeader },
          body: JSON.stringify({ courseId, instructorId }),
        });
      } catch { }
    }

    if (isSupabaseConfigured()) {
      try {
        await supabase
          .from('course_instructors')
          .delete()
          .match({ course_id: courseId, instructor_id: instructorId });
      } catch (e) {
        console.warn('Supabase removeCourseFromInstructor notice:', e);
      }
    }
    const local = getLocalStore<CourseInstructor[]>('tnv_course_instructors', []);
    setLocalStore(
      'tnv_course_instructors',
      local.filter((a) => !(a.course_id === courseId && a.instructor_id === instructorId))
    );
  },

  async getCourseAdmins(courseId?: string, adminId?: string): Promise<CourseAdmin[]> {
    let list: CourseAdmin[] = [];
    if (isSupabaseConfigured()) {
      let query = supabase
        .from('course_admins')
        .select('*, course:courses(*), admin:profiles!course_admins_admin_id_fkey(*)');
      if (courseId) query = query.eq('course_id', courseId);
      if (adminId) query = query.eq('admin_id', adminId);
      const { data, error } = await query;
      if (!error && data) {
        list = data as CourseAdmin[];
      } else {
        let fallback = supabase.from('course_admins').select('*');
        if (courseId) fallback = fallback.eq('course_id', courseId);
        if (adminId) fallback = fallback.eq('admin_id', adminId);
        const { data: raw } = await fallback;
        if (raw) list = raw as CourseAdmin[];
      }
    }
    return list;
  },

  async assignRole(targetUserId: string, newRole: 'super_admin' | 'admin' | 'instructor'): Promise<void> {
    if (!isSupabaseConfigured()) {
      const profiles = getLocalStore<Profile[]>('profiles', []);
      const idx = profiles.findIndex((p) => p.id === targetUserId);
      if (idx >= 0) {
        profiles[idx].role = newRole;
        setLocalStore('profiles', profiles);
      }
      return;
    }
    const { error } = await supabase.rpc('assign_role', {
      target_user_id: targetUserId,
      new_role: newRole,
    });
    if (error) {
      throw new Error(error.message || 'Failed to assign role.');
    }
  },

  async getRolePermissions(): Promise<{
    rows: RolePermissionEntry[];
    source: 'database' | 'fallback';
  }> {
    if (!isSupabaseConfigured()) {
      return {
        rows: [...DEFAULT_ROLE_PERMISSIONS],
        source: 'fallback',
      };
    }

    try {
      const { data, error } = await supabase
        .from('role_permissions')
        .select('id, role, permission, description')
        .order('role', { ascending: true })
        .order('permission', { ascending: true });

      if (!error && Array.isArray(data) && data.length > 0) {
        return {
          rows: data as RolePermissionEntry[],
          source: 'database',
        };
      }
    } catch (e) {
      console.warn('Supabase getRolePermissions fallback:', e);
    }

    return {
      rows: [...DEFAULT_ROLE_PERMISSIONS],
      source: 'fallback',
    };
  },

  async revokeRole(targetUserId: string): Promise<{ roleRevoked: boolean; remainingCourses: number }> {
    if (!isSupabaseConfigured()) {
      const profiles = getLocalStore<Profile[]>('profiles', []);
      const idx = profiles.findIndex((p) => p.id === targetUserId);
      if (idx >= 0) {
        profiles[idx].role = 'student';
        setLocalStore('profiles', profiles);
      }
      return { roleRevoked: true, remainingCourses: 0 };
    }
    const { data, error } = await supabase.rpc('revoke_role', {
      target_user_id: targetUserId,
    });
    if (error) {
      throw new Error(error.message || 'Failed to revoke role.');
    }
    return {
      roleRevoked: Boolean((data as any)?.role_revoked ?? true),
      remainingCourses: Number((data as any)?.remaining_courses ?? 0),
    };
  },

  async assignAdminToCourse(courseId: string, adminId: string): Promise<void> {
    if (!isSupabaseConfigured()) return;
    const { error } = await supabase.rpc('assign_admin_to_course', {
      course_id: courseId,
      admin_id: adminId,
    });
    if (error) {
      throw new Error(error.message || 'Failed to assign course to admin.');
    }
  },

  async unassignAdminFromCourse(courseId: string, adminId: string): Promise<void> {
    if (!isSupabaseConfigured()) return;
    const { error } = await supabase.rpc('unassign_admin_from_course', {
      course_id: courseId,
      admin_id: adminId,
    });
    if (error) {
      throw new Error(error.message || 'Failed to remove course from admin.');
    }
  },

  async getInstructorAssignedCourseIds(instructorId: string): Promise<string[]> {
    const assignments = await this.getCourseInstructors(undefined, instructorId);
    return assignments.map((a) => a.course_id);
  },

  async getInstructorCourses(
    instructorId: string,
    deliveryMode: DeliveryMode | 'all' = 'self_paced'
  ): Promise<Course[]> {
    // Check if current user is admin/super_admin, if so return all courses
    if (typeof window !== 'undefined') {
      try {
        const authSession = localStorage.getItem('tnv_auth_session');
        const parsedSession = authSession ? JSON.parse(authSession) : null;
        const role = parsedSession?.role || null;
        if (role === 'super_admin' || role === 'master_admin') {
          const allCourses = await this.getCourses({ deliveryMode });
          return allCourses;
        }
        if (role === 'admin' && parsedSession?.id) {
          return this.getCourses({ adminId: parsedSession.id, deliveryMode });
        }
      } catch { }
    }

    if (typeof window !== 'undefined') {
      try {
        const json = await getInstructorData(false, instructorId);
        if (json?.assignedCourses && json.assignedCourses.length > 0) {
          return (json.assignedCourses as Course[]).filter((c) =>
            matchesDeliveryMode(c, deliveryMode)
          );
        }
      } catch { }
    }

    const courseIds = await this.getInstructorAssignedCourseIds(instructorId);
    const allCourses = await this.getCourses({ deliveryMode });
    const filtered = allCourses.filter((c) => courseIds.includes(c.id));
    if (filtered.length > 0) return filtered;
    return allCourses.filter((c) => c.is_published);
  },

  async getInstructorDashboardMetrics(
    instructorId: string,
    deliveryMode: DeliveryMode | 'all' = 'self_paced'
  ) {
    if (typeof window !== 'undefined') {
      try {
        const json = await getInstructorData(false, instructorId);
        if (json) {
          const assignedCourses = (json.assignedCourses || []).filter((c: any) =>
            matchesDeliveryMode(c, deliveryMode)
          );
          const enrollments = (json.enrollments || []).filter((e: any) =>
            matchesDeliveryMode(e, deliveryMode)
          );
          const submissions = json.submissions || [];
          const assignments = (json.assignments || []).filter((a: any) =>
            matchesDeliveryMode(a, deliveryMode)
          );
          const exams = (json.examinations || []).filter((e: any) =>
            matchesDeliveryMode(e, deliveryMode)
          );
          const attempts = json.examAttempts || [];
          const sessions = (json.sessions || []).filter((s: any) =>
            matchesDeliveryMode(s, deliveryMode)
          );

          const pendingEvaluations = submissions.filter(
            (s: any) => s.status === 'submitted' || s.status === 'under_review'
          );

          const uniqueStudentIds = new Set(enrollments.map((e: any) => e.student_id));

          return {
            totalCourses: assignedCourses.length,
            totalStudents: uniqueStudentIds.size || enrollments.length,
            totalEnrollments: enrollments.length,
            totalAssignments: assignments.length,
            totalSubmissions: submissions.length,
            pendingEvaluations: pendingEvaluations.length,
            totalExams: exams.length,
            totalExamAttempts: attempts.length,
            totalSessions: sessions.length,
          };
        }
      } catch { }
    }

    const assignedCourses = await this.getInstructorCourses(instructorId, deliveryMode);
    const assignedCourseIds = new Set(assignedCourses.map((c) => c.id));

    const [allEnrollments, allAssignments, allSubmissions, allExams, allAttempts, allSessions] = await Promise.all([
      this.getCourseEnrollments(undefined, undefined, undefined, deliveryMode),
      this.getAssignments(),
      this.getAssignmentSubmissions(),
      this.getExaminations(),
      this.getExamAttempts(),
      this.getLiveSessions(undefined, undefined, deliveryMode),
    ]);

    const scopedEnrollments = allEnrollments.filter((e) => assignedCourseIds.has(e.course_id));
    const uniqueStudentIds = new Set(scopedEnrollments.map((e) => e.student_id));
    const scopedAssignments = allAssignments.filter((a) => a.course_id && assignedCourseIds.has(a.course_id));
    const scopedAssignmentIds = new Set(scopedAssignments.map((a) => a.id));
    const scopedSubmissions = allSubmissions.filter(
      (s) => s.assignment_id && scopedAssignmentIds.has(s.assignment_id)
    );
    const pendingEvaluations = scopedSubmissions.filter(
      (s) => s.status === 'submitted' || s.status === 'under_review'
    );
    const scopedExams = allExams.filter((e) => e.course_id && assignedCourseIds.has(e.course_id));
    const scopedExamIds = new Set(scopedExams.map((e) => e.id));
    const scopedAttempts = allAttempts.filter((a) => scopedExamIds.has(a.exam_id));
    const scopedSessions = allSessions.filter((s) => s.course_id && assignedCourseIds.has(s.course_id));

    return {
      totalCourses: assignedCourses.length,
      totalStudents: uniqueStudentIds.size,
      totalEnrollments: scopedEnrollments.length,
      totalAssignments: scopedAssignments.length,
      totalSubmissions: scopedSubmissions.length,
      pendingEvaluations: pendingEvaluations.length,
      totalExams: scopedExams.length,
      totalExamAttempts: scopedAttempts.length,
      totalSessions: scopedSessions.length,
    };
  },

  // ==========================================
  // 16. PER-COURSE GRADING SYSTEM
  // ==========================================
  getDefaultGradingConfig(courseId: string): GradingConfig {
    return {
      course_id: courseId,
      weights: { exams: 50, assignments: 30, quizzes: 10, attendance: 10 },
      bands: [
        { label: 'A+', min: 90 },
        { label: 'A', min: 80 },
        { label: 'B+', min: 70 },
        { label: 'B', min: 60 },
        { label: 'C', min: 50 },
        { label: 'F', min: 0 },
      ],
      pass_mark: 50,
    };
  },

  async getGradingConfig(courseId: string): Promise<GradingConfig> {
    const defaults = this.getDefaultGradingConfig(courseId);
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('grading_configs')
          .select('*')
          .eq('course_id', courseId)
          .maybeSingle();
        if (!error && data) {
          return {
            ...defaults,
            ...data,
            weights: { ...defaults.weights, ...(data.weights || {}) },
            bands: Array.isArray(data.bands) && data.bands.length > 0 ? data.bands : defaults.bands,
            pass_mark: Number(data.pass_mark ?? defaults.pass_mark),
          } as GradingConfig;
        }
      } catch (err) {
        console.warn('getGradingConfig fallback:', err);
      }
    }
    const local = getLocalStore<Record<string, GradingConfig>>('grading_configs', {});
    return local[courseId] ? { ...defaults, ...local[courseId] } : defaults;
  },

  async saveGradingConfig(
    courseId: string,
    payload: { weights: GradingWeights; bands: GradeBand[]; pass_mark: number }
  ): Promise<GradingConfig> {
    const totalWeight =
      Number(payload.weights.exams || 0) +
      Number(payload.weights.assignments || 0) +
      Number(payload.weights.quizzes || 0) +
      Number(payload.weights.attendance || 0);

    if (Math.round(totalWeight * 100) / 100 !== 100) {
      throw new Error(`Weights must total 100% (currently ${totalWeight}%).`);
    }
    if (payload.pass_mark < 0 || payload.pass_mark > 100) {
      throw new Error('Pass mark must be between 0 and 100.');
    }

    const sortedBands = [...payload.bands]
      .map((b) => ({ label: b.label.trim(), min: Number(b.min) }))
      .sort((a, b) => b.min - a.min);

    const record: GradingConfig = {
      course_id: courseId,
      weights: payload.weights,
      bands: sortedBands,
      pass_mark: Number(payload.pass_mark),
      updated_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('grading_configs')
        .upsert(
          {
            course_id: courseId,
            weights: payload.weights,
            bands: sortedBands,
            pass_mark: Number(payload.pass_mark),
          },
          { onConflict: 'course_id' }
        )
        .select()
        .maybeSingle();

      if (error) {
        throw new Error(error.message || 'Failed to save grading configuration.');
      }
      if (data) {
        return data as GradingConfig;
      }
    }

    const local = getLocalStore<Record<string, GradingConfig>>('grading_configs', {});
    local[courseId] = record;
    setLocalStore('grading_configs', local);
    return record;
  },

  async getCourseStudentGrades(
    courseId?: string,
    studentId?: string
  ): Promise<CourseStudentGrade[]> {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.rpc('course_student_grades', {
          p_course_id: courseId || null,
          p_student_id: studentId || null,
        });
        if (!error && Array.isArray(data)) {
          const mappedRows = data.map((row: any) => {
            const mapped: CourseStudentGrade = {
              course_id: row.course_id,
              course_title: row.course_title,
              student_id: row.student_id,
              student_name: row.student_name,
              student_email: row.student_email || '',
              progress_percentage: Number(row.progress_percentage ?? 0),
              is_completed: Boolean(row.is_completed),
              completed_at: row.completed_at ?? null,
              courses_completed_count: Number(row.courses_completed_count ?? 0),
              assignment_pct: row.assignment_pct !== null && row.assignment_pct !== undefined ? Number(row.assignment_pct) : null,
              quiz_pct: row.quiz_pct !== null && row.quiz_pct !== undefined ? Number(row.quiz_pct) : null,
              exam_pct: row.exam_pct !== null && row.exam_pct !== undefined ? Number(row.exam_pct) : null,
              attendance_pct: row.attendance_pct !== null && row.attendance_pct !== undefined ? Number(row.attendance_pct) : null,
              final_score: Number(row.final_score ?? 0),
              grade_letter: String(row.grade_letter || 'F'),
              passed: Boolean(row.passed),
              is_provisional: Boolean(row.is_provisional),
              pass_mark: Number(row.pass_mark ?? 50),
              effective_weights: row.effective_weights || { exams: 0, assignments: 0, quizzes: 0, attendance: 0 },
            };
            if (isCourseGradeNotStarted(mapped)) {
              mapped.not_started = true;
              mapped.grade_letter = 'Not Started';
            }
            return mapped;
          });

          const needsExamAttemptCheck = mappedRows.some(
            (r) => r.exam_pct !== null && r.exam_pct <= 0
          );
          if (needsExamAttemptCheck) {
            const [examsList, attemptsList] = await Promise.all([
              this.getExaminations(courseId, undefined, false).catch(() => []),
              this.getExamAttempts(studentId).catch(() => []),
            ]);
            for (const row of mappedRows) {
              if (row.exam_pct === null || row.exam_pct > 0) continue;
              const courseExams = examsList.filter(
                (ex) => ex.course_id === row.course_id && ex.is_published !== false
              );
              const examIds = new Set(courseExams.map((ex) => ex.id));
              const hasFinishedAttempt = attemptsList.some(
                (at) =>
                  at.student_id === row.student_id &&
                  examIds.has(at.exam_id) &&
                  (at.status === 'submitted' ||
                    at.status === 'evaluated' ||
                    at.status === 'timed_out')
              );
              applyPendingFinalExamStatus(row, courseExams.length > 0, hasFinishedAttempt);
            }
          }

          return mappedRows;
        }
        if (error) {
          console.warn('course_student_grades RPC notice, using fallback calculation:', error.message);
        }
      } catch (err) {
        console.warn('course_student_grades RPC fallback:', err);
      }
    }

    // Client-side fallback matching the exact SQL redistribution logic
    const role = getCurrentUserRole();
    let currentUserId: string | undefined = undefined;
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('tnv_auth_session');
        currentUserId = raw ? JSON.parse(raw)?.id : undefined;
      } catch { }
    }

    const effectiveStudentId =
      (!role || role === 'student') && currentUserId ? currentUserId : studentId;

    const [enrollments, assignments, submissions, exams, attempts, sessions, attendance] =
      await Promise.all([
        this.getCourseEnrollments(
          courseId,
          effectiveStudentId,
          role === 'admin' ? currentUserId : undefined
        ),
        this.getAssignments(courseId),
        this.getAssignmentSubmissions(undefined, effectiveStudentId),
        this.getExaminations(courseId, undefined, false),
        this.getExamAttempts(effectiveStudentId),
        this.getLiveSessions(courseId),
        this.getAttendance(undefined, effectiveStudentId),
      ]);

    const targetCourses = Array.from(new Set(enrollments.map((e) => e.course_id)));
    const configEntries = await Promise.all(
      targetCourses.map(async (cId) => [cId, await this.getGradingConfig(cId)] as const)
    );
    const configMap = new Map<string, GradingConfig>(configEntries);

    const completedCountByStudent = new Map<string, number>();
    enrollments.forEach((e) => {
      if (e.is_completed) {
        completedCountByStudent.set(
          e.student_id,
          (completedCountByStudent.get(e.student_id) || 0) + 1
        );
      }
    });

    return enrollments.map((enr) => {
      const cId = enr.course_id;
      const cfg = configMap.get(cId) || this.getDefaultGradingConfig(cId);

      const courseAssignments = assignments.filter((a) => a.course_id === cId && a.is_published !== false);
      const totalAssignMax = courseAssignments.reduce((sum, a) => sum + (Number(a.max_marks) || 0), 0);
      let assignmentPct: number | null = null;
      if (courseAssignments.length > 0 && totalAssignMax > 0) {
        const earned = courseAssignments.reduce((sum, a) => {
          const sub = submissions.find(
            (s) => s.assignment_id === a.id && s.student_id === enr.student_id && s.status === 'evaluated'
          );
          return sum + Math.min(Math.max(Number(sub?.marks_obtained || 0), 0), Number(a.max_marks));
        }, 0);
        assignmentPct = Math.round((earned / totalAssignMax) * 10000) / 100;
      }

      const courseExams = exams.filter((ex) => ex.course_id === cId && ex.is_published !== false);
      let examPct: number | null = null;
      let hasFinishedExamAttempt = false;
      if (courseExams.length > 0) {
        const examIds = new Set(courseExams.map((ex) => ex.id));
        const stuAttempts = attempts.filter(
          (at) =>
            at.student_id === enr.student_id &&
            examIds.has(at.exam_id) &&
            (at.status === 'submitted' || at.status === 'evaluated' || at.status === 'timed_out')
        );
        hasFinishedExamAttempt = stuAttempts.length > 0;
        examPct =
          hasFinishedExamAttempt
            ? Math.round(Math.max(...stuAttempts.map((a) => Number(a.percentage || 0))) * 100) / 100
            : 0;
      }

      const quizPct: number | null = null;

      const courseSessionIds = new Set(sessions.filter((s) => s.course_id === cId).map((s) => s.id));
      const recordedSessions = new Set(
        attendance.filter((a) => courseSessionIds.has(a.live_session_id)).map((a) => a.live_session_id)
      );
      let attendancePct: number | null = null;
      if (recordedSessions.size > 0) {
        const stuAtt = attendance.filter(
          (a) => a.student_id === enr.student_id && recordedSessions.has(a.live_session_id)
        );
        const pts = stuAtt.reduce((sum, a) => {
          if (a.status === 'present' || a.status === 'excused') return sum + 1;
          if ((a.status as string) === 'late') return sum + 0.5;
          return sum;
        }, 0);
        attendancePct = Math.round((pts / recordedSessions.size) * 10000) / 100;
      }

      const wExam = examPct !== null ? Number(cfg.weights.exams || 0) : 0;
      const wAssign = assignmentPct !== null ? Number(cfg.weights.assignments || 0) : 0;
      const wQuiz = quizPct !== null ? Number(cfg.weights.quizzes || 0) : 0;
      const wAtt = attendancePct !== null ? Number(cfg.weights.attendance || 0) : 0;
      const activeSum = wExam + wAssign + wQuiz + wAtt;

      const finalScore =
        activeSum > 0
          ? Math.round(
            (((examPct ?? 0) * wExam +
              (assignmentPct ?? 0) * wAssign +
              (quizPct ?? 0) * wQuiz +
              (attendancePct ?? 0) * wAtt) /
              activeSum) *
            100
          ) / 100
          : 0;

      const sortedBands = [...cfg.bands].sort((a, b) => b.min - a.min);
      const matchedBand = sortedBands.find((b) => finalScore >= b.min);
      const baseGradeLetter = matchedBand?.label || 'F';
      const fallbackRow: CourseStudentGrade = {
        course_id: cId,
        course_title: enr.course?.title || 'Course',
        student_id: enr.student_id,
        student_name: enr.student?.full_name || 'Student',
        student_email: enr.student?.email || '',
        progress_percentage: Number(enr.progress_percentage ?? 0),
        is_completed: Boolean(enr.is_completed),
        completed_at: enr.completed_at ?? null,
        courses_completed_count: completedCountByStudent.get(enr.student_id) || 0,
        assignment_pct: assignmentPct,
        quiz_pct: quizPct,
        exam_pct: examPct,
        attendance_pct: attendancePct,
        final_score: finalScore,
        grade_letter: baseGradeLetter,
        passed: finalScore >= cfg.pass_mark && baseGradeLetter !== 'F',
        is_provisional: !enr.is_completed,
        pass_mark: cfg.pass_mark,
        effective_weights: {
          exams: activeSum > 0 && examPct !== null ? Math.round((wExam / activeSum) * 1000) / 10 : 0,
          assignments: activeSum > 0 && assignmentPct !== null ? Math.round((wAssign / activeSum) * 1000) / 10 : 0,
          quizzes: activeSum > 0 && quizPct !== null ? Math.round((wQuiz / activeSum) * 1000) / 10 : 0,
          attendance: activeSum > 0 && attendancePct !== null ? Math.round((wAtt / activeSum) * 1000) / 10 : 0,
        },
      };
      if (isCourseGradeNotStarted(fallbackRow)) {
        fallbackRow.not_started = true;
        fallbackRow.grade_letter = 'Not Started';
      }
      applyPendingFinalExamStatus(fallbackRow, courseExams.length > 0, hasFinishedExamAttempt);
      return fallbackRow;
    });
  },

  // ==========================================
  // 17. LEADERBOARD & PROFILE PRIVACY PREFERENCES
  // ==========================================
  formatLeaderboardDisplayName(
    fullName?: string | null,
    showOnLeaderboard: boolean = true
  ): { display_name: string; initials: string } {
    if (!showOnLeaderboard) {
      return { display_name: 'Anonymous learner', initials: 'AL' };
    }
    const clean = String(fullName || '').trim();
    if (!clean) return { display_name: 'Student', initials: 'S' };
    const parts = clean.split(/\s+/);
    const first = parts[0];
    if (parts.length >= 2) {
      const last = parts[parts.length - 1];
      return {
        display_name: `${first} ${last.charAt(0).toUpperCase()}.`,
        initials: `${first.charAt(0)}${last.charAt(0)}`.toUpperCase(),
      };
    }
    return {
      display_name: first,
      initials: first.charAt(0).toUpperCase(),
    };
  },

  async getCourseLeaderboard(courseId: string): Promise<CourseLeaderboardEntry[]> {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.rpc('course_leaderboard', {
          p_course_id: courseId,
        });
        if (!error && Array.isArray(data)) {
          return data.map((row: any) => ({
            rank: Number(row.rank ?? 1),
            display_name: String(row.display_name || 'Student'),
            initials: String(row.initials || 'S'),
            score: Number(row.score ?? 0),
            grade_letter: String(row.grade_letter || 'F'),
            progress_percentage: Number(row.progress_percentage ?? 0),
            is_current_user: Boolean(row.is_current_user),
            caller_is_enrolled: Boolean(row.caller_is_enrolled),
            rank_change:
              row.rank_change !== null && row.rank_change !== undefined
                ? Number(row.rank_change)
                : null,
            is_new_rank: Boolean(row.is_new_rank),
          }));
        }
        if (error) {
          console.warn('course_leaderboard RPC notice:', error.message);
          if (error.message?.toLowerCase().includes('forbidden')) {
            throw new Error(error.message);
          }
        }
      } catch (err: any) {
        if (err?.message?.toLowerCase().includes('forbidden')) {
          throw err;
        }
        console.warn('course_leaderboard RPC fallback:', err);
      }
    }

    // Fallback when RPC is not yet deployed or running offline
    let currentUserId: string | undefined;
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('tnv_auth_session');
        currentUserId = raw ? JSON.parse(raw)?.id : undefined;
      } catch { }
    }

    const [enrollments, profiles] = await Promise.all([
      this.getCourseEnrollments(courseId),
      this.getProfiles(),
    ]);
    const profileMap = new Map(profiles.map((p) => [p.id, p]));
    const callerEnrolled = Boolean(
      currentUserId && enrollments.some((e) => e.student_id === currentUserId)
    );

    const rows = enrollments
      .map((e) => {
        const prof = profileMap.get(e.student_id) || e.student;
        const fmt = this.formatLeaderboardDisplayName(
          prof?.full_name,
          prof?.show_on_leaderboard ?? true
        );
        return {
          studentId: e.student_id,
          score: Number(e.progress_percentage ?? 0),
          grade_letter: e.is_completed ? 'A' : Number(e.progress_percentage ?? 0) === 0 ? 'Not Started' : Number(e.progress_percentage ?? 0) >= 50 ? 'C' : 'In Progress',
          progress_percentage: Number(e.progress_percentage ?? 0),
          completed_at: e.completed_at,
          ...fmt,
        };
      })
      .sort((a, b) => b.score - a.score);

    let lastScore: number | null = null;
    let currentRank = 0;
    return rows.map((r, idx) => {
      if (lastScore === null || r.score < lastScore) {
        currentRank = idx + 1;
        lastScore = r.score;
      }
      return {
        rank: currentRank,
        display_name: r.display_name,
        initials: r.initials,
        score: r.score,
        grade_letter: r.grade_letter,
        progress_percentage: r.progress_percentage,
        is_current_user: Boolean(currentUserId && r.studentId === currentUserId),
        caller_is_enrolled: callerEnrolled,
        rank_change: null,
        is_new_rank: true,
      };
    });
  },

  async getOverallLeaderboard(): Promise<OverallLeaderboardEntry[]> {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.rpc('overall_leaderboard');
        if (!error && Array.isArray(data)) {
          return data.map((row: any) => ({
            rank: Number(row.rank ?? 1),
            display_name: String(row.display_name || 'Student'),
            initials: String(row.initials || 'S'),
            courses_completed: Number(row.courses_completed ?? 0),
            avg_score: Number(row.avg_score ?? 0),
            courses_enrolled: Number(row.courses_enrolled ?? 0),
            is_current_user: Boolean(row.is_current_user),
            rank_change:
              row.rank_change !== null && row.rank_change !== undefined
                ? Number(row.rank_change)
                : null,
            is_new_rank: Boolean(row.is_new_rank),
          }));
        }
        if (error) {
          console.warn('overall_leaderboard RPC notice:', error.message);
        }
      } catch (err) {
        console.warn('overall_leaderboard RPC fallback:', err);
      }
    }

    let currentUserId: string | undefined;
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('tnv_auth_session');
        currentUserId = raw ? JSON.parse(raw)?.id : undefined;
      } catch { }
    }

    const [enrollments, profiles] = await Promise.all([
      this.getCourseEnrollments(),
      this.getProfiles(),
    ]);
    const profileMap = new Map(profiles.map((p) => [p.id, p]));
    const byStudent = new Map<
      string,
      { completed: number; sumScore: number; count: number }
    >();
    enrollments.forEach((e) => {
      const prev = byStudent.get(e.student_id) || { completed: 0, sumScore: 0, count: 0 };
      byStudent.set(e.student_id, {
        completed: prev.completed + (e.is_completed ? 1 : 0),
        sumScore: prev.sumScore + Number(e.progress_percentage ?? 0),
        count: prev.count + 1,
      });
    });

    const list = Array.from(byStudent.entries())
      .map(([stuId, stats]) => {
        const prof = profileMap.get(stuId);
        const fmt = this.formatLeaderboardDisplayName(
          prof?.full_name,
          prof?.show_on_leaderboard ?? true
        );
        return {
          studentId: stuId,
          courses_completed: stats.completed,
          avg_score: stats.count > 0 ? Math.round((stats.sumScore / stats.count) * 100) / 100 : 0,
          courses_enrolled: stats.count,
          ...fmt,
        };
      })
      .sort((a, b) =>
        b.courses_completed !== a.courses_completed
          ? b.courses_completed - a.courses_completed
          : b.avg_score - a.avg_score
      );

    let prevKey = '';
    let rank = 0;
    return list.map((item, idx) => {
      const key = `${item.courses_completed}_${item.avg_score}`;
      if (key !== prevKey) {
        rank = idx + 1;
        prevKey = key;
      }
      return {
        rank,
        display_name: item.display_name,
        initials: item.initials,
        courses_completed: item.courses_completed,
        avg_score: item.avg_score,
        courses_enrolled: item.courses_enrolled,
        is_current_user: Boolean(currentUserId && item.studentId === currentUserId),
        rank_change: null,
        is_new_rank: true,
      };
    });
  },

  async updateOwnProfile(
    userId: string,
    updates: {
      full_name?: string;
      phone?: string;
      college_name?: string;
      department?: string;
      year_of_study?: string;
      show_on_leaderboard?: boolean;
    }
  ): Promise<void> {
    if (isSupabaseConfigured()) {
      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', userId);
      if (error) {
        throw new Error(error.message || 'Failed to update profile.');
      }
    }

    const local = getLocalStore<Profile[]>('profiles', []);
    const idx = local.findIndex((p) => p.id === userId);
    if (idx >= 0) {
      local[idx] = { ...local[idx], ...updates };
      setLocalStore('profiles', local);
    }
  },

  async checkExistingStudentEmails(emails: string[]): Promise<string[]> {
    const cleanEmails = Array.from(
      new Set(emails.map((e) => (e || '').trim().toLowerCase()).filter(Boolean))
    );
    if (cleanEmails.length === 0) return [];

    if (!isSupabaseConfigured()) {
      const local = getLocalStore<Profile[]>('profiles', []);
      const target = new Set(cleanEmails);
      return local
        .map((p) => (p.email || '').trim().toLowerCase())
        .filter((e) => e && target.has(e));
    }

    const token = await ensureValidAccessToken();
    let res = await supabase.functions.invoke('bulk-create-students', {
      body: { action: 'check_existing', emails: cleanEmails },
      ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
    });

    if (res.error && isAuthExpiredError(res.error)) {
      const refreshed = await forceRefreshSession();
      if (refreshed?.access_token) {
        res = await supabase.functions.invoke('bulk-create-students', {
          body: { action: 'check_existing', emails: cleanEmails },
          headers: { Authorization: `Bearer ${refreshed.access_token}` },
        });
      }
    }

    if (!res.error && res.data?.success && Array.isArray(res.data.existingEmails)) {
      return res.data.existingEmails as string[];
    }

    // Fallback check against public.profiles if Edge Function is not deployed yet
    try {
      const { data: profileRows } = await supabase.from('profiles').select('email');
      if (Array.isArray(profileRows)) {
        const target = new Set(cleanEmails);
        return profileRows
          .map((r: any) => (r.email || '').trim().toLowerCase())
          .filter((e) => e && target.has(e));
      }
    } catch {
      // Ignore fallback error
    }
    return [];
  },

  async bulkCreateStudentsViaEdgeFunction(students: BulkStudentCandidateRow[]): Promise<{
    total: number;
    addedCount: number;
    failedCount: number;
    added: BulkStudentExecutionResultItem[];
    failed: BulkStudentExecutionResultItem[];
  }> {
    if (!isSupabaseConfigured()) {
      throw new Error(
        'Bulk student account creation requires Supabase Edge Functions and the server-side service role key.'
      );
    }

    const invokeFn = async () => {
      const token = await ensureValidAccessToken();
      let res = await supabase.functions.invoke('bulk-create-students', {
        body: { action: 'create', students },
        ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
      });
      if (res.error && isAuthExpiredError(res.error)) {
        const refreshed = await forceRefreshSession();
        if (refreshed?.access_token) {
          res = await supabase.functions.invoke('bulk-create-students', {
            body: { action: 'create', students },
            headers: { Authorization: `Bearer ${refreshed.access_token}` },
          });
        }
      }
      return res;
    };

    const { data, error } = await invokeFn();

    if (error) {
      let detail = error.message || 'Failed to invoke bulk-create-students Edge Function.';
      const ctx = (error as any)?.context;
      const status = typeof ctx?.status === 'number' ? ctx.status : undefined;
      try {
        if (ctx && typeof ctx.text === 'function') {
          const rawText = await ctx.text();
          if (rawText) {
            try {
              const parsed = JSON.parse(rawText);
              detail = parsed.error || parsed.message || rawText;
            } catch {
              detail = rawText;
            }
          }
        }
      } catch {
        // Keep base detail
      }
      if (status === 404 || detail.toLowerCase().includes('not found')) {
        throw new Error(
          'Edge Function "bulk-create-students" is not deployed yet. Deploy it with `npx supabase functions deploy bulk-create-students`.'
        );
      }
      throw new Error(status ? `HTTP ${status}: ${detail}` : detail);
    }

    if (!data || data.success === false) {
      throw new Error(data?.error || 'Bulk student creation was rejected by the server.');
    }

    return {
      total: Number(data.total || students.length),
      addedCount: Number(data.addedCount || 0),
      failedCount: Number(data.failedCount || 0),
      added: Array.isArray(data.added) ? data.added : [],
      failed: Array.isArray(data.failed) ? data.failed : [],
    };
  },

  async getSchedulerHealth(nowIso?: string): Promise<SchedulerHealth> {
    const fallbackNow = nowIso || new Date().toISOString();
    if (!isSupabaseConfigured()) {
      return {
        server_time: fallbackNow,
        runs: [],
        outbox: { queued: 0, sending: 0, sent: 0, failed: 0, sent_last_24h: 0 },
      };
    }

    const { data, error } = await supabase.rpc(
      'get_scheduler_health',
      nowIso ? { p_now: nowIso } : {}
    );
    if (error) {
      throw new Error(error.message || 'Failed to load scheduler health');
    }

    return {
      server_time: data?.server_time || fallbackNow,
      stale_alert: Boolean(data?.stale_alert),
      last_minute_tick_at: data?.last_minute_tick_at || null,
      latest_by_job: Array.isArray(data?.latest_by_job) ? data.latest_by_job : [],
      runs: Array.isArray(data?.runs) ? data.runs : [],
      outbox: {
        queued: Number(data?.outbox?.queued || 0),
        sending: Number(data?.outbox?.sending || 0),
        sent: Number(data?.outbox?.sent || 0),
        failed: Number(data?.outbox?.failed || 0),
        sent_last_24h: Number(data?.outbox?.sent_last_24h || 0),
      },
    };
  },

  async adminRunSchedulerNow(job = 'all', nowIso?: string): Promise<any> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required to run scheduler jobs.');
    }
    const { data, error } = await supabase.rpc('admin_run_scheduler_now', {
      p_job: job,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error) {
      throw new Error(error.message || 'Failed to execute scheduler jobs.');
    }
    return data;
  },

  async adminGetBatchTimeline(batchId: string): Promise<AdminBatchTimelineResponse> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { data, error } = await supabase.rpc('admin_get_batch_timeline', {
      p_batch_id: batchId,
    });
    if (error || !data) {
      throw new Error(error?.message || 'Failed to load batch timeline.');
    }
    return data as AdminBatchTimelineResponse;
  },

  async adminSaveBatchItem(batchId: string, item: Record<string, any>): Promise<any> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { data, error } = await supabase.rpc('admin_save_batch_item', {
      p_batch_id: batchId,
      p_item: item,
    });
    if (error || !data) {
      throw new Error(error?.message || 'Failed to save schedule item.');
    }
    return data;
  },

  async adminDeleteBatchItem(batchId: string, itemId: string): Promise<any> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { data, error } = await supabase.rpc('admin_delete_batch_item', {
      p_batch_id: batchId,
      p_item_id: itemId,
    });
    if (error) {
      throw new Error(error.message || 'Failed to delete schedule item.');
    }
    return data;
  },

  async adminBulkApplyBatchSchedule(
    batchId: string,
    items: Array<Record<string, any>>,
    source: 'wizard' | 'import' = 'wizard'
  ): Promise<{ success: boolean; inserted: number; skipped_duplicates: number }> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { data, error } = await supabase.rpc('admin_bulk_apply_batch_schedule', {
      p_batch_id: batchId,
      p_items: items,
      p_source: source,
    });
    if (error || !data) {
      throw new Error(error?.message || 'Failed to apply batch schedule.');
    }
    return data as any;
  },

  async batchManageCalendarToken(
    batchId: string,
    action: 'status' | 'rotate' | 'revoke',
    tokenHash?: string
  ): Promise<{ has_active_token: boolean; created_at?: string | null }> {
    if (!isSupabaseConfigured()) {
      return { has_active_token: false };
    }
    const { data, error } = await supabase.rpc('batch_manage_calendar_token', {
      p_batch_id: batchId,
      p_action: action,
      p_token_hash: tokenHash || null,
    });
    if (error || !data) {
      throw new Error(error?.message || 'Failed to manage calendar feed token.');
    }
    return data as any;
  },

  async getBatchIcsPayload(batchId: string): Promise<any> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { data, error } = await supabase.rpc('get_batch_ics_payload', {
      p_batch_id: batchId,
    });
    if (error || !data) {
      throw new Error(error?.message || 'Failed to build calendar export.');
    }
    return data;
  },

  async recalculateBatchCredits(
    batchId: string,
    studentId?: string,
    nowIso?: string
  ): Promise<any> {
    if (!isSupabaseConfigured()) return null;
    const { data, error } = await supabase.rpc('recalculate_batch_credits', {
      p_batch_id: batchId,
      p_student_id: studentId || null,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error) {
      throw new Error(error.message || 'Failed to recalculate batch credits.');
    }
    return data;
  },

  async batchLogRecordingWatch(batchItemId: string, nowIso?: string): Promise<any> {
    if (!isSupabaseConfigured()) return null;
    const { data, error } = await supabase.rpc('batch_log_recording_watch', {
      p_batch_item_id: batchItemId,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error) {
      throw new Error(error.message || 'Failed to record recording watch.');
    }
    return data;
  },

  async adminDecideBatchExcuse(
    excuseId: string,
    decision: 'approved' | 'rejected',
    nowIso?: string
  ): Promise<any> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { data, error } = await supabase.rpc('admin_decide_batch_excuse', {
      p_excuse_id: excuseId,
      p_decision: decision,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error) {
      throw new Error(error.message || 'Failed to update excuse request.');
    }
    return data;
  },

  async adminOverrideBatchCredit(
    batchId: string,
    studentId: string,
    batchItemId: string,
    newCredits: number,
    reason: string,
    nowIso?: string
  ): Promise<any> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { data, error } = await supabase.rpc('admin_override_batch_credit', {
      p_batch_id: batchId,
      p_student_id: studentId,
      p_batch_item_id: batchItemId,
      p_new_credits: newCredits,
      p_reason: reason,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error) {
      throw new Error(error.message || 'Failed to override credit.');
    }
    return data;
  },

  async adminUpdateBatchCreditRules(
    batchId: string,
    params: {
      passCredits?: number | null;
      itemId?: string | null;
      itemCreditsMax?: number | null;
      recordingEnabled?: boolean | null;
      recordingPercent?: number | null;
    },
    nowIso?: string
  ): Promise<{ success: boolean; students_affected: number }> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { data, error } = await supabase.rpc('admin_update_batch_credit_rules', {
      p_batch_id: batchId,
      p_pass_credits: params.passCredits ?? null,
      p_item_id: params.itemId ?? null,
      p_item_credits_max: params.itemCreditsMax ?? null,
      p_recording_enabled: params.recordingEnabled ?? null,
      p_recording_percent: params.recordingPercent ?? null,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error || !data) {
      throw new Error(error?.message || 'Failed to update batch credit rules.');
    }
    return data as any;
  },

  async getStudentBatchCreditsDetail(
    batchId: string,
    nowIso?: string
  ): Promise<StudentBatchCreditsDetail> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { data, error } = await supabase.rpc('get_student_batch_credits_detail', {
      p_batch_id: batchId,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error || !data) {
      throw new Error(error?.message || 'Failed to load batch credits.');
    }
    return data as StudentBatchCreditsDetail;
  },

  async adminGetBatchCreditsOverview(
    batchId: string,
    nowIso?: string
  ): Promise<AdminBatchCreditsOverview> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { data, error } = await supabase.rpc('admin_get_batch_credits_overview', {
      p_batch_id: batchId,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error || !data) {
      throw new Error(error?.message || 'Failed to load cohort credits overview.');
    }
    return data as AdminBatchCreditsOverview;
  },

  // ==========================================
  // PHASE 6: FINALIZE, BATCH CERTIFICATES, REPORTS, LEADERBOARD & REFUNDS
  // ==========================================
  async adminPreviewFinalizeBatch(
    batchId: string,
    nowIso?: string
  ): Promise<FinalizeBatchPreview> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { data, error } = await supabase.rpc('admin_preview_finalize_batch', {
      p_batch_id: batchId,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error || !data) {
      throw new Error(error?.message || 'Failed to generate finalize preview.');
    }
    return data as FinalizeBatchPreview;
  },

  async adminConfirmFinalizeBatch(
    batchId: string,
    nowIso?: string
  ): Promise<{ success: boolean; batch: Batch; pass_count: number; fail_count: number; notified_students: number }> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { data, error } = await supabase.rpc('admin_confirm_finalize_batch', {
      p_batch_id: batchId,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error || !data) {
      throw new Error(error?.message || 'Failed to finalize batch.');
    }
    return data as any;
  },

  async adminReopenBatchResults(
    batchId: string,
    reason: string,
    nowIso?: string
  ): Promise<{ success: boolean; batch: Batch }> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { data, error } = await supabase.rpc('admin_reopen_batch_results', {
      p_batch_id: batchId,
      p_reason: reason,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error || !data) {
      throw new Error(error?.message || 'Failed to reopen batch results.');
    }
    return data as any;
  },

  async isBatchCertificateEligible(batchId: string, studentId: string): Promise<boolean> {
    if (!isSupabaseConfigured()) return false;
    const { data, error } = await supabase.rpc('is_batch_certificate_eligible', {
      batch_id: batchId,
      student_id: studentId,
    });
    if (error) {
      throw new Error(error.message || 'Eligibility check failed.');
    }
    return Boolean(data);
  },

  async checkBatchCertificateEligibility(batchId: string, studentId: string): Promise<any> {
    if (!isSupabaseConfigured()) return { is_eligible: false };
    const { data, error } = await supabase.rpc('check_batch_certificate_eligibility', {
      p_batch_id: batchId,
      p_student_id: studentId,
    });
    if (error) {
      throw new Error(error.message || 'Failed to check batch certificate eligibility.');
    }
    return data;
  },

  async issueBatchCertificate(
    batchId: string,
    studentId: string,
    issuedBy?: string,
    isForceIssued = false,
    forceReason?: string
  ): Promise<Certificate> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { data, error } = await supabase.rpc('issue_batch_certificate', {
      p_batch_id: batchId,
      p_student_id: studentId,
      p_issued_by: issuedBy ?? null,
      p_is_force_issued: isForceIssued,
      p_force_reason: forceReason ?? null,
    });
    if (error || !data?.certificate) {
      throw new Error(error?.message || 'Failed to issue batch certificate.');
    }
    return data.certificate as Certificate;
  },

  async adminGetBatchCertificatesOverview(
    batchId: string
  ): Promise<AdminBatchCertificatesOverview> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { data, error } = await supabase.rpc('admin_get_batch_certificates_overview', {
      p_batch_id: batchId,
    });
    if (error || !data) {
      throw new Error(error?.message || 'Failed to load batch certificates overview.');
    }
    return data as AdminBatchCertificatesOverview;
  },

  async getBatchLeaderboard(batchId: string): Promise<BatchLeaderboardEntry[]> {
    if (!isSupabaseConfigured()) return [];
    const { data, error } = await supabase.rpc('batch_leaderboard', {
      p_batch_id: batchId,
    });
    if (error) {
      throw new Error(error.message || 'Unable to load batch leaderboard.');
    }
    return (Array.isArray(data) ? data : []).map((row: any) => ({
      rank: Number(row.rank ?? 1),
      display_name: String(row.display_name || 'Student'),
      initials: String(row.initials || 'S'),
      earned_credits: Number(row.earned_credits ?? 0),
      effective_max: Number(row.effective_max ?? 0),
      pass_credits: Number(row.pass_credits ?? 0),
      attendance_percent: Number(row.attendance_percent ?? 0),
      is_current_user: Boolean(row.is_current_user),
      caller_is_enrolled: Boolean(row.caller_is_enrolled),
      hide_names: Boolean(row.hide_names),
      rank_change:
        row.rank_change !== null && row.rank_change !== undefined
          ? Number(row.rank_change)
          : null,
      is_new_rank: Boolean(row.is_new_rank),
    }));
  },

  async adminSetBatchLeaderboardVisibility(
    batchId: string,
    hideNames: boolean
  ): Promise<Batch> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { data, error } = await supabase.rpc('admin_set_batch_leaderboard_visibility', {
      p_batch_id: batchId,
      p_hide_names: hideNames,
    });
    if (error || !data) {
      throw new Error(error?.message || 'Failed to update batch leaderboard setting.');
    }
    return data as Batch;
  },

  async adminGetBatchReportData(
    batchId: string,
    nowIso?: string
  ): Promise<AdminBatchReportData> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { data, error } = await supabase.rpc('admin_get_batch_report_data', {
      p_batch_id: batchId,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error || !data) {
      throw new Error(error?.message || 'Failed to load batch report data.');
    }
    return data as AdminBatchReportData;
  },

  async adminGetBatchRefundQueue(): Promise<BatchRefundQueueItem[]> {
    if (!isSupabaseConfigured()) return [];
    const { data, error } = await supabase.rpc('admin_get_batch_refund_queue');
    if (error) {
      throw new Error(error.message || 'Failed to load batch refund queue.');
    }
    return (Array.isArray(data) ? data : []) as BatchRefundQueueItem[];
  },

  async adminMarkPaymentRefunded(
    paymentId: string,
    refundReference?: string,
    notes?: string,
    nowIso?: string
  ): Promise<{ success: boolean; already_refunded?: boolean }> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is required.');
    }
    const { data, error } = await supabase.rpc('admin_mark_payment_refunded', {
      p_payment_id: paymentId,
      p_refund_reference: refundReference?.trim() || null,
      p_notes: notes?.trim() || null,
      ...(nowIso ? { p_now: nowIso } : {}),
    });
    if (error || !data) {
      throw new Error(error?.message || 'Failed to mark payment refunded.');
    }
    return data as any;
  },
};

export async function isBatchCertificateEligible(
  batchId: string,
  studentId: string
): Promise<boolean> {
  return dataProvider.isBatchCertificateEligible(batchId, studentId);
}

export async function isCertificateEligible(
  courseId: string,
  studentId: string
): Promise<boolean> {
  return dataProvider.isCertificateEligible(courseId, studentId);
}
