/**
 * Centralized role-based access control for Zerocraft Admin.
 *
 * Canonical roles: owner, manager, staff. Legacy database roles
 * (owner, admin, editor, viewer) are normalized to these via
 * `normalizeRole`.
 *
 * Permissions are additive: a role grants the union of its own permissions
 * and every permission of roles below it in the hierarchy.
 */

type Role = 'owner' | 'manager' | 'staff'

type Permission =
  | 'studio.settings.read'
  | 'studio.settings.write'
  | 'studio.members.write'
  | 'studio.blog.write'
  | 'studio.clients.write'
  | 'studio.invoices.write'
  | 'store.settings.read'
  | 'store.settings.write'
  | 'store.products.read'
  | 'store.products.write'
  | 'store.orders.read'
  | 'store.orders.write'
  | 'store.inventory.read'
  | 'store.inventory.write'
  | 'store.customers.read'
  | 'store.customers.write'
  | 'pos.write'
  | 'reports.read'
  | 'users.write'
  | 'system.admin'

type Workspace = 'studio' | 'store'

/** Hierarchy: higher index inherits all permissions of lower indexes. */
const roleRank: Record<Role, number> = {
  owner: 2,
  manager: 1,
  staff: 0,
}

/** Permissions granted directly to each role (not inherited). */
const directPermissions: Record<Role, Permission[]> = {
  staff: [
    'store.products.read',
    'store.orders.read',
    'store.orders.write',
    'store.customers.read',
    'pos.write',
  ],
  manager: [
    'studio.settings.read',
    'studio.members.write',
    'studio.blog.write',
    'studio.clients.write',
    'studio.invoices.write',
    'store.settings.read',
    'store.products.read',
    'store.products.write',
    'store.orders.read',
    'store.orders.write',
    'store.inventory.read',
    'store.inventory.write',
    'store.customers.read',
    'store.customers.write',
    'reports.read',
  ],
  owner: [
    'studio.settings.write',
    'store.settings.write',
    'users.write',
    'system.admin',
  ],
}

/** All permissions, in a deterministic order. */
const allPermissions: Permission[] = [
  'studio.settings.read',
  'studio.settings.write',
  'studio.members.write',
  'studio.blog.write',
  'studio.clients.write',
  'studio.invoices.write',
  'store.settings.read',
  'store.settings.write',
  'store.products.read',
  'store.products.write',
  'store.orders.read',
  'store.orders.write',
  'store.inventory.read',
  'store.inventory.write',
  'store.customers.read',
  'store.customers.write',
  'pos.write',
  'reports.read',
  'users.write',
  'system.admin',
]

/** Map a legacy database role to a canonical role. */
function normalizeRole(dbRole: string | null | undefined): Role {
  switch (dbRole) {
    case 'owner':
      return 'owner'
    case 'admin':
    case 'editor':
      return 'manager'
    case 'viewer':
    default:
      return 'staff'
  }
}

function permissionsFor(role: Role): Permission[] {
  const out = new Set<Permission>()
  for (const [r, rank] of Object.entries(roleRank)) {
    if (roleRank[role] >= rank) {
      for (const p of directPermissions[r as Role]) out.add(p)
    }
  }
  return [...out]
}

/** Every permission granted to a role (including inherited). */
function getRolePermissions(role: Role): Permission[] {
  return permissionsFor(role)
}

/** Does a role hold a permission? */
function hasPermission(role: Role, permission: Permission): boolean {
  return permissionsFor(role).includes(permission)
}

/**
 * Does a role have access to a workspace at all?
 *
 * Every canonical role can access both workspaces in principle; granular
 * access is determined by workspace membership (profiles / workspace_members /
 * store_members) at the call site. This function only checks whether the
 * role itself is allowed to enter the workspace — it does NOT check whether
 * the user is a member of that workspace. Use `requireWorkspaceAccess` or
 * `hasWorkspaceMembership` for the membership check.
 */
function hasWorkspaceAccess(role: Role, workspace: Workspace): boolean {
  // All canonical roles can access both workspaces. Workspace membership is
  // enforced separately via workspace_members (studio) and store_members
  // (commerce) tables.
  return true
}

export type { Role, Workspace, Permission }
export { getRolePermissions, hasPermission, hasWorkspaceAccess, normalizeRole, allPermissions }
