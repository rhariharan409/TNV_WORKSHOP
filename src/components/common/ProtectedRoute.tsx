import React, { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { usePermissions } from '../../context/PermissionsContext';
import { useLanguage } from '../../context/LanguageContext';
import { UserRole } from '../../types/database';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
  requiredPermission?: string;
}

const RedirectWithToast: React.FC<{ to: string; state?: any; message?: string }> = ({
  to,
  state,
  message,
}) => {
  const { showToast } = useToast();

  useEffect(() => {
    if (message) {
      showToast(message, 'error');
    }
  }, [message, showToast]);

  return <Navigate to={to} state={state} replace />;
};

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
  requiredPermission,
}) => {
  const { isAuthenticated, role, isLoading, justLoggedOut } = useAuth();
  const { can, isLoading: permissionsLoading } = usePermissions();
  const { t } = useLanguage();
  const location = useLocation();

  const portalAttr = location.pathname.startsWith('/admin')
    ? 'admin'
    : location.pathname.startsWith('/instructor')
    ? 'instructor'
    : location.pathname.startsWith('/student')
    ? 'student'
    : undefined;

  if (isLoading || (requiredPermission && permissionsLoading)) {
    return (
      <div
        data-portal={portalAttr}
        className="flex h-screen w-full items-center justify-center bg-slate-50 dark:bg-slate-950"
      >
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-brand-600 border-t-transparent"></div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">
            {t('protectedRoute.verifying')}
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    if (justLoggedOut) {
      return <Navigate to="/" replace />;
    }
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const isAnyAdmin = role === 'admin' || role === 'super_admin' || role === 'master_admin';
  const isFullAdmin = role === 'super_admin' || role === 'master_admin';

  const getFallbackPath = () => {
    if (role === 'instructor') return '/instructor/dashboard';
    if (role === 'student') return '/student/dashboard';
    return '/admin/dashboard';
  };

  if (allowedRoles && !allowedRoles.includes(role)) {
    // Allow full admins (super_admin / master_admin) on any admin route
    if (
      isFullAdmin &&
      (allowedRoles.includes('admin') ||
        allowedRoles.includes('super_admin') ||
        allowedRoles.includes('master_admin'))
    ) {
      if (requiredPermission && !can(requiredPermission)) {
        return (
          <RedirectWithToast
            to={getFallbackPath()}
            message={t('protectedRoute.noPermission')}
          />
        );
      }
      return <>{children}</>;
    }

    // If any admin visits student or instructor routes, allow full access
    if (isAnyAdmin && (allowedRoles.includes('student') || allowedRoles.includes('instructor'))) {
      return <>{children}</>;
    }

    return (
      <RedirectWithToast
        to={getFallbackPath()}
        message={t('protectedRoute.noPermission')}
      />
    );
  }

  if (requiredPermission && !can(requiredPermission)) {
    return (
      <RedirectWithToast
        to={getFallbackPath()}
        message={t('protectedRoute.noPermission')}
      />
    );
  }

  return <>{children}</>;
};
