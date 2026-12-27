import React, { useEffect, useState } from 'react';
import { Shield, CheckCircle2, ArrowDown, Layers, Lock, AlertTriangle, RefreshCw } from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { dataProvider } from '../../lib/dataProvider';
import { usePermissions, getRoleDisplayLabel } from '../../context/PermissionsContext';
import { useLanguage } from '../../context/LanguageContext';
import { getLocalizedRoleLabel } from '../../lib/localization';
import {
  DEFAULT_ROLE_PERMISSIONS,
  RoleHierarchyNode,
  RolePermissionEntry,
  buildRoleHierarchySummary,
  formatPermissionLabel,
} from '../../lib/rbacHierarchy';
import { UserRole } from '../../types/database';

function roleBadgeClass(role: UserRole): string {
  switch (role) {
    case 'master_admin':
      return 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300 border-purple-200 dark:border-purple-800';
    case 'super_admin':
      return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800';
    case 'admin':
      return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
    case 'admin_assistant':
      return 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/40 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800';
    case 'instructor':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 border-blue-200 dark:border-blue-800';
    case 'student':
    default:
      return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700';
  }
}

export const RoleHierarchyPanel: React.FC = () => {
  const { role: currentRole, permissions: currentSessionPermissions } = usePermissions();
  const { t } = useLanguage();
  const [roleRows, setRoleRows] = useState<RolePermissionEntry[]>([...DEFAULT_ROLE_PERMISSIONS]);
  const [dataSource, setDataSource] = useState<'database' | 'fallback'>('fallback');
  const [loading, setLoading] = useState<boolean>(true);
  const [showInherited, setShowInherited] = useState<Record<string, boolean>>({});

  const loadRolePermissions = async () => {
    setLoading(true);
    try {
      const result = await dataProvider.getRolePermissions();
      if (result.rows.length > 0) {
        setRoleRows(result.rows);
        setDataSource(result.source);
      } else {
        setRoleRows([...DEFAULT_ROLE_PERMISSIONS]);
        setDataSource('fallback');
      }
    } catch {
      setRoleRows([...DEFAULT_ROLE_PERMISSIONS]);
      setDataSource('fallback');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRolePermissions();
  }, []);

  const nodes: RoleHierarchyNode[] = buildRoleHierarchySummary(roleRows, currentRole);

  const toggleInherited = (role: UserRole) => {
    setShowInherited((prev) => ({ ...prev, [role]: !prev[role] }));
  };

  return (
    <Card wavy className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-brand-600" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {t('admin.rbac.title')}
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t('admin.rbac.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={dataSource === 'database' ? 'success' : 'warning'}>
            {loading ? t('admin.rbac.loading') : dataSource === 'database' ? t('admin.rbac.synced') : t('admin.rbac.default')}
          </Badge>
          <Badge variant="brand">{t('admin.rbac.yourRole', { role: getLocalizedRoleLabel(currentRole, t) })}</Badge>
          <button
            type="button"
            onClick={() => void loadRolePermissions()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
            title={t('admin.rbac.refresh')}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            {t('admin.rbac.refresh')}
          </button>
        </div>
      </div>

      {/* Hierarchy Chain Strip */}
      <div className="flex flex-wrap items-center gap-1.5 p-3 rounded-xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 text-xs">
        <span className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px] mr-1 flex items-center gap-1">
          <Layers className="w-3.5 h-3.5 text-brand-600" /> {t('admin.rbac.chain')}
        </span>
        {nodes.map((node, index) => (
          <React.Fragment key={node.role}>
            <span
              className={`px-2 py-0.5 rounded-md border font-bold text-[11px] ${roleBadgeClass(node.role)} ${
                node.isCurrentUserRole ? 'ring-2 ring-brand-500 ring-offset-1 dark:ring-offset-slate-900' : ''
              }`}
            >
              L{node.level} {getLocalizedRoleLabel(node.role, t)}
            </span>
            {index < nodes.length - 1 && (
              <span className="text-slate-400 font-bold" aria-hidden="true">
                &gt;
              </span>
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Role Cards */}
      <div className="space-y-2.5">
        {nodes.map((node, idx) => {
          const isInheritedExpanded = Boolean(showInherited[node.role]);
          return (
            <div key={node.role} className="space-y-2">
              <div
                className={`p-4 rounded-xl border transition-colors ${
                  node.isCurrentUserRole
                    ? 'border-brand-500 bg-brand-50/40 dark:bg-brand-950/20 dark:border-brand-600'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-black">
                      L{node.level}
                    </span>
                    <span className={`px-2 py-0.5 rounded-md border text-xs font-bold ${roleBadgeClass(node.role)}`}>
                      {getLocalizedRoleLabel(node.role, t)}
                    </span>
                    <code className="text-[11px] font-mono text-slate-400">{node.role}</code>
                    {node.isCurrentUserRole && <Badge variant="brand">{t('admin.rbac.yourSession')}</Badge>}
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>
                      {t('admin.rbac.direct')} <strong className="text-slate-700 dark:text-slate-200">{node.directPermissions.length}</strong>
                    </span>
                    <span>•</span>
                    <span>
                      {t('admin.rbac.effective')} <strong className="text-slate-700 dark:text-slate-200">{node.allPermissions.length}</strong>
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 mb-1.5">{node.scopeSummary}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-2.5 flex items-center gap-1.5">
                  <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                  <span>{node.sidebarNote}</span>
                </p>

                {/* Direct Permissions */}
                <div className="flex flex-wrap gap-1.5">
                  {node.directPermissions.map((item) => (
                    <span
                      key={`${node.role}-${item.permission}`}
                      title={item.description || item.permission}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                    >
                      <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                      <span>{formatPermissionLabel(item.permission)}</span>
                      <span className="text-[10px] font-mono text-slate-400">({item.permission})</span>
                    </span>
                  ))}
                </div>

                {/* Inherited Permissions Toggle */}
                {node.inheritedPermissions.length > 0 && (
                  <div className="mt-2.5 pt-2 border-t border-slate-200/70 dark:border-slate-700/60">
                    <button
                      type="button"
                      onClick={() => toggleInherited(node.role)}
                      className="text-[11px] font-semibold text-brand-700 dark:text-brand-400 hover:underline"
                    >
                      {isInheritedExpanded
                        ? t('admin.rbac.hideInherited', { count: node.inheritedPermissions.length })
                        : t('admin.rbac.showInherited', { count: node.inheritedPermissions.length })}
                    </button>

                    {isInheritedExpanded && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {node.inheritedPermissions.map((item) => (
                          <span
                            key={`${node.role}-inh-${item.permission}`}
                            title={`Inherited from ${getRoleDisplayLabel(item.grantedBy)}: ${item.description || item.permission}`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                          >
                            <span>{formatPermissionLabel(item.permission)}</span>
                            <span className="text-[10px] font-mono text-slate-400">
                              via {getRoleDisplayLabel(item.grantedBy)}
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {node.canManageRoles.length > 0 && (
                  <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                    {t('admin.rbac.canManage')}{' '}
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {node.canManageRoles.map((r) => getLocalizedRoleLabel(r, t)).join(', ')}
                    </span>
                  </div>
                )}
              </div>

              {idx < nodes.length - 1 && (
                <div className="flex justify-center text-slate-300 dark:text-slate-600" aria-hidden="true">
                  <ArrowDown className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Current Session Permissions */}
      {currentSessionPermissions.length > 0 && (
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
            {t('admin.rbac.yourPermissions', { count: currentSessionPermissions.length })}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {currentSessionPermissions.map((perm) => (
              <span
                key={perm}
                className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-mono"
              >
                {perm}
              </span>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
};
