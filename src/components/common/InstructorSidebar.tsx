import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  FolderGit2,
  FileText,
  FileCheck2,
  GraduationCap,
  UserCheck,
  Users,
  Video,
  LogOut,
  Bell,
  X,
  CreditCard,
  ShieldCheck,
  ArrowRight,
  Eye,
  Layers,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePermissions } from '../../context/PermissionsContext';
import { useLanguage } from '../../context/LanguageContext';
import { getLocalizedRoleLabel } from '../../lib/localization';
import { MobileDrawerControls } from './MobileDrawerControls';
import { Logo } from './Logo';
import { SITE_NAME } from '../../config/brand';
import { cn } from '../../lib/utils';

export interface InstructorSidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const InstructorSidebar: React.FC<InstructorSidebarProps> = ({ mobileOpen = false, onCloseMobile }) => {
  const { logout, user } = useAuth();
  const { can } = usePermissions();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  const links = [
    { name: t('sidebar.instructor.dashboard'), href: '/instructor/dashboard', icon: LayoutDashboard },
    { name: t('sidebar.instructor.courses'), href: '/instructor/courses', icon: BookOpen },
    ...(can('batches.view') || can('view_assigned_courses')
      ? [{ name: t('sidebar.instructor.myBatches'), href: '/instructor/batches', icon: Layers }]
      : []),
    { name: t('sidebar.instructor.students'), href: '/instructor/students', icon: Users },
    ...(can('enrollments.view')
      ? [{ name: t('sidebar.instructor.paidEnrollments'), href: '/instructor/paid-enrollments', icon: CreditCard }]
      : []),
    { name: t('sidebar.instructor.assignments'), href: '/instructor/assignments', icon: FileText },
    { name: t('sidebar.instructor.submissions'), href: '/instructor/submissions', icon: FileCheck2 },
    { name: t('sidebar.instructor.examinations'), href: '/instructor/examinations', icon: GraduationCap },
    { name: t('sidebar.instructor.liveSessions'), href: '/instructor/live-sessions', icon: Video },
    { name: t('sidebar.instructor.attendance'), href: '/instructor/attendance', icon: UserCheck },
    { name: t('sidebar.instructor.materials'), href: '/instructor/materials', icon: FolderGit2 },
    { name: t('sidebar.instructor.notifications'), href: '/instructor/notifications', icon: Bell },
  ];

  const rawName = user?.full_name || 'Instructor';
  const displayName = rawName.replace(/materadmin/gi, 'masteradmin');

  const isUserAdmin =
    user?.role === 'master_admin' ||
    user?.role === 'super_admin' ||
    user?.role === 'admin' ||
    user?.email?.toLowerCase() === 'masteradmin@gmail.com' ||
    user?.email?.toLowerCase() === 'materadmin@gmail.com';

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden animate-in fade-in duration-200"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'border-r border-[#09351a] bg-[#0d4825] text-white flex flex-col shadow-xl transition-transform duration-300 ease-in-out',
          // Desktop (>=1024px): sticky top-0 h-screen sidebar with its own overflow-y-auto
          'hidden lg:flex lg:w-64 lg:shrink-0 lg:h-screen lg:sticky lg:top-0 lg:inset-y-auto lg:left-auto lg:translate-x-0 lg:overflow-y-auto',
          // Mobile & Tablet (<1024px): fixed off-canvas drawer
          'fixed inset-y-0 left-0 z-50 w-72 h-full max-w-[85vw] lg:z-30',
          mobileOpen ? 'flex translate-x-0' : 'hidden lg:flex -translate-x-full lg:translate-x-0'
        )}
      >
        {/* Brand Header */}
        <div className="min-h-16 px-5 py-2.5 flex items-center justify-between border-b border-[#0a3a1d]">
          <div className="flex items-center gap-3 min-w-0">
            <Logo variant="mark" size="md" onDark />
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold tracking-tight text-white leading-snug">{SITE_NAME}</h2>
              <span className="text-[10px] font-black tracking-wider text-[#f5c518] uppercase block leading-tight">
                {t('portal.instructorConsole')}
              </span>
            </div>
          </div>

          {/* Close button for mobile drawer */}
          <button
            onClick={onCloseMobile}
            className="lg:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center p-2 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10 transition-colors"
            aria-label={t('common.closeMenu')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <MobileDrawerControls portal="instructor" onCloseMobile={onCloseMobile} />

        {isUserAdmin && (
          <div className="p-3 bg-[#0a3a1d] border-b border-[#082e17] space-y-2">
            <Link
              to="/admin/dashboard"
              onClick={onCloseMobile}
              className="w-full min-h-[44px] lg:min-h-0 py-2.5 px-3 rounded-xl bg-[#0e4624] hover:bg-[#12532a] text-white border border-emerald-700/60 text-xs font-bold shadow-md transition-all flex items-center justify-between active:scale-95 group"
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#f5c518]" />
                <span>{t('portal.openAdminConsole')}</span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              to="/student/dashboard"
              onClick={onCloseMobile}
              className="w-full min-h-[44px] lg:min-h-0 py-2 px-3 rounded-xl bg-[#0e4624] hover:bg-[#12532a] border border-emerald-700/60 text-emerald-100 hover:text-white text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-2 active:scale-95"
            >
              <Eye className="w-4 h-4 text-[#f5c518]" />
              <span>{t('portal.switchToStudent')}</span>
            </Link>
          </div>
        )}

        {/* Navigation Section Title */}
        <div className="px-3 pt-3 pb-1">
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-300/70">
            {t('common.mainNavigation')}
          </span>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.href}
                to={item.href}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  cn(
                    'hover-action flex items-center justify-between min-h-[44px] lg:min-h-0 px-3.5 py-2.5 rounded-xl text-xs group active:scale-98',
                    isActive
                      ? 'bg-[#09351a] text-white font-bold border-l-4 border-[#f5c518] shadow-sm'
                      : 'font-semibold text-emerald-100/80 hover:bg-white/10 hover:text-white'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <Icon
                        className={cn(
                          'w-4 h-4 shrink-0 transition-transform group-hover:scale-110',
                          isActive ? 'text-[#f5c518]' : 'text-emerald-200/75 group-hover:text-white'
                        )}
                      />
                      <span className="whitespace-normal leading-snug text-left">{item.name}</span>
                    </div>
                    {isActive && (
                      <span className="w-2 h-2 rounded-full bg-[#f5c518] shadow-xs shrink-0 ml-2" />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* User Profile Footer */}
        <div className="p-3 border-t border-[#09351a] bg-[#0a3a1d]">
          <div className="p-2.5 rounded-xl bg-[#082e17] border border-emerald-800/60 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="w-8 h-8 rounded-full bg-[#1b6b3a] border border-emerald-400 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm">
                {(displayName.charAt(0) || 'I').toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white leading-snug break-words">{displayName}</p>
                <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#f5c518] shrink-0" />
                  <span className="text-[10px] text-emerald-300 font-bold uppercase tracking-wider leading-tight break-words">
                    {user?.role === 'instructor' ? t('role.courseInstructor') : getLocalizedRoleLabel(user?.role, t)}
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg text-emerald-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
              title={t('common.logOut')}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
