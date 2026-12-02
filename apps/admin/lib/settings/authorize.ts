/**
 * Server-side authorization for settings mutations.
 *
 * Delegates to the centralized RBAC in `lib/permissions/server.ts`. Every
 * mutating server action re-checks the caller on the server; the client
 * never decides whether a write is allowed.
 */

import { cache } from 'react'
import {
  getCaller as getAuthCaller,
  requirePermission,
  requireWorkspaceAccess as requireWorkspaceAccessBase,
  type Permission,
  type Workspace,
} from '@/lib/permissions/server'

export type Caller = {
  userId: string
  email: string
  role: string | null
}

/** The signed-in caller and their roles. Cached per request. */
export const getSettingsCaller = cache(async (): Promise<Caller | null> => {
  const caller = await getAuthCaller()
  if (!caller) return null
  return {
    userId: caller.userId,
    email: caller.email,
    role: caller.studioRole ?? caller.storeRole ?? null,
  }
})

export const getCaller = getSettingsCaller

export type AdminCheck =
  | { status: 'ok'; caller: Caller & { role: string } }
  | { status: 'error'; error: string }

/** Guard access to a workspace. */
export async function requireWorkspaceAccess(workspace: Workspace) {
  return requireWorkspaceAccessBase(workspace)
}

/** Guard a studio settings write. */
export async function requireStudioSettings(): Promise<AdminCheck> {
  const result = await requirePermission('studio.settings.write', 'studio')
  if ('error' in result) return { status: 'error', error: result.error }
  return {
    status: 'ok',
    caller: {
      userId: result.caller.userId,
      email: result.caller.email,
      role: result.caller.studioRole ?? 'staff',
    },
  }
}

/** Guard a store settings write. */
export async function requireStoreSettings(): Promise<AdminCheck> {
  const result = await requirePermission('store.settings.write', 'store')
  if ('error' in result) return { status: 'error', error: result.error }
  return {
    status: 'ok',
    caller: {
      userId: result.caller.userId,
      email: result.caller.email,
      role: result.caller.storeRole ?? 'staff',
    },
  }
}

/** Guard a settings write in a workspace. */
export async function requireSettings(
  workspace: Workspace
): Promise<AdminCheck> {
  return workspace === 'store' ? requireStoreSettings() : requireStudioSettings()
}

/** Guard a system-admin operation. */
export async function requireSystemAdmin(): Promise<AdminCheck> {
  const result = await requirePermission('system.admin', 'studio')
  if ('error' in result) return { status: 'error', error: result.error }
  return {
    status: 'ok',
    caller: {
      userId: result.caller.userId,
      email: result.caller.email,
      role: result.caller.studioRole ?? 'owner',
    },
  }
}

export function canEditSettings(
  role: string | null | undefined
): role is 'owner' | 'manager' {
  return role === 'owner' || role === 'manager'
}

export type { Permission, Workspace }
