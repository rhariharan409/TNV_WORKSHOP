import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  RBAC_HIERARCHY_LEVELS,
  DEFAULT_ROLE_PERMISSIONS,
  buildRoleHierarchySummary,
} from '../src/lib/rbacHierarchy.ts';

describe('RBAC Role Hierarchy Summary', () => {
  it('orders all 6 roles strictly from Master Admin (6) down to Student (1)', () => {
    const summary = buildRoleHierarchySummary(DEFAULT_ROLE_PERMISSIONS, 'admin');
    assert.deepEqual(
      summary.map((node) => [node.role, node.level]),
      [
        ['master_admin', 6],
        ['super_admin', 5],
        ['admin', 4],
        ['admin_assistant', 3],
        ['instructor', 2],
        ['student', 1],
      ]
    );
    assert.equal(RBAC_HIERARCHY_LEVELS.length, 6);
    assert.equal(summary.find((n) => n.role === 'admin')?.isCurrentUserRole, true);
    assert.equal(summary.find((n) => n.role === 'master_admin')?.isCurrentUserRole, false);
  });

  it('computes direct vs inherited permissions accurately across the hierarchy', () => {
    const summary = buildRoleHierarchySummary(DEFAULT_ROLE_PERMISSIONS);
    const byRole = new Map(summary.map((node) => [node.role, node]));

    const student = byRole.get('student')!;
    assert.equal(student.inheritedPermissions.length, 0);
    assert.ok(student.directPermissions.some((p) => p.permission === 'view_available_courses'));

    const assistant = byRole.get('admin_assistant')!;
    assert.ok(assistant.directPermissions.some((p) => p.permission === 'edit_course_content'));
    assert.ok(assistant.inheritedPermissions.some((p) => p.permission === 'enrollments.view' && p.grantedBy === 'instructor'));

    const admin = byRole.get('admin')!;
    assert.ok(admin.directPermissions.some((p) => p.permission === 'enrollments.approve'));
    assert.ok(admin.inheritedPermissions.some((p) => p.permission === 'view_assigned_courses'));

    const master = byRole.get('master_admin')!;
    assert.ok(master.directPermissions.some((p) => p.permission === 'manage_platform_settings'));
    assert.ok(master.inheritedPermissions.some((p) => p.permission === 'create_subadmins' && p.grantedBy === 'super_admin'));
    assert.ok(master.allPermissions.length >= 20);
  });

  it('uses DB rows when provided and falls back cleanly when empty', () => {
    const fallbackSummary = buildRoleHierarchySummary([]);
    assert.equal(fallbackSummary.length, 6);
    assert.ok(fallbackSummary[0].directPermissions.length > 0);

    const customRows = [
      { role: 'student' as const, permission: 'custom_student_perm', description: 'Custom student permission' },
      { role: 'super_admin' as const, permission: 'custom_super_perm', description: 'Custom super permission' },
    ];
    const customSummary = buildRoleHierarchySummary(customRows);
    const master = customSummary.find((n) => n.role === 'master_admin')!;
    assert.equal(master.directPermissions.length, 0);
    assert.deepEqual(
      master.inheritedPermissions.map((p) => p.permission),
      ['custom_student_perm', 'custom_super_perm']
    );
  });
});
