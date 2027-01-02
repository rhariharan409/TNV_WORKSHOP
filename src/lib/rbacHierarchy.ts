import type { UserRole } from '../types/database';

export interface RolePermissionEntry {
  id?: string;
  role: UserRole;
  permission: string;
  description?: string | null;
}

export interface RoleHierarchySpec {
  role: UserRole;
  level: number;
  label: string;
  scopeSummary: string;
  canManageRoles: UserRole[];
  sidebarNote: string;
}

export interface RoleHierarchyPermissionItem {
  permission: string;
  description: string | null;
  inherited: boolean;
  grantedBy: UserRole;
}

export interface RoleHierarchyNode extends RoleHierarchySpec {
  directPermissions: RoleHierarchyPermissionItem[];
  inheritedPermissions: RoleHierarchyPermissionItem[];
  allPermissions: RoleHierarchyPermissionItem[];
  isCurrentUserRole: boolean;
}

/**
 * Canonical role hierarchy ordered from highest privilege (6) to lowest (1),
 * matching PostgreSQL `public.user_role` and `public.role_to_level()`.
 */
export const RBAC_HIERARCHY_LEVELS: readonly RoleHierarchySpec[] = [
  {
    role: 'master_admin',
    level: 6,
    label: 'Master Admin',
    scopeSummary: 'Single platform owner: global platform governance, user & role control, and system settings.',
    canManageRoles: ['super_admin', 'admin', 'admin_assistant', 'instructor', 'student'],
    sidebarNote: 'Full platform control (target RBAC state restricts course, certificate & content authoring per audit).',
  },
  {
    role: 'super_admin',
    level: 5,
    label: 'Super Admin',
    scopeSummary: 'Operations executive: manages sub-admins, course assignments, approvals, and platform-wide courses.',
    canManageRoles: ['admin', 'admin_assistant', 'instructor', 'student'],
    sidebarNote: 'Full access across courses, enrollments, certificates, reports, and admin assignments.',
  },
  {
    role: 'admin',
    level: 4,
    label: 'Admin',
    scopeSummary: 'Course-scoped administrator: full control limited to courses assigned in course_admins.',
    canManageRoles: ['instructor', 'student'],
    sidebarNote: 'Scoped to assigned courses for courses, students, exams, attendance, certificates, and payment approvals.',
  },
  {
    role: 'admin_assistant',
    level: 3,
    label: 'Admin Assistant',
    scopeSummary: 'Course operations support: view courses and assist with course content editing (DB role exists; Admin routes/UI pending).',
    canManageRoles: [],
    sidebarNote: 'Database role_permissions exist; /admin route and Assign tab support currently not wired.',
  },
  {
    role: 'instructor',
    level: 2,
    label: 'Instructor',
    scopeSummary: 'Assigned course instructor: manages modules/videos/questions and views course enrollments (read-only).',
    canManageRoles: [],
    sidebarNote: 'Instructor portal for assigned courses plus read-only Paid Course Enrollments visibility.',
  },
  {
    role: 'student',
    level: 1,
    label: 'Student',
    scopeSummary: 'Learner account: views published/enrolled courses, submits assessments/payments, and downloads earned certificates.',
    canManageRoles: [],
    sidebarNote: 'Student learning portal only.',
  },
] as const;

/**
 * Baseline permission seeds matching Supabase migrations 000013 and 000018.
 * Used as a fallback when offline or before live DB rows load, and merged cleanly when live rows exist.
 */
