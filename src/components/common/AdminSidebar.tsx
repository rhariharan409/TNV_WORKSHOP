import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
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
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePermissions } from '../../context/PermissionsContext';
import { useLanguage } from '../../context/LanguageContext';
import { getLocalizedRoleLabel } from '../../lib/localization';
import { MobileDrawerControls } from './MobileDrawerControls';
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
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#0a3a1d]">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/tnv-logo.png"
              alt="TNV Logo"
              className="w-9 h-9 rounded-full object-contain shrink-0 shadow-xs ring-2 ring-white/20 bg-white"
            />
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold tracking-tight text-white truncate">TNV Workshop</h2>
              <span className="text-[10px] font-black tracking-wider text-[#f5c518] uppercase">
                {t('portal.adminConsole')}
              </span>
            </div>
          </div>

          {/* Close button for mobile drawer */}
          <button
            onClick={onCloseMobile}
            className="lg:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center p-2 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close menu"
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
                    'flex items-center justify-between min-h-[44px] lg:min-h-0 px-3.5 py-2.5 rounded-xl text-xs transition-all group active:scale-98',
                    isActive
                      ? 'bg-[#09351a] text-white font-bold border-l-4 border-[#f5c518] shadow-sm'
                      : 'font-semibold text-emerald-100/80 hover:bg-white/10 hover:text-white'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <div className="flex items-center gap-3 truncate">
                      <Icon
                        className={cn(
                          'w-4 h-4 shrink-0 transition-transform group-hover:scale-110',
                          isActive ? 'text-[#f5c518]' : 'text-emerald-200/75 group-hover:text-white'
                        )}
                      />
                      <span className="truncate">{item.name}</span>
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

        {/* Admin Profile Footer */}
        <div className="p-3 border-t border-[#09351a] bg-[#0a3a1d]">
          <div className="p-2.5 rounded-xl bg-[#082e17] border border-emerald-800/60 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 truncate">
              <div className="w-8 h-8 rounded-full bg-[#f5c518] text-slate-950 font-black text-xs flex items-center justify-center shrink-0 shadow-sm ring-2 ring-[#f5c518]/30">
                {(displayName.charAt(0) || 'M').toUpperCase()}
              </div>
              <div className="truncate">
                <p className="text-xs font-bold text-white truncate">{displayName}</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#f5c518]" />
                  <span className="text-[10px] text-amber-300 font-bold uppercase tracking-wider truncate">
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
