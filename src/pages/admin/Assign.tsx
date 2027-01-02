import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { usePermissions } from '../../context/PermissionsContext';
import { useToast } from '../../context/ToastContext';
import { dataProvider } from '../../lib/dataProvider';
import { Course, CourseAdmin, Profile } from '../../types/database';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { AdminInstructors } from './Instructors';
import {
  ShieldCheck,
  ShieldAlert,
  UserCheck,
  Users,
  BookOpen,
  Plus,
  Search,
  Check,
  UserX,
  AlertTriangle,
  Crown,
  X,
  Layers,
} from 'lucide-react';

type AssignTab = 'instructors' | 'admins' | 'super-admins';

export const AdminAssign: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { isMasterAdmin, isSuperAdmin } = usePermissions();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  // Compute allowed tabs by caller's role level
  // admin -> Instructors only
  // super_admin -> Instructors, Admins
  // master_admin -> Instructors, Admins, Super Admins
  const canViewAdminsTab = isSuperAdmin; // true for super_admin & master_admin
  const canViewSuperAdminsTab = isMasterAdmin; // true for master_admin only

  const requestedTab = searchParams.get('tab') as AssignTab | null;
  const resolveTab = (t: AssignTab | null): AssignTab => {
    if (t === 'super-admins' && canViewSuperAdminsTab) return 'super-admins';
    if (t === 'admins' && canViewAdminsTab) return 'admins';
    return 'instructors';
  };

  const [activeTab, setActiveTab] = useState<AssignTab>(() => resolveTab(requestedTab));

  useEffect(() => {
    setActiveTab(resolveTab(searchParams.get('tab') as AssignTab | null));
  }, [searchParams, canViewAdminsTab, canViewSuperAdminsTab]);

  const switchTab = (tab: AssignTab) => {
    const safeTab = resolveTab(tab);
    setActiveTab(safeTab);
    if (safeTab === 'instructors') {
      setSearchParams({});
    } else {
      setSearchParams({ tab: safeTab });
    }
  };

  // Shared state for Admins & Super Admins tabs
  const [allProfiles, setAllProfiles] = useState<Profile[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseAdmins, setCourseAdmins] = useState<CourseAdmin[]>([]);
  const [isLoadingStaff, setIsLoadingStaff] = useState(false);

  // Admins Tab UI state
  const [adminSearch, setAdminSearch] = useState('');
  const [isAssignAdminModalOpen, setIsAssignAdminModalOpen] = useState(false);
  const [candidateSearch, setCandidateSearch] = useState('');
  const [selectedCandidateId, setSelectedCandidateId] = useState('');
  const [newAdminCourseIds, setNewAdminCourseIds] = useState<string[]>([]);
  const [isSubmittingAdmin, setIsSubmittingAdmin] = useState(false);

  const [adminForCoursesModal, setAdminForCoursesModal] = useState<Profile | null>(null);
  const [editAdminCourseIds, setEditAdminCourseIds] = useState<string[]>([]);
  const [isSavingAdminCourses, setIsSavingAdminCourses] = useState(false);

  // Super Admins Tab UI state
  const [superAdminSearch, setSuperAdminSearch] = useState('');
  const [isAssignSuperAdminModalOpen, setIsAssignSuperAdminModalOpen] = useState(false);
  const [saCandidateSearch, setSaCandidateSearch] = useState('');
  const [selectedSaCandidateId, setSelectedSaCandidateId] = useState('');
  const [isSubmittingSa, setIsSubmittingSa] = useState(false);

  // Shared Revoke Confirmation modal
  const [userToRevoke, setUserToRevoke] = useState<{
    profile: Profile;
    targetType: 'Admin' | 'Super Admin';
  } | null>(null);
  const [isRevoking, setIsRevoking] = useState(false);

  const loadStaffData = useCallback(async () => {
    if (!canViewAdminsTab) return;
    setIsLoadingStaff(true);
    try {
      const [profList, courseList, caList] = await Promise.all([
        dataProvider.getProfiles(),
        dataProvider.getCourses({ deliveryMode: 'all' }),
        dataProvider.getCourseAdmins(),
      ]);
      setAllProfiles(profList);
      setCourses(courseList);
      setCourseAdmins(caList);
    } catch (err: any) {
      showToast(err.message || 'Failed to load staff assignment data.', 'error');
    } finally {
      setIsLoadingStaff(false);
    }
  }, [canViewAdminsTab, showToast]);

  useEffect(() => {
    if (activeTab === 'admins' || activeTab === 'super-admins') {
      loadStaffData();
    }
  }, [activeTab, loadStaffData]);

  // Derived lists (strictly excluding admin_assistant & master_admin from assignable targets)
  const adminsList = useMemo(
    () => allProfiles.filter((p) => p.role === 'admin'),
    [allProfiles]
  );

  const superAdminsList = useMemo(
    () => allProfiles.filter((p) => p.role === 'super_admin'),
    [allProfiles]
  );

  const eligibleForAdmin = useMemo(
    () =>
      allProfiles.filter(
        (p) =>
          p.id !== user?.id &&
          (p.role === 'student' || p.role === 'instructor')
      ),
    [allProfiles, user?.id]
  );

  const eligibleForSuperAdmin = useMemo(
    () =>
      allProfiles.filter(
        (p) =>
          p.id !== user?.id &&
          (p.role === 'student' || p.role === 'instructor' || p.role === 'admin')
      ),
    [allProfiles, user?.id]
  );

  const filteredAdmins = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    if (!q) return adminsList;
    return adminsList.filter(
      (a) =>
        a.full_name?.toLowerCase().includes(q) ||
        a.email?.toLowerCase().includes(q) ||
        a.college_name?.toLowerCase().includes(q) ||
        a.department?.toLowerCase().includes(q)
    );
  }, [adminsList, adminSearch]);

  const filteredSuperAdmins = useMemo(() => {
    const q = superAdminSearch.trim().toLowerCase();
    if (!q) return superAdminsList;
    return superAdminsList.filter(
      (sa) =>
        sa.full_name?.toLowerCase().includes(q) ||
        sa.email?.toLowerCase().includes(q) ||
        sa.college_name?.toLowerCase().includes(q)
    );
  }, [superAdminsList, superAdminSearch]);

  const filteredAdminCandidates = useMemo(() => {
    const q = candidateSearch.trim().toLowerCase();
    if (!q) return eligibleForAdmin;
    return eligibleForAdmin.filter(
      (u) => u.full_name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q)
    );
  }, [eligibleForAdmin, candidateSearch]);

  const filteredSaCandidates = useMemo(() => {
    const q = saCandidateSearch.trim().toLowerCase();
    if (!q) return eligibleForSuperAdmin;
    return eligibleForSuperAdmin.filter(
      (u) => u.full_name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q)
    );
  }, [eligibleForSuperAdmin, saCandidateSearch]);

  const getCoursesForAdmin = (adminId: string) =>
    courseAdmins.filter((ca) => ca.admin_id === adminId);

  // Assign new Admin + optional courses
  const handleAssignNewAdmin = async () => {
    if (!selectedCandidateId) {
      showToast(t('admin.assign.toastSelectAdmin'), 'error');
      return;
    }
    setIsSubmittingAdmin(true);
    try {
      await dataProvider.assignRole(selectedCandidateId, 'admin');
      for (const courseId of newAdminCourseIds) {
        await dataProvider.assignAdminToCourse(courseId, selectedCandidateId);
      }
      showToast(t('admin.assign.toastAssignedAdmin'), 'success');
      setIsAssignAdminModalOpen(false);
      setSelectedCandidateId('');
      setNewAdminCourseIds([]);
      setCandidateSearch('');
      await loadStaffData();
    } catch (err: any) {
      showToast(err.message || t('admin.assign.toastAssignAdminFailed'), 'error');
    } finally {
      setIsSubmittingAdmin(false);
    }
  };

  // Update assigned courses for an existing Admin
  const openEditAdminCoursesModal = (adminProfile: Profile) => {
    setAdminForCoursesModal(adminProfile);
    setEditAdminCourseIds(getCoursesForAdmin(adminProfile.id).map((ca) => ca.course_id));
  };

  const handleSaveAdminCourses = async () => {
    if (!adminForCoursesModal) return;
    setIsSavingAdminCourses(true);
    try {
      const current = getCoursesForAdmin(adminForCoursesModal.id).map((ca) => ca.course_id);
      const toAdd = editAdminCourseIds.filter((id) => !current.includes(id));
      const toRemove = current.filter((id) => !editAdminCourseIds.includes(id));

      for (const cId of toAdd) {
        await dataProvider.assignAdminToCourse(cId, adminForCoursesModal.id);
      }
      for (const cId of toRemove) {
        await dataProvider.unassignAdminFromCourse(cId, adminForCoursesModal.id);
      }

      showToast(t('admin.assign.toastUpdatedCourses', { name: adminForCoursesModal.full_name }), 'success');
      setAdminForCoursesModal(null);
      await loadStaffData();
    } catch (err: any) {
      showToast(err.message || t('admin.assign.toastUpdateCoursesFailed'), 'error');
    } finally {
      setIsSavingAdminCourses(false);
    }
  };

  const handleQuickRemoveAdminCourse = async (courseId: string, adminId: string, courseTitle: string) => {
    if (!confirm(t('admin.assign.confirmUnassignCourse', { title: courseTitle }))) return;
    try {
      await dataProvider.unassignAdminFromCourse(courseId, adminId);
      showToast(t('admin.assign.toastCourseUnassigned'), 'success');
      await loadStaffData();
    } catch (err: any) {
      showToast(err.message || t('admin.assign.toastUnassignFailed'), 'error');
    }
  };

  // Assign new Super Admin (master_admin only)
  const handleAssignNewSuperAdmin = async () => {
    if (!selectedSaCandidateId) {
      showToast(t('admin.assign.toastSelectSuperAdmin'), 'error');
      return;
    }
    setIsSubmittingSa(true);
    try {
      await dataProvider.assignRole(selectedSaCandidateId, 'super_admin');
      showToast(t('admin.assign.toastPromotedSuperAdmin'), 'success');
      setIsAssignSuperAdminModalOpen(false);
      setSelectedSaCandidateId('');
      setSaCandidateSearch('');
      await loadStaffData();
    } catch (err: any) {
      showToast(err.message || t('admin.assign.toastAssignSuperAdminFailed'), 'error');
    } finally {
      setIsSubmittingSa(false);
    }
  };

  // Revoke Admin or Super Admin role
  const handleConfirmRevoke = async () => {
    if (!userToRevoke) return;
    setIsRevoking(true);
    try {
      await dataProvider.revokeRole(userToRevoke.profile.id);
      showToast(
        `Revoked ${userToRevoke.targetType} role for ${userToRevoke.profile.full_name}. Reverted to Student.`,
        'success'
      );
      setUserToRevoke(null);
      await loadStaffData();
    } catch (err: any) {
      showToast(err.message || 'Failed to revoke role.', 'error');
    } finally {
      setIsRevoking(false);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 max-w-7xl mx-auto pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2.5 tracking-tight">
            <ShieldCheck className="w-7 h-7 text-[#1b6b3a] dark:text-emerald-400 shrink-0" />
            <span>{t('admin.assign.title')}</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t('admin.assign.subtitle')}
          </p>
        </div>
      </div>

      {/* Role-Gated Tab Bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => switchTab('instructors')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'instructors'
              ? 'bg-[#1b6b3a] text-white shadow-sm ring-2 ring-[#1b6b3a]/20'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>{t('admin.assign.tabInstructors')}</span>
        </button>

        {canViewAdminsTab && (
          <button
            type="button"
            onClick={() => switchTab('admins')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'admins'
                ? 'bg-[#1b6b3a] text-white shadow-sm ring-2 ring-[#1b6b3a]/20'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            <span>{t('admin.assign.tabAdmins')}</span>
            {adminsList.length > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-black/15 dark:bg-white/15">
                {adminsList.length}
              </span>
            )}
          </button>
        )}

        {canViewSuperAdminsTab && (
          <button
            type="button"
            onClick={() => switchTab('super-admins')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'super-admins'
                ? 'bg-[#1b6b3a] text-white shadow-sm ring-2 ring-[#1b6b3a]/20'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Crown className="w-4 h-4" />
            <span>{t('admin.assign.tabSuperAdmins')}</span>
            {superAdminsList.length > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-black/15 dark:bg-white/15">
                {superAdminsList.length}
              </span>
            )}
          </button>
        )}
      </div>

      {/* TAB 1: INSTRUCTORS (Reuses existing AdminInstructors untouched) */}
      {activeTab === 'instructors' && <AdminInstructors embedded />}

      {/* TAB 2: ADMINS (super_admin & master_admin only) */}
      {activeTab === 'admins' && canViewAdminsTab && (
        <div className="space-y-6">
          {/* Action bar & KPI cards */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('admin.assign.adminsNote')}
            </p>
            <Button
              variant="primary"
              onClick={() => {
                setSelectedCandidateId('');
                setNewAdminCourseIds([]);
                setCandidateSearch('');
                setIsAssignAdminModalOpen(true);
              }}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              {t('admin.assign.assignNewAdminBtn')}
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="p-5 flex flex-col justify-between rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{t('admin.assign.activeAdmins')}</span>
                <ShieldAlert className="w-5 h-5 text-emerald-600" />
              </div>
              <div className="text-3xl font-black text-slate-900 dark:text-white">
                {adminsList.length}
              </div>
              <p className="text-xs text-slate-500">{t('admin.assign.courseScopedAdmins')}</p>
            </Card>

            <Card className="p-5 flex flex-col justify-between rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{t('admin.assign.courseAssignments')}</span>
                <BookOpen className="w-5 h-5 text-emerald-600" />
              </div>
              <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
                {courseAdmins.length}
              </div>
              <p className="text-xs text-emerald-600 dark:text-emerald-400">{t('admin.assign.activeCourseAdminLinks')}</p>
            </Card>

            <Card className="p-5 flex flex-col justify-between rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{t('admin.assign.eligibleUsers')}</span>
                <Users className="w-5 h-5 text-amber-500" />
              </div>
              <div className="text-3xl font-black text-amber-600 dark:text-amber-400">
                {eligibleForAdmin.length}
              </div>
              <p className="text-xs text-amber-600 dark:text-amber-400">{t('admin.assign.studentsInstructorsAvailable')}</p>
            </Card>
          </div>

          {/* Search */}
          <div className="relative max-w-sm w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              value={adminSearch}
              onChange={(e) => setAdminSearch(e.target.value)}
              placeholder={t('admin.assign.searchAdminsPlaceholder')}
              className="pl-10 text-xs"
            />
          </div>

          {/* Admins List */}
          <Card className="overflow-hidden border border-slate-200 dark:border-slate-800 rounded-2xl">
            {isLoadingStaff ? (
              <div className="p-10 text-center text-xs text-slate-500">{t('admin.assign.loadingAdmins')}</div>
            ) : filteredAdmins.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <ShieldAlert className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{t('admin.assign.noAdminsTitle')}</p>
                <p className="text-xs text-slate-500">
                  {t('admin.assign.noAdminsDesc')}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredAdmins.map((adm) => {
                  const assignedLinks = getCoursesForAdmin(adm.id);
                  return (
                    <div
                      key={adm.id}
                      className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-900/50 transition-colors"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-[#1b6b3a]/10 text-[#1b6b3a] dark:bg-emerald-950/60 dark:text-emerald-300 font-black text-sm flex items-center justify-center shrink-0">
                          {(adm.full_name?.charAt(0) || 'A').toUpperCase()}
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                              {adm.full_name || t('role.admin')}
                            </h3>
                            <Badge variant="success">{t('role.admin')}</Badge>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{adm.email}</p>
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {assignedLinks.length === 0 ? (
                              <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                                {t('admin.assign.noCoursesAssignedYet')}
                              </span>
                            ) : (
                              assignedLinks.map((link) => {
                                const cObj = link.course || courses.find((c) => c.id === link.course_id);
                                const cTitle = cObj?.title || t('common.course');
                                return (
                                  <span
                                    key={link.id}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold text-emerald-800 dark:text-emerald-200"
                                  >
                                    <span className="truncate max-w-[180px]">{cTitle}</span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleQuickRemoveAdminCourse(link.course_id, adm.id, cTitle)
                                      }
                                      className="p-0.5 rounded hover:bg-emerald-200/70 dark:hover:bg-emerald-800/70"
                                      title={t('admin.assign.titleUnassignCourse')}
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </span>
                                );
                              })
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEditAdminCoursesModal(adm)}
                          leftIcon={<Layers className="w-3.5 h-3.5" />}
                        >
                          {t('admin.assign.manageCoursesCount', { count: assignedLinks.length })}
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => setUserToRevoke({ profile: adm, targetType: 'Admin' })}
                          leftIcon={<UserX className="w-3.5 h-3.5" />}
                        >
                          {t('admin.assign.revokeRoleBtn')}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* TAB 3: SUPER ADMINS (master_admin only) */}
      {activeTab === 'super-admins' && canViewSuperAdminsTab && (
        <div className="space-y-6">
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Crown className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs space-y-0.5">
                <p className="font-bold text-amber-900 dark:text-amber-200">
                  {t('admin.assign.masterOnlyTitle')}
                </p>
                <p className="text-amber-800/90 dark:text-amber-300/90">
                  {t('admin.assign.masterOnlyDesc')}
                </p>
              </div>
            </div>
            <Button
              variant="primary"
              className="shrink-0"
              onClick={() => {
                setSelectedSaCandidateId('');
                setSaCandidateSearch('');
                setIsAssignSuperAdminModalOpen(true);
              }}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              {t('admin.assign.assignSuperAdminBtn')}
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card className="p-5 flex flex-col justify-between rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{t('admin.assign.activeSuperAdmins')}</span>
                <Crown className="w-5 h-5 text-amber-500" />
              </div>
              <div className="text-3xl font-black text-slate-900 dark:text-white">
                {superAdminsList.length}
              </div>
              <p className="text-xs text-slate-500">{t('admin.assign.fullAccessStaff')}</p>
            </Card>

            <Card className="p-5 flex flex-col justify-between rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{t('admin.assign.eligibleUsers')}</span>
                <Users className="w-5 h-5 text-emerald-600" />
              </div>
              <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
                {eligibleForSuperAdmin.length}
              </div>
              <p className="text-xs text-emerald-600 dark:text-emerald-400">{t('admin.assign.eligibleSaDesc')}</p>
            </Card>
          </div>

          <div className="relative max-w-sm w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              value={superAdminSearch}
              onChange={(e) => setSuperAdminSearch(e.target.value)}
              placeholder={t('admin.assign.searchSaPlaceholder')}
              className="pl-10 text-xs"
            />
          </div>

          <Card className="overflow-hidden border border-slate-200 dark:border-slate-800 rounded-2xl">
            {isLoadingStaff ? (
              <div className="p-10 text-center text-xs text-slate-500">{t('admin.assign.loadingSa')}</div>
            ) : filteredSuperAdmins.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <Crown className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{t('admin.assign.noSaTitle')}</p>
                <p className="text-xs text-slate-500">
                  {t('admin.assign.noSaDesc')}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredSuperAdmins.map((sa) => (
                  <div
                    key={sa.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-900/50 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 font-black text-sm flex items-center justify-center shrink-0">
                        {(sa.full_name?.charAt(0) || 'S').toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {sa.full_name || t('role.super_admin')}
                          </h3>
                          <Badge variant="warning">{t('role.super_admin')}</Badge>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{sa.email}</p>
                      </div>
                    </div>

                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setUserToRevoke({ profile: sa, targetType: 'Super Admin' })}
                      leftIcon={<UserX className="w-3.5 h-3.5" />}
                    >
                      {t('admin.assign.revokeRoleBtn')}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* MODAL 1: Assign New Admin + Initial Courses */}
      <Modal
        isOpen={isAssignAdminModalOpen}
        onClose={() => setIsAssignAdminModalOpen(false)}
        title={t('admin.assign.modalAssignAdminTitle')}
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {t('admin.assign.step1SelectUser')}
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <Input
                value={candidateSearch}
                onChange={(e) => setCandidateSearch(e.target.value)}
                placeholder={t('admin.assign.searchNameEmailPlaceholder')}
                className="pl-9 text-xs"
              />
            </div>
            <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
              {filteredAdminCandidates.length === 0 ? (
                <p className="p-4 text-center text-xs text-slate-500">{t('admin.assign.noEligibleUsers')}</p>
              ) : (
                filteredAdminCandidates.map((u) => {
                  const isSelected = selectedCandidateId === u.id;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => setSelectedCandidateId(u.id)}
                      className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 text-xs transition-colors ${
                        isSelected
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-100'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-900'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-bold truncate">{u.full_name || 'User'}</p>
                        <p className="text-[11px] text-slate-500 truncate">{u.email}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant={u.role === 'instructor' ? 'warning' : 'default'}>
                          {u.role === 'instructor' ? t('role.instructor') : t('role.student')}
                        </Badge>
                        {isSelected && <Check className="w-4 h-4 text-[#1b6b3a]" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {t('admin.assign.step2AssignCourses', { count: newAdminCourseIds.length })}
            </label>
            <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
              {courses.map((course) => {
                const checked = newAdminCourseIds.includes(course.id);
                return (
                  <label
                    key={course.id}
                    className="flex items-center gap-3 px-3.5 py-2.5 text-xs cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setNewAdminCourseIds((prev) =>
                          checked ? prev.filter((id) => id !== course.id) : [...prev, course.id]
                        )
                      }
                      className="rounded border-slate-300 text-[#1b6b3a] focus:ring-[#1b6b3a]"
                    />
                    <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {course.title}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button variant="outline" size="sm" onClick={() => setIsAssignAdminModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!selectedCandidateId || isSubmittingAdmin}
              onClick={handleAssignNewAdmin}
            >
              {isSubmittingAdmin ? t('admin.assign.assigning') : t('admin.assign.confirmAssignAdminBtn')}
            </Button>
          </div>
        </div>
      </Modal>

      {/* MODAL 2: Manage Courses for Existing Admin */}
      <Modal
        isOpen={Boolean(adminForCoursesModal)}
        onClose={() => setAdminForCoursesModal(null)}
        title={t('admin.assign.modalManageAdminTitle', { name: adminForCoursesModal?.full_name || t('role.admin') })}
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t('admin.assign.modalManageAdminDesc')}
          </p>
          <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
            {courses.map((course) => {
              const checked = editAdminCourseIds.includes(course.id);
              return (
                <label
                  key={course.id}
                  className="flex items-center gap-3 px-3.5 py-2.5 text-xs cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setEditAdminCourseIds((prev) =>
                        checked ? prev.filter((id) => id !== course.id) : [...prev, course.id]
                      )
                    }
                    className="rounded border-slate-300 text-[#1b6b3a] focus:ring-[#1b6b3a]"
                  />
                  <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {course.title}
                  </span>
                </label>
              );
            })}
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button variant="outline" size="sm" onClick={() => setAdminForCoursesModal(null)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={isSavingAdminCourses}
              onClick={handleSaveAdminCourses}
            >
              {isSavingAdminCourses ? t('admin.assign.saving') : t('admin.assign.saveCourseAssignmentsBtn')}
            </Button>
          </div>
        </div>
      </Modal>

      {/* MODAL 3: Assign Super Admin (master_admin only) */}
      <Modal
        isOpen={isAssignSuperAdminModalOpen}
        onClose={() => setIsAssignSuperAdminModalOpen(false)}
        title={t('admin.assign.modalAssignSaTitle')}
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t('admin.assign.modalAssignSaDesc')}
          </p>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <Input
              value={saCandidateSearch}
              onChange={(e) => setSaCandidateSearch(e.target.value)}
              placeholder={t('admin.assign.searchNameEmailPlaceholder')}
              className="pl-9 text-xs"
            />
          </div>
          <div className="max-h-60 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
            {filteredSaCandidates.length === 0 ? (
              <p className="p-4 text-center text-xs text-slate-500">{t('admin.assign.noEligibleUsers')}</p>
            ) : (
              filteredSaCandidates.map((u) => {
                const isSelected = selectedSaCandidateId === u.id;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => setSelectedSaCandidateId(u.id)}
                    className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 text-xs transition-colors ${
                      isSelected
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-100'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-900'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-bold truncate">{u.full_name || 'User'}</p>
                      <p className="text-[11px] text-slate-500 truncate">{u.email}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge
                        variant={
                          u.role === 'admin' ? 'success' : u.role === 'instructor' ? 'warning' : 'default'
                        }
                      >
                        {u.role === 'admin'
                          ? t('role.admin')
                          : u.role === 'instructor'
                          ? t('role.instructor')
                          : t('role.student')}
                      </Badge>
                      {isSelected && <Check className="w-4 h-4 text-[#1b6b3a]" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button variant="outline" size="sm" onClick={() => setIsAssignSuperAdminModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!selectedSaCandidateId || isSubmittingSa}
              onClick={handleAssignNewSuperAdmin}
            >
              {isSubmittingSa ? t('admin.assign.assigning') : t('admin.assign.confirmSaBtn')}
            </Button>
          </div>
        </div>
      </Modal>

      {/* MODAL 4: Confirm Revoke Admin / Super Admin */}
      <Modal
        isOpen={Boolean(userToRevoke)}
        onClose={() => setUserToRevoke(null)}
        title={t('admin.assign.modalRevokeTitle', {
          role: userToRevoke?.targetType === 'Super Admin' ? t('role.super_admin') : userToRevoke?.targetType ? t('role.admin') : '',
        })}
      >
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs text-rose-900 dark:text-rose-200 space-y-1">
              <p className="font-bold">
                {t('admin.assign.confirmRevokeQ', {
                  role: userToRevoke?.targetType === 'Super Admin' ? t('role.super_admin') : t('role.admin'),
                })}
              </p>
              <p className="text-rose-700 dark:text-rose-300">
                {t('admin.assign.confirmRevokeDesc', { name: userToRevoke?.profile.full_name || '' })}
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button variant="outline" size="sm" onClick={() => setUserToRevoke(null)}>
              {t('common.cancel')}
            </Button>
            <Button variant="danger" size="sm" disabled={isRevoking} onClick={handleConfirmRevoke}>
              {isRevoking ? t('admin.assign.revoking') : t('admin.assign.confirmRevokeBtn')}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
