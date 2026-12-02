/**
 * Client-side, permission-aware UI helpers.
 *
 * The caller's role is passed down from the server (Server Component ->
 * client component). This mirror of `config/permissions` lets client
 * components hide/show UI without a round trip. It is NEVER used to
 * authorize writes — every mutation is re-checked on the server.
 */

import {
  getRolePermissions,
  hasPermission,
  hasWorkspaceAccess,
  normalizeRole,
  type Permission,
  type Role,
  type Workspace,
} from '@/config/permissions'

export function usePermissions(role: Role | null) {
  return {
    role,
    hasPermission: (permission: Permission) =>
      Boolean(role) && role !== null && hasPermission(role, permission),
    hasWorkspaceAccess: (workspace: Workspace) =>
      Boolean(role) && role !== null && hasWorkspaceAccess(role, workspace),
    getRolePermissions: (r: Role) => getRolePermissions(r),
    normalizeRole,
  }
}

export function useRoleLabel(role: Role | null) {
  const labels: Record<Role, string> = {
    owner: 'Owner',
    manager: 'Manager',
    staff: 'Staff',
  }
  return role ? labels[role] : 'No role'
}

export function can(permission: Permission, role: Role | null) {
  return Boolean(role) && role !== null && hasPermission(role, permission)
}
