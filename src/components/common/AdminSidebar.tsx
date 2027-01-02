import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  FileText,
  FileCheck2,
  GraduationCap,
  Video,
  UserCheck,
  Award,
  ScrollText,
  MessageSquareWarning,
  BarChart3,
  Settings,
  Bell,
  LogOut,
  ShieldCheck,
  Eye,
  X,
  CreditCard,
  Layers,
  CalendarClock,
  Coins,
  Activity,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePermissions } from '../../context/PermissionsContext';
import { useLanguage } from '../../context/LanguageContext';
import { getLocalizedRoleLabel } from '../../lib/localization';
import { MobileDrawerControls } from './MobileDrawerControls';
import { Logo } from './Logo';
import { SITE_NAME } from '../../config/brand';
import { cn } from '../../lib/utils';

export interface AdminSidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({ mobileOpen = false, onCloseMobile }) => {
  const { logout, user } = useAuth();
  const { can } = usePermissions();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [batchGroupOpen, setBatchGroupOpen] = useState<boolean>(pathname.startsWith('/admin/batches') || true);

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  const links = [
    { name: t('sidebar.admin.dashboard'), href: '/admin/dashboard', icon: LayoutDashboard },
    { name: t('sidebar.admin.courses'), href: '/admin/courses', icon: BookOpen },
    { name: t('sidebar.admin.assign'), href: '/admin/assign', icon: ShieldCheck },
    { name: t('sidebar.admin.students'), href: '/admin/students', icon: Users },
    ...(can('enrollments.view')
      ? [{ name: t('sidebar.admin.paidEnrollments'), href: '/admin/paid-enrollments', icon: CreditCard }]
      : []),
    { name: t('sidebar.admin.assignments'), href: '/admin/assignments', icon: FileText },
    { name: t('sidebar.admin.submissions'), href: '/admin/submissions', icon: FileCheck2 },
    { name: t('sidebar.admin.examinations'), href: '/admin/examinations', icon: GraduationCap },
    { name: t('sidebar.admin.liveSessions'), href: '/admin/live-sessions', icon: Video },
    { name: t('sidebar.admin.attendance'), href: '/admin/attendance', icon: UserCheck },
    { name: t('sidebar.admin.certificates'), href: '/admin/certificates', icon: Award },
    { name: t('sidebar.admin.certificateTemplates'), href: '/admin/certificate-templates', icon: ScrollText },
    { name: t('sidebar.admin.feedback'), href: '/admin/feedback', icon: MessageSquareWarning },
    { name: t('sidebar.admin.notifications'), href: '/admin/notifications', icon: Bell },
    { name: t('sidebar.admin.reports'), href: '/admin/reports', icon: BarChart3 },
    { name: t('sidebar.admin.settings'), href: '/admin/settings', icon: Settings },
  ];

  const batchLinks = [
    ...(can('batches.view') || can('batches.manage')
      ? [
          { name: t('sidebar.admin.batchCourses'), href: '/admin/batches', icon: Layers, end: true },
          { name: t('sidebar.admin.batchApplicants'), href: '/admin/batches/applicants', icon: Users, end: false },
          { name: t('sidebar.admin.batchSchedule'), href: '/admin/batches/schedule', icon: CalendarClock, end: false },
        ]
      : []),
    ...(can('batches.attendance')
      ? [{ name: t('sidebar.admin.batchAttendance'), href: '/admin/batches/attendance', icon: UserCheck, end: false }]
      : []),
    ...(can('batches.credits')
      ? [{ name: t('sidebar.admin.batchCredits'), href: '/admin/batches/credits', icon: Coins, end: false }]
      : []),
    ...(can('batches.certificates')
      ? [{ name: t('sidebar.admin.batchCertificates'), href: '/admin/batches/certificates', icon: Award, end: false }]
      : []),
    ...(can('batches.scheduler') || can('view_reports')
      ? [{ name: t('sidebar.admin.schedulerHealth'), href: '/admin/batches/scheduler-health', icon: Activity, end: false }]
      : []),
  ];

  const rawName = user?.full_name || 'masteradmin';
  const displayName = rawName.replace(/materadmin/gi, 'masteradmin');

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
                {t('portal.adminConsole')}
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

        <MobileDrawerControls portal="admin" onCloseMobile={onCloseMobile} />

        {/* Switch to Student & Instructor View Banner */}
        <div className="p-3 bg-[#0a3a1d] border-b border-[#082e17] space-y-2">
          <Link
            to="/student/dashboard"
            onClick={onCloseMobile}
            className="w-full min-h-[44px] lg:min-h-0 py-2 px-3 rounded-xl bg-[#0e4624] hover:bg-[#12532a] border border-emerald-700/60 text-emerald-100 hover:text-white text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-2 active:scale-95"
          >
            <Eye className="w-4 h-4 text-[#f5c518]" />
            <span>{t('portal.switchToStudent')}</span>
          </Link>
          <Link
            to="/instructor/dashboard"
            onClick={onCloseMobile}
            className="w-full min-h-[44px] lg:min-h-0 py-2 px-3 rounded-xl bg-[#0e4624] hover:bg-[#12532a] border border-emerald-700/60 text-emerald-100 hover:text-white text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-2 active:scale-95"
          >
            <GraduationCap className="w-4 h-4 text-[#f5c518]" />
            <span>{t('portal.switchToInstructor')}</span>
          </Link>
        </div>

        {/* Navigation Links */}
        <div className="px-3 pt-3 pb-1">
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-300/70">
            {t('common.mainNavigation')}
          </span>
        </div>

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

          {batchLinks.length > 0 && (
            <div className="pt-3 mt-2 border-t border-[#0a3a1d]">
              <button
                type="button"
                onClick={() => setBatchGroupOpen((prev) => !prev)}
                aria-expanded={batchGroupOpen}
                className="w-full min-h-[44px] lg:min-h-0 px-3 py-2 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-widest text-[#f5c518] hover:bg-white/5 rounded-lg transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5" />
                  <span>{t('sidebar.admin.batchGroup')}</span>
                </span>
                {batchGroupOpen ? (
                  <ChevronDown className="w-3.5 h-3.5" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5" />
                )}
              </button>

              {batchGroupOpen && (
                <div className="mt-1 space-y-1">
                  {batchLinks.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.href}
                        to={item.href}
                        end={item.end}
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
                </div>
              )}
            </div>
          )}
        </nav>

        {/* Admin Profile Footer */}
        <div className="p-3 border-t border-[#09351a] bg-[#0a3a1d]">
          <div className="p-2.5 rounded-xl bg-[#082e17] border border-emerald-800/60 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="w-8 h-8 rounded-full bg-[#f5c518] text-slate-950 font-black text-xs flex items-center justify-center shrink-0 shadow-sm ring-2 ring-[#f5c518]/30">
                {(displayName.charAt(0) || 'M').toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white leading-snug break-words">{displayName}</p>
                <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#f5c518] shrink-0" />
                  <span className="text-[10px] text-amber-300 font-bold uppercase tracking-wider leading-tight break-words">
                    {getLocalizedRoleLabel(user?.role, t)}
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