export const DEFAULT_ROLE_PERMISSIONS: readonly RolePermissionEntry[] = [
  { role: 'student', permission: 'view_available_courses', description: 'Browse and view published courses' },
  { role: 'student', permission: 'edit_own_profile', description: 'Edit own student profile details' },

  { role: 'instructor', permission: 'view_assigned_courses', description: 'View courses assigned to the instructor' },
  { role: 'instructor', permission: 'manage_assigned_modules_videos', description: 'Manage modules and video lectures in assigned courses' },
  { role: 'instructor', permission: 'manage_assigned_questions', description: 'Manage question bank and quizzes in assigned courses' },
  { role: 'instructor', permission: 'enrollments.view', description: 'View paid course enrollments for assigned courses' },
  { role: 'instructor', permission: 'batches.view', description: 'View assigned cohort batches, schedules, and student progress' },
  { role: 'instructor', permission: 'batches.attendance', description: 'Manage live session check-ins and attendance for assigned batches' },
  { role: 'instructor', permission: 'batches.credits', description: 'Review submissions and grade credits for assigned batches' },

  { role: 'admin_assistant', permission: 'view_courses', description: 'View courses for administrative support' },
  { role: 'admin_assistant', permission: 'edit_course_content', description: 'Edit modules, sessions, and learning content' },

  { role: 'admin', permission: 'invite_instructors', description: 'Invite new instructors to the platform' },
  { role: 'admin', permission: 'review_instructor_requests', description: 'Review pending instructor applications' },
  { role: 'admin', permission: 'assign_course_instructors', description: 'Assign instructors to managed courses' },
  { role: 'admin', permission: 'manage_courses', description: 'Create, edit, and publish assigned courses' },
  { role: 'admin', permission: 'manage_students', description: 'Manage student enrollments and progress' },
  { role: 'admin', permission: 'manage_assignments', description: 'Create and grade student assignments' },
  { role: 'admin', permission: 'manage_examinations', description: 'Create and manage course examinations' },
  { role: 'admin', permission: 'manage_live_sessions', description: 'Schedule and manage live sessions and attendance' },
  { role: 'admin', permission: 'manage_certificates', description: 'Issue and manage course certificates and templates' },
  { role: 'admin', permission: 'manage_feedback', description: 'Review student feedback responses' },
  { role: 'admin', permission: 'manage_notifications', description: 'Send and manage course notifications' },
  { role: 'admin', permission: 'view_reports', description: 'View analytics and export CSV/Excel reports' },
  { role: 'admin', permission: 'manage_instructors', description: 'Manage instructors on assigned courses' },
  { role: 'admin', permission: 'enrollments.view', description: 'View paid course enrollments' },
  { role: 'admin', permission: 'enrollments.approve', description: 'Approve or reject paid course enrollments' },
  { role: 'admin', permission: 'batches.view', description: 'View assigned cohort batches, applicants, and schedules' },
  { role: 'admin', permission: 'batches.manage', description: 'Create and edit batches, timelines, and seat capacities' },
  { role: 'admin', permission: 'batches.attendance', description: 'Manage attendance and excuse approvals for assigned batches' },
  { role: 'admin', permission: 'batches.credits', description: 'Adjust batch credits with audit reason and publish cohort results' },
  { role: 'admin', permission: 'batches.certificates', description: 'Issue and manage certificates for completed batches' },
  { role: 'admin', permission: 'batches.scheduler', description: 'View batch scheduler health and outbox status' },

  { role: 'super_admin', permission: 'create_subadmins', description: 'Promote users to Admin role' },
  { role: 'super_admin', permission: 'manage_subadmin_access', description: 'Assign and revoke Admin course access' },

  { role: 'master_admin', permission: 'manage_all_users', description: 'Manage all platform user accounts' },
  { role: 'master_admin', permission: 'manage_all_roles', description: 'Assign or revoke any role including Super Admin' },
  { role: 'master_admin', permission: 'manage_platform_settings', description: 'Edit global platform, UPI, email, and certificate settings' },
] as const;

export function formatPermissionLabel(permission: string): string {
  return permission
    .replace(/\./g, ' ')
    .replace(/_/g, ' ')
    .trim();
}

/**
 * Builds the complete ordered Role Hierarchy tree (Master Admin level 6 -> Student level 1),
 * mirroring PostgreSQL `get_my_permissions()` inheritance where each role inherits permissions
 * from all strictly lower role levels plus its own direct `role_permissions` rows.
 */
export function buildRoleHierarchySummary(
  rows: readonly RolePermissionEntry[],
  currentRole?: UserRole | string | null
): RoleHierarchyNode[] {
  const sourceRows = rows.length > 0 ? rows : DEFAULT_ROLE_PERMISSIONS;

  const directByRole = new Map<UserRole, RolePermissionEntry[]>();
  for (const spec of RBAC_HIERARCHY_LEVELS) {
    directByRole.set(spec.role, []);
  }

  for (const row of sourceRows) {
    const bucket = directByRole.get(row.role);
    if (!bucket) continue;
    if (!bucket.some((existing) => existing.permission === row.permission)) {
      bucket.push(row);
    }
  }

  // Accumulate inherited permissions bottom-up (level 1 -> level 6), matching has_permission()/get_my_permissions().
  const ascendingSpecs = [...RBAC_HIERARCHY_LEVELS].sort((a, b) => a.level - b.level);
  const cumulativeByPermission = new Map<string, RoleHierarchyPermissionItem>();
  const computedByRole = new Map<UserRole, RoleHierarchyNode>();

  for (const spec of ascendingSpecs) {
    const directEntries = directByRole.get(spec.role) || [];
    const inheritedPermissions: RoleHierarchyPermissionItem[] = [];
    const directPermissions: RoleHierarchyPermissionItem[] = [];

    for (const prevItem of cumulativeByPermission.values()) {
      inheritedPermissions.push({
        ...prevItem,
        inherited: true,
      });
    }

    for (const entry of directEntries) {
      const item: RoleHierarchyPermissionItem = {
        permission: entry.permission,
        description: entry.description ?? null,
        inherited: false,
        grantedBy: spec.role,
      };
      directPermissions.push(item);
      if (!cumulativeByPermission.has(entry.permission)) {
        cumulativeByPermission.set(entry.permission, item);
      }
    }

    const allPermissions = [...directPermissions, ...inheritedPermissions];

    computedByRole.set(spec.role, {
      ...spec,
      directPermissions,
      inheritedPermissions,
      allPermissions,
      isCurrentUserRole: currentRole === spec.role,
    });
  }

  return RBAC_HIERARCHY_LEVELS.map((spec) => computedByRole.get(spec.role)!);
}
