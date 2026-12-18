import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ROLE_LEVELS, UserRole } from '../types/database';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from './AuthContext';

export function getRoleDisplayLabel(role?: UserRole | string | null): string {
  switch (role) {
    case 'master_admin':
      return 'Master Admin';
    case 'super_admin':
      return 'Super Admin';
    case 'admin':
      return 'Admin';
    case 'admin_assistant':
      return 'Admin Assistant';
    case 'instructor':
      return 'Instructor';
    case 'student':
    default:
      return 'Student';
  }
}

export interface PermissionsContextType {
  role: UserRole;
  roleLevel: number;
  roleLabel: string;
  permissions: string[];
  assignedCourseIds: string[];
  isLoading: boolean;
  isMasterAdmin: boolean;
  isSuperAdmin: boolean;
  isFullAdmin: boolean;
  isRestrictedAdmin: boolean;
  isAnyAdmin: boolean;
  isInstructor: boolean;
  isStudent: boolean;
  can: (permission: string) => boolean;
  hasMinRole: (minRole: UserRole) => boolean;
  canAccessCourse: (courseId?: string | null) => boolean;
  refreshPermissions: () => Promise<void>;
}

const PermissionsContext = createContext<PermissionsContextType | undefined>(undefined);

export const PermissionsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, role, isAuthenticated, isLoading: authLoading } = useAuth();
  const [permissions, setPermissions] = useState<string[]>([]);
  const [assignedCourseIds, setAssignedCourseIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const isConfigured = isSupabaseConfigured();

  const loadPermissions = useCallback(async () => {
    if (!isAuthenticated || !user?.id) {
      setPermissions([]);
      setAssignedCourseIds([]);
      setIsLoading(false);
      return;
    }

    if (!isConfigured) {
      setPermissions([]);
      setAssignedCourseIds([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      // Load permissions via RPC and assigned courses in parallel based on role
      const permPromise = supabase.rpc('get_my_permissions');

      const coursesPromise =
        role === 'admin'
          ? supabase
              .from('course_admins')
              .select('course_id')
              .eq('admin_id', user.id)
          : role === 'instructor'
          ? supabase
              .from('course_instructors')
              .select('course_id')
              .eq('instructor_id', user.id)
          : Promise.resolve({ data: null, error: null });

      const [permRes, coursesRes] = await Promise.all([permPromise, coursesPromise]);

      if (!permRes.error && Array.isArray(permRes.data)) {
        setPermissions(
          permRes.data
            .map((row: { permission?: string }) => row?.permission)
            .filter((p): p is string => typeof p === 'string')
        );
      } else if (permRes.error) {
        // Keep existing permissions on transient RPC/token errors so active sessions aren't locked out
        console.warn('Transient error loading permissions; preserving cached list:', permRes.error.message);
      }

      if (!coursesRes.error && Array.isArray(coursesRes.data)) {
        const ids = Array.from(
          new Set(
            coursesRes.data
              .map((row: { course_id?: string }) => row?.course_id)
              .filter((id): id is string => typeof id === 'string')
          )
        );
        setAssignedCourseIds(ids);
      } else if (coursesRes.error) {
        console.warn('Transient error loading assigned courses; preserving cached list:', coursesRes.error.message);
      }
    } catch (err) {
      console.warn('Transient exception loading permissions; preserving cached state:', err);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, user?.id, role, isConfigured]);

  useEffect(() => {
    if (!authLoading) {
      loadPermissions();
    }
  }, [authLoading, loadPermissions]);

  const roleLevel = useMemo(() => {
    if (typeof user?.role_level === 'number' && user.role_level > 0) {
      return user.role_level;
    }
    return ROLE_LEVELS[role] ?? ROLE_LEVELS.student;
  }, [user?.role_level, role]);

  const isMasterAdmin = role === 'master_admin';
  const isSuperAdmin = role === 'super_admin' || role === 'master_admin';
  const isFullAdmin = isSuperAdmin;
  const isRestrictedAdmin = role === 'admin';
  const isAnyAdmin = isRestrictedAdmin || isSuperAdmin;
  const isInstructor = role === 'instructor';
  const isStudent = role === 'student';
  const roleLabel = getRoleDisplayLabel(role);

  const permissionSet = useMemo(() => new Set(permissions), [permissions]);
  const assignedCourseSet = useMemo(() => new Set(assignedCourseIds), [assignedCourseIds]);

  const can = useCallback(
    (permission: string) => {
      if (!isAuthenticated) return false;
      if (isMasterAdmin || isSuperAdmin) return true;
      return permissionSet.has(permission);
    },
    [isAuthenticated, isMasterAdmin, isSuperAdmin, permissionSet]
  );

  const hasMinRole = useCallback(
    (minRole: UserRole) => {
      if (!isAuthenticated) return false;
      return roleLevel >= (ROLE_LEVELS[minRole] ?? ROLE_LEVELS.student);
    },
    [isAuthenticated, roleLevel]
  );

  const canAccessCourse = useCallback(
    (courseId?: string | null) => {
      if (!isAuthenticated || !courseId) return false;
      if (isFullAdmin) return true;
      if (isRestrictedAdmin || isInstructor) {
        return assignedCourseSet.has(courseId);
      }
      return true;
    },
    [isAuthenticated, isFullAdmin, isRestrictedAdmin, isInstructor, assignedCourseSet]
  );

  const value = useMemo<PermissionsContextType>(
    () => ({
      role,
      roleLevel,
      roleLabel,
      permissions,
      assignedCourseIds,
      isLoading: authLoading || isLoading,
      isMasterAdmin,
      isSuperAdmin,
      isFullAdmin,
      isRestrictedAdmin,
      isAnyAdmin,
      isInstructor,
      isStudent,
      can,
      hasMinRole,
      canAccessCourse,
      refreshPermissions: loadPermissions,
    }),
    [
      role,
      roleLevel,
      roleLabel,
      permissions,
      assignedCourseIds,
      authLoading,
      isLoading,
      isMasterAdmin,
      isSuperAdmin,
      isFullAdmin,
      isRestrictedAdmin,
      isAnyAdmin,
      isInstructor,
      isStudent,
      can,
      hasMinRole,
      canAccessCourse,
      loadPermissions,
    ]
  );

  return <PermissionsContext.Provider value={value}>{children}</PermissionsContext.Provider>;
};

export const usePermissions = (): PermissionsContextType => {
  const ctx = useContext(PermissionsContext);
  if (!ctx) {
    throw new Error('usePermissions must be used within a PermissionsProvider');
  }
  return ctx;
};

export interface CanProps {
  permission?: string;
  anyPermissions?: string[];
  roles?: UserRole[];
  minRole?: UserRole;
  courseId?: string;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

export const Can: React.FC<CanProps> = ({
  permission,
  anyPermissions,
  roles,
  minRole,
  courseId,
  fallback = null,
  children,
}) => {
  const { role, can, hasMinRole, canAccessCourse, isFullAdmin } = usePermissions();

  if (roles && roles.length > 0) {
    const allowed = roles.includes(role) || (isFullAdmin && (roles.includes('super_admin') || roles.includes('master_admin')));
    if (!allowed) return <>{fallback}</>;
  }

  if (minRole && !hasMinRole(minRole)) {
    return <>{fallback}</>;
  }

  if (permission && !can(permission)) {
    return <>{fallback}</>;
  }

  if (anyPermissions && anyPermissions.length > 0 && !anyPermissions.some((p) => can(p))) {
    return <>{fallback}</>;
  }

  if (courseId && !canAccessCourse(courseId)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
};
