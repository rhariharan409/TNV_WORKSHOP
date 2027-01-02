import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Logo } from './Logo';
import { SITE_NAME } from '../../config/brand';
import { getLocalizedRoleLabel } from '../../lib/localization';
import { dataProvider } from '../../lib/dataProvider';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { Notification } from '../../types/database';
import {
  Bell,
  Moon,
  Sun,
  LogOut,
  User,
  Search,
  ShieldCheck,
  Plus,
  Video,
  BookOpen,
  FileCheck2,
  Eye,
  LayoutDashboard,
  GraduationCap,
  FolderGit2,
  Shield,
  Menu,
  CheckCheck,
  FileText,
  Clock,
  Info,
} from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';

interface DashboardHeaderProps {
  onToggleSidebar?: () => void;
}

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({ onToggleSidebar }) => {
  const { user, role, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [notifsDropdownOpen, setNotifsDropdownOpen] = useState(false);
  const [recentNotifs, setRecentNotifs] = useState<Notification[]>([]);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const notifsContainerRef = useRef<HTMLDivElement>(null);
  const profileContainerRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    if (!user?.id) return;
    try {
      const list = await dataProvider.getNotifications(user.id);
      setRecentNotifs(list.slice(0, 8));
      setUnreadCount(list.filter((n) => !n.is_read).length);
    } catch (err) {
      console.warn('Notifications fetch blip:', err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    window.addEventListener('notifications-updated', fetchNotifications);

    // Supabase Realtime subscription for instant notification updates
    let channel: any = null;
    if (isSupabaseConfigured() && user?.id) {
      try {
        channel = supabase
          .channel(`notifications-header-${user.id}`)
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'notifications',
              filter: `user_id=eq.${user.id}`,
            },
            () => {
              fetchNotifications();
            }
          )
          .subscribe();
      } catch (subErr) {
        console.warn('Realtime subscription error in header:', subErr);
      }
    }

    // Click outside listener to close dropdowns
    const handleClickOutside = (e: MouseEvent) => {
      if (
        notifsContainerRef.current &&
        !notifsContainerRef.current.contains(e.target as Node)
      ) {
        setNotifsDropdownOpen(false);
      }
      if (
        profileContainerRef.current &&
        !profileContainerRef.current.contains(e.target as Node)
      ) {
        setProfileDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      window.removeEventListener('notifications-updated', fetchNotifications);
      document.removeEventListener('mousedown', handleClickOutside);
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [user?.id]);

  const handleMarkAllRead = async () => {
    if (!user?.id || isMarkingAll) return;
    setIsMarkingAll(true);
    try {
      await dataProvider.markAllNotificationsRead(user.id);
      setUnreadCount(0);
      setRecentNotifs((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch (err) {
      console.warn('Error marking all notifications read:', err);
    } finally {
      setIsMarkingAll(false);
    }
  };

  const handleNotificationClick = async (notif: Notification) => {
    if (user?.id && !notif.is_read) {
      await dataProvider.markNotificationRead(user.id, notif.id);
      setUnreadCount((prev) => Math.max(0, prev - 1));
      setRecentNotifs((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n))
      );
    }
    setNotifsDropdownOpen(false);

    const targetLink = notif.link || notif.link_url;
    if (targetLink) {
      navigate(targetLink);
    } else {
      navigate(
        isUserInstructor || isInInstructorPortal
          ? '/instructor/notifications'
          : isInAdminPortal
          ? '/admin/notifications'
          : '/student/notifications'
      );
    }
  };

  const getNotificationTypeInfo = (type?: string) => {
    switch (type) {
      case 'course':
        return {
          label: t('header.notifCourse'),
          icon: BookOpen,
          color: 'text-emerald-600 dark:text-emerald-400',
          bg: 'bg-emerald-50 dark:bg-emerald-950/50',
        };
      case 'live_session':
        return {
          label: t('header.notifLiveSession'),
          icon: Video,
          color: 'text-blue-600 dark:text-blue-400',
          bg: 'bg-blue-50 dark:bg-blue-950/50',
        };
      case 'material':
        return {
          label: t('header.notifMaterial'),
          icon: FileText,
          color: 'text-amber-600 dark:text-amber-400',
          bg: 'bg-amber-50 dark:bg-amber-950/50',
        };
      case 'assignment':
        return {
          label: t('header.notifAssignment'),
          icon: FileCheck2,
          color: 'text-purple-600 dark:text-purple-400',
          bg: 'bg-purple-50 dark:bg-purple-950/50',
        };
      case 'exam':
      case 'certificate':
        return {
          label: t('header.notifAcademic'),
          icon: GraduationCap,
          color: 'text-rose-600 dark:text-rose-400',
          bg: 'bg-rose-50 dark:bg-rose-950/50',
        };
      default:
        return {
          label: t('header.notifAnnouncement'),
          icon: Info,
          color: 'text-slate-600 dark:text-slate-400',
          bg: 'bg-slate-100 dark:bg-slate-800',
        };
    }
  };

  const formatRelativeTime = (isoString?: string) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    const diff = Math.floor((Date.now() - date.getTime()) / 1000);
    if (diff < 60) return t('header.justNow');
    if (diff < 3600) return t('header.minutesAgo', { count: Math.floor(diff / 60) });
    if (diff < 86400) return t('header.hoursAgo', { count: Math.floor(diff / 3600) });
    return t('header.daysAgo', { count: Math.floor(diff / 86400) });
  };

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  const isUserAdmin =
    role === 'admin' ||
    role === 'super_admin' ||
    role === 'master_admin' ||
    user?.role === 'admin' ||
    user?.role === 'super_admin' ||
    user?.role === 'master_admin' ||
    user?.email?.toLowerCase() === 'masteradmin@gmail.com' ||
    user?.email?.toLowerCase() === 'materadmin@gmail.com';

  const isUserInstructor = !isUserAdmin && (role === 'instructor' || user?.role === 'instructor');

  const isInAdminPortal = location.pathname.startsWith('/admin');
  const isInInstructorPortal = location.pathname.startsWith('/instructor');

  const effectiveRole =
    user?.role ||
    role ||
    (isUserAdmin ? 'master_admin' : isUserInstructor ? 'instructor' : 'student');
  const roleDisplayLabel = getLocalizedRoleLabel(effectiveRole, t);

  const rawName = user?.full_name || (isUserAdmin ? 'masteradmin' : isUserInstructor ? 'Instructor' : 'Student');
  const displayName = rawName.replace(/materadmin/gi, 'masteradmin');
  const displayEmail = (user?.email || '').replace(/materadmin/gi, 'masteradmin');

  return (
    <header className="sticky top-0 z-30 min-h-16 py-2 w-full max-w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90 px-3 sm:px-5 lg:px-6 flex items-center justify-between gap-2 sm:gap-3">
      {/* Mobile & Tablet (<1024px) Drawer Toggle & Brand Logo */}
      <div className="flex items-center gap-2 lg:hidden shrink-0 min-w-0">
        <button
          onClick={onToggleSidebar}
          className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center p-2 -ml-1 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors active:scale-95 shrink-0"
          aria-label={t('header.toggleNavDrawer')}
          title={t('header.openMenu')}
        >
          <Menu className="w-5 h-5" />
        </button>

        <Link
          to={
            isInAdminPortal
              ? '/admin/dashboard'
              : isInInstructorPortal
              ? '/instructor/dashboard'
              : '/student/dashboard'
          }
          className="flex items-center gap-2 min-w-0"
        >
          <Logo variant="mark" size="sm" />
          <span className="text-sm font-black tracking-tight text-[#0d4825] dark:text-white leading-snug">
            {SITE_NAME}
          </span>
        </Link>
      </div>

      {/* Search Input (Laptop / Desktop) */}
      <div className="flex-1 min-w-0 max-w-sm xl:max-w-md hidden lg:block">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1b6b3a] dark:text-emerald-400" />
          <input
            type="text"
            placeholder={
              isInAdminPortal
                ? t('header.searchAdmin')
                : isInInstructorPortal
                ? t('header.searchInstructor')
                : t('header.searchStudent')
            }
            className="w-full h-9 pl-9 pr-4 rounded-full bg-white border border-[#1b6b3a]/35 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1b6b3a] focus:ring-2 focus:ring-[#1b6b3a]/25 dark:bg-slate-900 dark:border-emerald-700/60 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 ml-auto min-w-0 shrink-0">
        {/* Prominent Admin Switcher Pill (Desktop >=1024px; available inside drawer on mobile/tablet) */}
        {isUserAdmin && (
          <div className="hidden lg:flex items-center gap-1 sm:gap-1.5 shrink-0">
            {!isInAdminPortal ? (
              <Link
                to="/admin/dashboard"
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-[#1b6b3a] hover:bg-[#14532d] text-white text-xs font-bold shadow-sm transition-all active:scale-95 shrink-0"
                title={t('portal.openAdminConsole')}
              >
                <ShieldCheck className="w-4 h-4 text-emerald-200 shrink-0" />
                <span className="hidden xl:inline whitespace-nowrap">{t('portal.openAdminConsole')}</span>
                <span className="xl:hidden text-[11px] whitespace-nowrap">{t('portal.admin')}</span>
              </Link>
            ) : (
              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                <Link
                  to="/student/dashboard"
                  className="flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all shrink-0"
                  title={t('portal.switchToStudent')}
                >
                  <Eye className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="hidden xl:inline whitespace-nowrap">{t('portal.studentView')}</span>
                  <span className="xl:hidden text-[11px] whitespace-nowrap">{t('portal.studentView')}</span>
                </Link>
                <Link
                  to="/instructor/dashboard"
                  className="flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all shrink-0"
                  title={t('portal.switchToInstructor')}
                >
                  <GraduationCap className="w-3.5 h-3.5 text-[#1b6b3a] shrink-0" />
                  <span className="hidden xl:inline whitespace-nowrap">{t('portal.instructorView')}</span>
                  <span className="xl:hidden text-[11px] whitespace-nowrap">{t('portal.instructorView')}</span>
                </Link>
              </div>
            )}
          </div>
        )}

        {/* Language Switcher (Desktop >=1024px; inside mobile drawer on <1024px) */}
        <LanguageSwitcher variant="header" compact className="hidden lg:inline-block" />

        {/* Theme toggle (Desktop >=1024px; inside mobile drawer on <1024px) */}
        <button
          type="button"
          onClick={toggleTheme}
          className="hidden lg:inline-flex p-2 rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
          title={theme === 'dark' ? t('common.switchToLight') : t('common.switchToDark')}
          aria-label={theme === 'dark' ? t('common.switchToLight') : t('common.switchToDark')}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Interactive In-App Notifications Dropdown (Desktop >=1024px; accessible via mobile profile/drawer) */}
        <div className="hidden lg:block relative" ref={notifsContainerRef}>
          <button
            onClick={() => {
              setNotifsDropdownOpen(!notifsDropdownOpen);
              setProfileDropdownOpen(false);
            }}
            className="relative p-2 rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors focus:outline-none"
            title={t('header.notifications')}
            aria-label={t('header.openNotifications')}
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-black text-white shadow-xs">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {notifsDropdownOpen && (
            <div className="fixed inset-x-3 top-[4.25rem] sm:inset-x-auto sm:top-auto sm:absolute sm:right-0 sm:mt-2 w-auto sm:w-96 rounded-2xl border border-slate-100 bg-white p-3 shadow-2xl dark:border-slate-800 dark:bg-slate-900 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-xs text-slate-900 dark:text-white">{t('header.notifications')}</span>
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                      {unreadCount}
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    disabled={isMarkingAll}
                    className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>{isMarkingAll ? t('common.loading') : t('header.markAllRead')}</span>
                  </button>
                )}
              </div>

              {recentNotifs.length === 0 ? (
                <div className="py-8 text-center text-slate-400 dark:text-slate-500 text-xs">
                  <Bell className="w-6 h-6 mx-auto mb-2 opacity-30 text-slate-400" />
                  <p className="font-semibold">{t('header.noNotifications')}</p>
                </div>
              ) : (
                <div className="max-h-80 overflow-y-auto space-y-1 pr-0.5 divide-y divide-slate-50 dark:divide-slate-800/60">
                  {recentNotifs.map((n) => {
                    const iconInfo = getNotificationTypeInfo(n.type);
                    const Icon = iconInfo.icon;
                    return (
                      <div
                        key={n.id}
                        onClick={() => handleNotificationClick(n)}
                        className={`p-2.5 rounded-xl cursor-pointer transition-colors flex items-start gap-2.5 ${
                          !n.is_read
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/30 hover:bg-emerald-100/60 dark:hover:bg-emerald-900/40'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <div className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${iconInfo.bg} ${iconInfo.color}`}>
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <span className={`text-[10px] font-extrabold uppercase tracking-wider ${iconInfo.color}`}>
                              {iconInfo.label}
                            </span>
                            <span className="text-[10px] text-slate-400 shrink-0 font-medium">
                              {formatRelativeTime(n.created_at)}
                            </span>
                          </div>
                          <p className={`text-xs truncate font-bold mt-0.5 ${!n.is_read ? 'text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'}`}>
                            {n.title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5 leading-snug">
                            {n.message}
                          </p>
                        </div>
                        {!n.is_read && (
                          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 mt-1.5 shadow-xs" />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800 text-center">
                <Link
                  to={
                    isUserInstructor || isInInstructorPortal
                      ? '/instructor/notifications'
                      : isInAdminPortal
                      ? '/admin/notifications'
                      : '/student/notifications'
                  }
                  onClick={() => setNotifsDropdownOpen(false)}
                  className="text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 block py-1"
                >
                  {t('header.viewAllNotifications')} →
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Profile Avatar / Dropdown */}
        <div className="relative" ref={profileContainerRef}>
          <button
            onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
            className="relative flex items-center gap-2 min-w-[44px] min-h-[44px] lg:min-w-0 lg:min-h-0 justify-center p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label={t('header.openAccountMenu')}
          >
            <div className="flex h-9 w-9 lg:h-8 lg:w-8 shrink-0 items-center justify-center rounded-full bg-[#1b6b3a] text-white font-bold text-xs shadow-sm">
              {displayName.charAt(0).toUpperCase() || (isUserAdmin ? 'M' : 'S')}
            </div>
            {unreadCount > 0 && (
              <span className="lg:hidden absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-900" />
            )}
            <div className="hidden lg:block text-left min-w-0 max-w-[200px] xl:max-w-[260px]">
              <p
                className="text-xs font-bold text-slate-900 dark:text-white leading-tight truncate"
                title={displayName}
              >
                {displayName}
              </p>
              <p className="text-[10px] uppercase tracking-wider font-extrabold flex items-center gap-1 mt-0.5 leading-tight">
                <span
                  className={
                    isUserAdmin
                      ? 'text-amber-600 dark:text-amber-400 whitespace-normal'
                      : isUserInstructor
                      ? 'text-[#1b6b3a] dark:text-emerald-400 whitespace-normal'
                      : 'text-blue-600 dark:text-blue-400 whitespace-normal'
                  }
                >
                  {roleDisplayLabel}
                </span>
              </p>
            </div>
          </button>

          {profileDropdownOpen && (
            <div className="fixed inset-x-3 top-[4.25rem] sm:inset-x-auto sm:top-auto sm:absolute sm:right-0 sm:mt-2 w-auto sm:w-64 rounded-2xl border border-slate-100 bg-white p-2 shadow-2xl dark:border-slate-800 dark:bg-slate-900 z-50">
              <div className="p-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 rounded-xl mb-1">
                <p className="text-xs font-black text-slate-900 dark:text-white">{displayName}</p>
                <p
                  className="text-[11px] text-slate-500 dark:text-slate-400 truncate"
                  title={displayEmail}
                >
                  {displayEmail}
                </p>
                <div className="mt-1 flex items-center gap-1 text-[10px] font-bold uppercase">
                  {isUserAdmin ? (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                      <span className="text-amber-700 dark:text-amber-400">{roleDisplayLabel}</span>
                    </>
                  ) : isUserInstructor ? (
                    <>
                      <GraduationCap className="w-3.5 h-3.5 text-[#1b6b3a]" />
                      <span className="text-[#1b6b3a] dark:text-emerald-400">{roleDisplayLabel}</span>
                    </>
                  ) : (
                    <>
                      <User className="w-3.5 h-3.5 text-blue-600" />
                      <span className="text-blue-700 dark:text-blue-400">{roleDisplayLabel}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="py-1 space-y-1">
                <Link
                  to={
                    isUserInstructor || isInInstructorPortal
                      ? '/instructor/notifications'
                      : isInAdminPortal
                      ? '/admin/notifications'
                      : '/student/notifications'
                  }
                  onClick={() => setProfileDropdownOpen(false)}
                  className="lg:hidden flex items-center justify-between gap-2 px-3 py-2.5 text-xs text-slate-700 hover:bg-slate-100 rounded-lg dark:text-slate-200 dark:hover:bg-slate-800 font-semibold min-h-[44px]"
                >
                  <span className="flex items-center gap-2">
                    <Bell className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{t('header.notifications')}</span>
                  </span>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white">
                      {unreadCount}
                    </span>
                  )}
                </Link>
                {isUserAdmin ? (
                  <>
                    <Link
                      to="/admin/dashboard"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-xs font-bold text-white bg-[#1b6b3a] hover:bg-[#14532d] rounded-xl shadow-sm transition-all"
                    >
                      <LayoutDashboard className="w-3.5 h-3.5 text-emerald-200" />
                      <span>{t('header.adminDashboard')}</span>
                    </Link>

                    <Link
                      to="/admin/courses"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100 rounded-lg dark:text-slate-200 dark:hover:bg-slate-800 font-semibold"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{t('header.coursesModules')}</span>
                    </Link>

                    <Link
                      to="/admin/live-sessions"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100 rounded-lg dark:text-slate-200 dark:hover:bg-slate-800 font-semibold"
                    >
                      <Video className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{t('header.scheduleLiveSession')}</span>
                    </Link>

                    <Link
                      to="/admin/submissions"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100 rounded-lg dark:text-slate-200 dark:hover:bg-slate-800 font-semibold"
                    >
                      <FileCheck2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{t('header.submissionsGrading')}</span>
                    </Link>

                    <div className="border-t border-slate-100 dark:border-slate-800 my-1 pt-1">
                      <Link
                        to="/student/dashboard"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="flex items-center gap-2 px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-100 rounded-lg dark:text-slate-400 dark:hover:bg-slate-800 font-medium"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{t('header.viewStudentPerspective')}</span>
                      </Link>
                    </div>
                  </>
                ) : isUserInstructor ? (
                  <>
                    <Link
                      to="/instructor/dashboard"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-xs font-bold text-white bg-[#1b6b3a] hover:bg-[#14532d] rounded-xl shadow-sm transition-all"
                    >
                      <LayoutDashboard className="w-3.5 h-3.5 text-emerald-200" />
                      <span>{t('header.instructorDashboard')}</span>
                    </Link>

                    <Link
                      to="/instructor/courses"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100 rounded-lg dark:text-slate-200 dark:hover:bg-slate-800 font-semibold"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{t('header.myAssignedCourses')}</span>
                    </Link>

                    <Link
                      to="/instructor/materials"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100 rounded-lg dark:text-slate-200 dark:hover:bg-slate-800 font-semibold"
                    >
                      <FolderGit2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{t('header.learningMaterials')}</span>
                    </Link>

                    <Link
                      to="/instructor/submissions"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100 rounded-lg dark:text-slate-200 dark:hover:bg-slate-800 font-semibold"
                    >
                      <FileCheck2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{t('header.submissionsGrading')}</span>
                    </Link>

                    <Link
                      to="/instructor/examinations"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100 rounded-lg dark:text-slate-200 dark:hover:bg-slate-800 font-semibold"
                    >
                      <GraduationCap className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{t('header.examinations')}</span>
                    </Link>
                  </>
                ) : (
                  <Link
                    to="/student/profile"
                    onClick={() => setProfileDropdownOpen(false)}
                    className="flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100 rounded-lg dark:text-slate-200 dark:hover:bg-slate-800 font-semibold"
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>{t('header.myProfile')}</span>
                  </Link>
                )}
              </div>

              <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded-lg dark:text-rose-400 dark:hover:bg-rose-950/40 font-bold"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{t('common.signOut')}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
