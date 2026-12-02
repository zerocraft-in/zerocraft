/**
 * Server-side RBAC.
 *
 * All checks run against the database (profiles + store_members), never
 * against client-supplied data. Import from Server Components, Server
 * Actions and Route Handlers only.
 */

import { cache } from 'react'
import { createServerSupabaseClient } from '@zerocraft/auth-core'
import { createCommerceAdminClient } from '@zerocraft/database/commerce'
import {
  getRolePermissions,
  hasPermission,
  hasWorkspaceAccess,
  normalizeRole,
  type Permission,
  type Role,
  type Workspace,
} from '@/config/permissions'

export type Caller = {
  userId: string
  email: string
  studioRole: Role | null
  storeRole: Role | null
}

export type PermissionCheck =
  | {
      ok: true
      caller: Caller
      permissions: { studio: Permission[]; store: Permission[] }
    }
  | { ok: false; error: string }

const PLATFORM_ADMIN_EMAIL = process.env.PLATFORM_ADMIN_EMAIL

/** The signed-in caller and their resolved workspace roles. Cached per request. */
export const getCaller = cache(async (): Promise<Caller | null> => {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()
  if (error || !user) return null

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, email, role')
    .eq('id', user.id)
    .maybeSingle()

  let storeRole: string | null = null
  try {
    const commerce = createCommerceAdminClient()
    const { data: member } = await commerce
      .from('store_members')
      .select('role')
      .eq('auth_user_id', user.id)
      .maybeSingle()
    storeRole = member?.role ?? null
  } catch {
    // Commerce client may be unconfigured; treat as no store membership.
  }

  const isFirstOwner =
    Boolean(PLATFORM_ADMIN_EMAIL) && user.email === PLATFORM_ADMIN_EMAIL

  return {
    userId: user.id,
    email: user.email ?? '',
    studioRole: isFirstOwner ? 'owner' : (profile?.role ? normalizeRole(profile.role) : null),
    storeRole: storeRole ? normalizeRole(storeRole) : null,
  }
})

/** Permissions granted to the caller in each workspace. */
export async function getUserPermissions(): Promise<{
  studio: Permission[]
  store: Permission[]
  studioRole: Role | null
  storeRole: Role | null
} | null> {
  const caller = await getCaller()
  if (!caller) return null
  return {
    studio: caller.studioRole ? getRolePermissions(caller.studioRole) : [],
    store: caller.storeRole ? getRolePermissions(caller.storeRole) : [],
    studioRole: caller.studioRole,
    storeRole: caller.storeRole,
  }
}

function permissionsOf(caller: Caller, workspace: Workspace): Permission[] {
  const role = workspace === 'studio' ? caller.studioRole : caller.storeRole
  return role ? getRolePermissions(role) : []
}

function check(
  caller: Caller | null,
  workspace: Workspace,
  permission?: Permission
): PermissionCheck {
  if (!caller) {
    return { ok: false, error: 'Your session has expired. Sign in again.' }
  }
  const role = workspace === 'studio' ? caller.studioRole : caller.storeRole
  if (!role) {
    return {
      ok: false,
      error: `You do not have access to the ${workspace} workspace.`,
    }
  }
  if (!hasWorkspaceAccess(role, workspace)) {
    return { ok: false, error: `No access to the ${workspace} workspace.` }
  }
  if (permission && !hasPermission(role, permission)) {
    return {
      ok: false,
      error: `You do not have permission to ${permission} in the ${workspace} workspace.`,
    }
  }
  return {
    ok: true,
    caller,
    permissions: {
      studio: permissionsOf(caller, 'studio'),
      store: permissionsOf(caller, 'store'),
    },
  }
}

/** Require a permission in a workspace. Returns a discriminated result. */
export async function requirePermission(
  permission: Permission,
  workspace: Workspace
): Promise<PermissionCheck> {
  const caller = await getCaller()
  return check(caller, workspace, permission)
}

/** Require access to a workspace (any membership). */
export async function requireWorkspaceAccess(
  workspace: Workspace
): Promise<PermissionCheck> {
  const caller = await getCaller()
  return check(caller, workspace)
}

/** Require a permission; throws on failure (Server Components / Route Handlers). */
export async function requirePermissionOrThrow(
  permission: Permission,
  workspace: Workspace
): Promise<Caller> {
  const result = await requirePermission(permission, workspace)
  if ('error' in result) throw new Error(result.error)
  return result.caller
}

export type { Role, Workspace, Permission }
export { getRolePermissions, hasPermission, hasWorkspaceAccess, normalizeRole }
