'use server'

/**
 * Server actions for member management and warehouses.
 *
 * Members are real auth users: adding one creates a sign-in account, changing
 * a role writes to the profiles table, and removing one deletes the account
 * so access ends immediately.
 */

import { revalidatePath } from 'next/cache'
import { createPlatformAdminClient } from '@zerocraft/database/platform'
import { createCommerceAdminClient } from '@zerocraft/database/commerce'
import { createAuthAdminClient } from '../auth/admin-client'
import { auditLog } from '../audit-log'
import { requireStoreSettings, requireStudioSettings } from './authorize'
import { collect, readBool, readEnum, readString } from './validate'
import type { CollectResult } from './validate'
import { ROLE_VALUES } from './options'
import type { ActionState } from './types'

const ROLES = ROLE_VALUES

function messageFrom(error: unknown, fallback: string) {
  if (error && typeof error === 'object' && 'message' in error) {
    const detail = String((error as { message: unknown }).message)
    if (detail) return detail
  }
  return fallback
}

// ---------------------------------------------------------------- helpers --

/** Resolve the studio workspace ID on the server. Never trust client input. */
async function getStudioWorkspaceId(): Promise<string | null> {
  const platform = createPlatformAdminClient()
  const { data } = await platform.from('workspaces').select('id').eq('slug', 'studio').maybeSingle()
  return data?.id ?? null
}

/** Verify the caller is a member of a specific store. Returns the store
 * and caller's role, or null if not a member. Never selects an arbitrary
 * membership — the store_id must be supplied and verified.
 */
export async function verifyCallerStoreMembership(
  callerUserId: string,
  storeId: string
): Promise<{ storeId: string; callerRole: string | null } | null> {
  const commerce = createCommerceAdminClient()
  const { data } = await commerce
    .from('store_members')
    .select('store_id, role')
    .eq('auth_user_id', callerUserId)
    .eq('store_id', storeId)
    .maybeSingle()
  return data ? { storeId: data.store_id, callerRole: data.role ?? null } : null
}

/** Verify the caller is a member of a specific workspace. Returns the workspace
 * and caller's role, or null if not a member. Never selects an arbitrary
 * membership — the workspace_id must be supplied and verified.
 */
export async function verifyCallerWorkspaceMembership(
  callerUserId: string,
  workspaceId: string
): Promise<{ workspaceId: string; callerRole: string | null } | null> {
  const platform = createPlatformAdminClient()
  const { data } = await platform
    .from('workspace_members')
    .select('workspace_id, role')
    .eq('profile_id', callerUserId)
    .eq('workspace_id', workspaceId)
    .maybeSingle()
  return data ? { workspaceId: data.workspace_id, callerRole: data.role ?? null } : null
}

/** Count owners in a specific store. */
async function countStoreOwners(storeId: string): Promise<number> {
  const commerce = createCommerceAdminClient()
  const { count } = await commerce
    .from('store_members')
    .select('id', { count: 'exact', head: true })
    .eq('store_id', storeId)
    .eq('role', 'owner')
  return count ?? 0
}

/** Fetch a store member by id, scoped to a specific verified store.
 *
 * @param callerStore - Already-verified caller store membership (from
 *   verifyCallerStoreMembership). Avoids re-verifying membership.
 */
async function getStoreMemberInCallerStore(
  memberId: string,
  storeId: string,
  callerStore: { storeId: string; callerRole: string | null }
): Promise<{ storeId: string; member: { id: string; store_id: string; role: string; auth_user_id: string | null } | null }> {
  if (!callerStore) return { storeId, member: null }

  const commerce = createCommerceAdminClient()
  const { data } = await commerce
    .from('store_members')
    .select('id, store_id, role, auth_user_id')
    .eq('id', memberId)
    .eq('store_id', storeId)
    .maybeSingle()

  return { storeId, member: data ?? null }
}

/** Fetch a studio workspace member by profile id, scoped to a specific verified workspace. */
async function getStudioMemberInCallerWorkspace(
  profileId: string,
  workspaceId: string,
  callerWorkspace: { workspaceId: string; callerRole: string | null }
): Promise<{ workspaceId: string; member: { id: string; profile_id: string; role: string; workspace_id: string } | null }> {
  if (!callerWorkspace) return { workspaceId, member: null }

  const platform = createPlatformAdminClient()
  const { data } = await platform
    .from('workspace_members')
    .select('id, profile_id, role, workspace_id')
    .eq('profile_id', profileId)
    .eq('workspace_id', workspaceId)
    .maybeSingle()

  return { workspaceId, member: data ?? null }
}

/** Guards the last studio owner from being demoted or removed. Scoped to studio workspace_members. */
async function isLastStudioOwner(userId: string): Promise<boolean> {
  const studioWorkspaceId = await getStudioWorkspaceId()
  if (!studioWorkspaceId) return false

  const platform = createPlatformAdminClient()
  const { count } = await platform
    .from('workspace_members')
    .select('id', { count: 'exact', head: true })
    .eq('workspace_id', studioWorkspaceId)
    .eq('role', 'owner')

  if ((count ?? 0) > 1) return false

  const { data } = await platform
    .from('workspace_members')
    .select('role')
    .eq('workspace_id', studioWorkspaceId)
    .eq('profile_id', userId)
    .maybeSingle()

  return data?.role === 'owner'
}

/** Verify the target user is a studio workspace member. */
async function isStudioMember(userId: string): Promise<boolean> {
  const studioWorkspaceId = await getStudioWorkspaceId()
  if (!studioWorkspaceId) return false

  const platform = createPlatformAdminClient()
  const { data } = await platform
    .from('workspace_members')
    .select('id')
    .eq('workspace_id', studioWorkspaceId)
    .eq('profile_id', userId)
    .maybeSingle()

  return Boolean(data)
}

// -------------------------------------------------------- studio members --

export async function inviteStudioMemberAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await requireStudioSettings()
  if (auth.status === 'error') return { status: 'error', message: auth.error }

  const result = collect<{ email: string; fullName: string; role: (typeof ROLES)[number] }>({
    email: readString(formData, 'email', {
      label: 'Email address',
      required: true,
      email: true,
      max: 160,
    }),
    fullName: readString(formData, 'fullName', { label: 'Full name', max: 120 }),
    role: readEnum(formData, 'role', ROLES, 'Role'),
  })

  if (result.status === 'error') {
    return {
      status: 'error',
      message: 'Please fix the highlighted fields.',
      fieldErrors: result.fieldErrors,
    }
  }

  const email = result.values.email.toLowerCase()

  try {
    const platform = createPlatformAdminClient()
    const { data: existing } = await platform
      .from('profiles')
      .select('id')
      .eq('email', email)
      .maybeSingle()

    if (existing) {
      return { status: 'error', message: 'That email is already a member of the workspace.' }
    }

    const admin = createAuthAdminClient()
    const { data, error } = await admin.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: { full_name: result.values.fullName },
    })

    if (error || !data.user) {
      return { status: 'error', message: messageFrom(error, 'Could not create the account.') }
    }

    // The signup trigger creates the profile; set the requested role on it.
    const { error: roleError } = await platform
      .from('profiles')
      .update({ role: result.values.role })
      .eq('id', data.user.id)

    if (roleError) {
      return { status: 'error', message: messageFrom(roleError, 'Could not set the role.') }
    }

    void auditLog({
      workspaceId: null,
      actorId: auth.caller.userId,
      actorEmail: auth.caller.email,
      action: 'studio.member.invite',
      targetType: 'member',
      targetId: data.user.id,
      metadata: { email, role: result.values.role },
    })
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not add the member.') }
  }

  revalidatePath('/settings/studio/members')
  return {
    status: 'success',
    message: `${email} can now sign in with a one-time code sent to their inbox.`,
  }
}

export async function updateStudioMemberRoleAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await requireStudioSettings()
  if (auth.status === 'error') return { status: 'error', message: auth.error }

  const userId = readString(formData, 'userId', { label: 'Member', required: true, max: 64 })
  const role = readEnum(formData, 'role', ROLES, 'Role')
  const workspaceId = readString(formData, 'workspaceId', { label: 'Workspace', required: true, max: 64 })

  if (userId.status === 'error') return { status: 'error', message: userId.error }
  if (role.status === 'error') return { status: 'error', message: role.error }
  if (workspaceId.status === 'error') return { status: 'error', message: workspaceId.error }

  // Verify the caller is a member of the target workspace.
  const callerWorkspace = await verifyCallerWorkspaceMembership(auth.caller.userId, workspaceId.value)
  if (!callerWorkspace) {
    return { status: 'error', message: 'You are not a member of that workspace.' }
  }

  // Fetch the target member, scoped to the verified workspace.
  const { member } = await getStudioMemberInCallerWorkspace(userId.value, workspaceId.value, callerWorkspace)
  if (!member) {
    return { status: 'error', message: 'Member not found in this workspace.' }
  }

  // Prevent self-demotion from owner.
  if (member.profile_id === auth.caller.userId && role.value !== 'owner' && member.role === 'owner') {
    return { status: 'error', message: 'You cannot remove your own owner access.' }
  }

  // Use the atomic, last-owner-protected RPC function. All authorization,
  // target validation, and last-owner checks happen inside a single
  // transaction with advisory locking — no TOCTOU race is possible.
  try {
    const platform = createPlatformAdminClient()
    const { error } = await platform.rpc('set_studio_member_role_atomic', {
      p_caller_id: auth.caller.userId,
      p_target_profile_id: userId.value,
      p_workspace_id: workspaceId.value,
      p_new_role: role.value,
    })

    if (error) {
      const msg = messageFrom(error, 'Could not update the role.')
      if (msg.includes('only owner') || msg.includes('owner access')) {
        return { status: 'error', message: msg }
      }
      return { status: 'error', message: msg }
    }
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not update the role.') }
  }

  revalidatePath('/settings/studio/members')
  void auditLog({
    workspaceId: workspaceId.value,
    actorId: auth.caller.userId,
    actorEmail: auth.caller.email,
    action: 'studio.member.role.update',
    targetType: 'member',
    targetId: userId.value,
    metadata: { newRole: role.value, workspaceId: workspaceId.value },
  })
  return { status: 'success', message: 'Role updated.' }
}

export async function removeStudioMemberAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await requireStudioSettings()
  if (auth.status === 'error') return { status: 'error', message: auth.error }

  const userId = readString(formData, 'userId', { label: 'Member', required: true, max: 64 })
  const workspaceId = readString(formData, 'workspaceId', { label: 'Workspace', required: true, max: 64 })

  if (userId.status === 'error') return { status: 'error', message: userId.error }
  if (workspaceId.status === 'error') return { status: 'error', message: workspaceId.error }

  if (userId.value === auth.caller.userId) {
    return { status: 'error', message: 'You cannot remove your own account here.' }
  }

  // Verify the caller is a member of the target workspace.
  const callerWorkspace = await verifyCallerWorkspaceMembership(auth.caller.userId, workspaceId.value)
  if (!callerWorkspace) {
    return { status: 'error', message: 'You are not a member of that workspace.' }
  }

  // Fetch the target member, scoped to the verified workspace.
  const { member } = await getStudioMemberInCallerWorkspace(userId.value, workspaceId.value, callerWorkspace)
  if (!member) {
    return { status: 'error', message: 'Member not found in this workspace.' }
  }

  // Use the atomic, last-owner-protected RPC function for workspace membership removal.
  // All authorization, target validation, and last-owner checks happen inside a single
  // transaction with advisory locking — no TOCTOU race is possible.
  try {
    const platform = createPlatformAdminClient()
    const { error } = await platform.rpc('remove_studio_member_atomic', {
      p_caller_id: auth.caller.userId,
      p_target_profile_id: userId.value,
      p_workspace_id: workspaceId.value,
    })

    if (error) {
      const msg = messageFrom(error, 'Could not remove the member.')
      if (msg.includes('only owner') || msg.includes('own membership')) {
        return { status: 'error', message: msg }
      }
      return { status: 'error', message: msg }
    }
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not remove the member.') }
  }

  // Deleting the auth user cascades to the profile row.
  const admin = createAuthAdminClient()
  const { error: authError } = await admin.auth.admin.deleteUser(userId.value)
  if (authError) return { status: 'error', message: messageFrom(authError, 'Could not remove the member.') }

  // The commerce database keeps its own copy of store membership.
  const commerce = createCommerceAdminClient()
  await commerce.from('store_members').delete().eq('auth_user_id', userId.value)

  revalidatePath('/settings/studio/members')
  revalidatePath('/settings/store/members')
  void auditLog({
    workspaceId: workspaceId.value,
    actorId: auth.caller.userId,
    actorEmail: auth.caller.email,
    action: 'studio.member.remove',
    targetType: 'member',
    targetId: userId.value,
    metadata: { workspaceId: workspaceId.value },
  })
  return { status: 'success', message: 'Member removed.' }
}

// --------------------------------------------------------- store members --

export async function inviteStoreMemberAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await requireStoreSettings()
  if (auth.status === 'error') return { status: 'error', message: auth.error }

  const result = collect<{ email: string; fullName: string; role: (typeof ROLES)[number]; storeId: string }>({
    email: readString(formData, 'email', {
      label: 'Email address',
      required: true,
      email: true,
      max: 160,
    }),
    fullName: readString(formData, 'fullName', { label: 'Full name', max: 120 }),
    role: readEnum(formData, 'role', ROLES, 'Role'),
    storeId: readString(formData, 'storeId', { label: 'Store', required: true, max: 64 }),
  })

  if (result.status === 'error') {
    return {
      status: 'error',
      message: 'Please fix the highlighted fields.',
      fieldErrors: result.fieldErrors,
    }
  }

  const email = result.values.email.toLowerCase()
  const storeId = result.values.storeId

  // Verify the caller is a member of the target store. Never trust
  // client-supplied store_id without verifying membership.
  const callerStore = await verifyCallerStoreMembership(auth.caller.userId, storeId)
  if (!callerStore) {
    return { status: 'error', message: 'You are not a member of that store.' }
  }

  try {
    const commerce = createCommerceAdminClient()
    const { data: existing } = await commerce
      .from('store_members')
      .select('id')
      .eq('email', email)
      .eq('store_id', storeId)
      .maybeSingle()

    if (existing) {
      return { status: 'error', message: 'That email is already a member of this store.' }
    }

    const platform = createPlatformAdminClient()
    const { data: profile } = await platform
      .from('profiles')
      .select('id')
      .eq('email', email)
      .maybeSingle()

    let authUserId = profile?.id ?? null

    if (!authUserId) {
      // Store staff sign in to the admin, so they need a platform account.
      const admin = createAuthAdminClient()
      const { data, error } = await admin.auth.admin.createUser({
        email,
        email_confirm: true,
        user_metadata: { full_name: result.values.fullName },
      })

      if (error || !data.user) {
        return { status: 'error', message: messageFrom(error, 'Could not create the account.') }
      }

      authUserId = data.user.id
    }

    const { error } = await commerce.from('store_members').insert({
      store_id: storeId,
      email,
      full_name: result.values.fullName || null,
      role: result.values.role,
      auth_user_id: authUserId,
    })

    if (error) return { status: 'error', message: messageFrom(error, 'Could not add the member.') }

    void auditLog({
      workspaceId: null,
      actorId: auth.caller.userId,
      actorEmail: auth.caller.email,
      action: 'store.member.invite',
      targetType: 'member',
      targetId: authUserId,
      metadata: { email, role: result.values.role, storeId },
    })
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not add the member.') }
  }

  revalidatePath('/settings/store/members')
  return {
    status: 'success',
    message: `${email} can now sign in with a one-time code sent to their inbox.`,
  }
}

export async function updateStoreMemberRoleAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await requireStoreSettings()
  if (auth.status === 'error') return { status: 'error', message: auth.error }

  const memberId = readString(formData, 'memberId', { label: 'Member', required: true, max: 64 })
  const role = readEnum(formData, 'role', ROLES, 'Role')
  const storeId = readString(formData, 'storeId', { label: 'Store', required: true, max: 64 })

  if (memberId.status === 'error') return { status: 'error', message: memberId.error }
  if (role.status === 'error') return { status: 'error', message: role.error }
  if (storeId.status === 'error') return { status: 'error', message: storeId.error }

  // Verify the caller is a member of the target store.
  const callerStore = await verifyCallerStoreMembership(auth.caller.userId, storeId.value)
  if (!callerStore) {
    return { status: 'error', message: 'You are not a member of that store.' }
  }

  // Fetch the target member, scoped to the verified store.
  const { member } = await getStoreMemberInCallerStore(memberId.value, storeId.value, callerStore)
  if (!member) {
    return { status: 'error', message: 'Member not found in your store.' }
  }

  // Use the atomic, last-owner-protected RPC function. All authorization,
  // target validation, and last-owner checks happen inside a single
  // transaction with advisory locking — no TOCTOU race is possible.
  try {
    const commerce = createCommerceAdminClient()
    const { error } = await commerce.rpc('set_store_member_role_atomic', {
      p_caller_id: auth.caller.userId,
      p_target_id: memberId.value,
      p_store_id: storeId.value,
      p_new_role: role.value,
    })

    if (error) {
      const msg = messageFrom(error, 'Could not update the role.')
      if (msg.includes('only owner') || msg.includes('owner access')) {
        return { status: 'error', message: msg }
      }
      return { status: 'error', message: msg }
    }
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not update the role.') }
  }

  revalidatePath('/settings/store/members')
  void auditLog({
    workspaceId: null,
    actorId: auth.caller.userId,
    actorEmail: auth.caller.email,
    action: 'store.member.role.update',
    targetType: 'member',
    targetId: memberId.value,
    metadata: { newRole: role.value, storeId: storeId.value },
  })
  return { status: 'success', message: 'Role updated.' }
}

export async function removeStoreMemberAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await requireStoreSettings()
  if (auth.status === 'error') return { status: 'error', message: auth.error }

  const memberId = readString(formData, 'memberId', { label: 'Member', required: true, max: 64 })
  const storeId = readString(formData, 'storeId', { label: 'Store', required: true, max: 64 })

  if (memberId.status === 'error') return { status: 'error', message: memberId.error }
  if (storeId.status === 'error') return { status: 'error', message: storeId.error }

  // Verify the caller is a member of the target store.
  const callerStore = await verifyCallerStoreMembership(auth.caller.userId, storeId.value)
  if (!callerStore) {
    return { status: 'error', message: 'You are not a member of that store.' }
  }

  // Fetch the target member, scoped to the verified store.
  const { member } = await getStoreMemberInCallerStore(memberId.value, storeId.value, callerStore)
  if (!member) {
    return { status: 'error', message: 'Member not found in your store.' }
  }

  // Prevent self-removal.
  if (member.auth_user_id === auth.caller.userId) {
    return { status: 'error', message: 'You cannot remove your own membership here.' }
  }

  // Use the atomic, last-owner-protected RPC function. All authorization,
  // target validation, and last-owner checks happen inside a single
  // transaction with advisory locking — no TOCTOU race is possible.
  try {
    const commerce = createCommerceAdminClient()
    const { error } = await commerce.rpc('remove_store_member_atomic', {
      p_caller_id: auth.caller.userId,
      p_target_id: memberId.value,
      p_store_id: storeId.value,
    })

    if (error) {
      const msg = messageFrom(error, 'Could not remove the member.')
      if (msg.includes('only owner') || msg.includes('own membership')) {
        return { status: 'error', message: msg }
      }
      return { status: 'error', message: msg }
    }
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not remove the member.') }
  }

  revalidatePath('/settings/store/members')
  void auditLog({
    workspaceId: null,
    actorId: auth.caller.userId,
    actorEmail: auth.caller.email,
    action: 'store.member.remove',
    targetType: 'member',
    targetId: memberId.value,
    metadata: { storeId: storeId.value },
  })
  return { status: 'success', message: 'Member removed from the store.' }
}

// ------------------------------------------------------------ warehouses --

function readWarehouseForm(formData: FormData): CollectResult<{
  name: string
  code: string
  isActive: boolean
  isDefault: boolean
  address: {
    line1: string
    line2: string
    city: string
    state: string
    postalCode: string
    country: string
  }
}> {
  const base = collect<{
    name: string
    code: string
    isActive: boolean
    isDefault: boolean
  }>({
    name: readString(formData, 'name', { label: 'Warehouse name', required: true, max: 80 }),
    code: readString(formData, 'code', { label: 'Code', required: true, max: 16 }),
    isActive: { status: 'ok', value: readBool(formData, 'isActive') },
    isDefault: { status: 'ok', value: readBool(formData, 'isDefault') },
  })

  if (base.status === 'error') return base

  const address = collect<{
    line1: string
    line2: string
    city: string
    state: string
    postalCode: string
    country: string
  }>({
    line1: readString(formData, 'line1', { label: 'Address line 1', max: 120 }),
    line2: readString(formData, 'line2', { label: 'Address line 2', max: 120 }),
    city: readString(formData, 'city', { label: 'City', max: 80 }),
    state: readString(formData, 'state', { label: 'State', max: 80 }),
    postalCode: readString(formData, 'postalCode', { label: 'Postal code', max: 20 }),
    country: readString(formData, 'country', { label: 'Country', max: 80 }),
  })

  if (address.status === 'error') return address

  return {
    status: 'ok',
    values: { ...base.values, address: address.values },
  }
}

export async function createWarehouseAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await requireStoreSettings()
  if (auth.status === 'error') return { status: 'error', message: auth.error }

  const result = readWarehouseForm(formData)
  if (result.status === 'error') {
    return {
      status: 'error',
      message: 'Please fix the highlighted fields.',
      fieldErrors: result.fieldErrors,
    }
  }

  const storeId = readString(formData, 'storeId', { label: 'Store', required: true, max: 64 })
  if (storeId.status === 'error') return { status: 'error', message: storeId.error }

  // Verify the caller is a member of the target store.
  const callerStore = await verifyCallerStoreMembership(auth.caller.userId, storeId.value)
  if (!callerStore) {
    return { status: 'error', message: 'You are not a member of that store.' }
  }

  const code = result.values.code.toUpperCase().replace(/[^A-Z0-9-]+/g, '-')

  try {
    const commerce = createCommerceAdminClient()
    const { data: existing } = await commerce
      .from('warehouses')
      .select('id')
      .eq('code', code)
      .eq('store_id', storeId.value)
      .maybeSingle()

    if (existing) {
      return { status: 'error', message: `The code “${code}” is already in use in this store.` }
    }

    if (result.values.isDefault) {
      await commerce.from('warehouses').update({ is_default: false }).eq('is_default', true).eq('store_id', storeId.value)
    }

    const { error } = await commerce.from('warehouses').insert({
      store_id: storeId.value,
      name: result.values.name,
      code,
      is_active: result.values.isActive,
      is_default: result.values.isDefault,
      address: result.values.address,
    })

    if (error) return { status: 'error', message: messageFrom(error, 'Could not add the warehouse.') }
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not add the warehouse.') }
  }

  revalidatePath('/settings/store/warehouses')
  void auditLog({
    workspaceId: null,
    actorId: auth.caller.userId,
    actorEmail: auth.caller.email,
    action: 'store.warehouse.create',
    targetType: 'warehouse',
    targetId: code,
    metadata: { name: result.values.name, code, isActive: result.values.isActive, storeId: storeId.value },
  })
  return { status: 'success', message: 'Warehouse added.' }
}

export async function updateWarehouseAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await requireStoreSettings()
  if (auth.status === 'error') return { status: 'error', message: auth.error }

  const id = readString(formData, 'id', { label: 'Warehouse', required: true, max: 64 })
  const storeId = readString(formData, 'storeId', { label: 'Store', required: true, max: 64 })

  if (id.status === 'error') return { status: 'error', message: id.error }
  if (storeId.status === 'error') return { status: 'error', message: storeId.error }

  const result = readWarehouseForm(formData)
  if (result.status === 'error') {
    return {
      status: 'error',
      message: 'Please fix the highlighted fields.',
      fieldErrors: result.fieldErrors,
    }
  }

  const code = result.values.code.toUpperCase().replace(/[^A-Z0-9-]+/g, '-')

  // Verify the caller is a member of the target store.
  const callerStore = await verifyCallerStoreMembership(auth.caller.userId, storeId.value)
  if (!callerStore) {
    return { status: 'error', message: 'You are not a member of that store.' }
  }

  try {
    const commerce = createCommerceAdminClient()

    // Verify the warehouse exists in this store before updating.
    const { data: existing } = await commerce
      .from('warehouses')
      .select('id')
      .eq('id', id.value)
      .eq('store_id', storeId.value)
      .maybeSingle()

    if (!existing) {
      return { status: 'error', message: 'Warehouse not found in your store.' }
    }

    if (result.values.isDefault) {
      await commerce
        .from('warehouses')
        .update({ is_default: false })
        .eq('is_default', true)
        .eq('store_id', storeId.value)
        .neq('id', id.value)
    }

    const { error } = await commerce
      .from('warehouses')
      .update({
        name: result.values.name,
        code,
        is_active: result.values.isActive,
        is_default: result.values.isDefault,
        address: result.values.address,
      })
      .eq('id', id.value)
      .eq('store_id', storeId.value)

    if (error) return { status: 'error', message: messageFrom(error, 'Could not save the warehouse.') }
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not save the warehouse.') }
  }

  revalidatePath('/settings/store/warehouses')
  void auditLog({
    workspaceId: null,
    actorId: auth.caller.userId,
    actorEmail: auth.caller.email,
    action: 'store.warehouse.update',
    targetType: 'warehouse',
    targetId: id.value,
    metadata: { name: result.values.name, code, isActive: result.values.isActive, storeId: storeId.value },
  })
  return { status: 'success', message: 'Warehouse saved.' }
}

export async function setDefaultWarehouseAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await requireStoreSettings()
  if (auth.status === 'error') return { status: 'error', message: auth.error }

  const id = readString(formData, 'id', { label: 'Warehouse', required: true, max: 64 })
  const storeId = readString(formData, 'storeId', { label: 'Store', required: true, max: 64 })

  if (id.status === 'error') return { status: 'error', message: id.error }
  if (storeId.status === 'error') return { status: 'error', message: storeId.error }

  // Verify the caller is a member of the target store.
  const callerStore = await verifyCallerStoreMembership(auth.caller.userId, storeId.value)
  if (!callerStore) {
    return { status: 'error', message: 'You are not a member of that store.' }
  }

  try {
    const commerce = createCommerceAdminClient()

    // Verify the target warehouse exists in this store.
    const { data: existing } = await commerce
      .from('warehouses')
      .select('id')
      .eq('id', id.value)
      .eq('store_id', storeId.value)
      .maybeSingle()

    if (!existing) {
      return { status: 'error', message: 'Warehouse not found in your store.' }
    }

    await commerce.from('warehouses').update({ is_default: false }).eq('is_default', true).eq('store_id', storeId.value)
    const { error } = await commerce
      .from('warehouses')
      .update({ is_default: true })
      .eq('id', id.value)
      .eq('store_id', storeId.value)

    if (error) return { status: 'error', message: messageFrom(error, 'Could not update the default.') }
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not update the default.') }
  }

  revalidatePath('/settings/store/warehouses')
  void auditLog({
    workspaceId: null,
    actorId: auth.caller.userId,
    actorEmail: auth.caller.email,
    action: 'store.warehouse.default.update',
    targetType: 'warehouse',
    targetId: id.value,
    metadata: { isDefault: true, storeId: storeId.value },
  })
  return { status: 'success', message: 'Default warehouse updated.' }
}

export async function deleteWarehouseAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await requireStoreSettings()
  if (auth.status === 'error') return { status: 'error', message: auth.error }

  const id = readString(formData, 'id', { label: 'Warehouse', required: true, max: 64 })
  const storeId = readString(formData, 'storeId', { label: 'Store', required: true, max: 64 })

  if (id.status === 'error') return { status: 'error', message: id.error }
  if (storeId.status === 'error') return { status: 'error', message: storeId.error }

  // Verify the caller is a member of the target store.
  const callerStore = await verifyCallerStoreMembership(auth.caller.userId, storeId.value)
  if (!callerStore) {
    return { status: 'error', message: 'You are not a member of that store.' }
  }

  try {
    const commerce = createCommerceAdminClient()

    // Verify the target warehouse exists in this store.
    const { data: existing } = await commerce
      .from('warehouses')
      .select('id, is_default')
      .eq('id', id.value)
      .eq('store_id', storeId.value)
      .maybeSingle()

    if (!existing) {
      return { status: 'error', message: 'Warehouse not found in your store.' }
    }

    // Count warehouses in this store only.
    const { count } = await commerce
      .from('warehouses')
      .select('id', { count: 'exact', head: true })
      .eq('store_id', storeId.value)

    if ((count ?? 0) <= 1) {
      return { status: 'error', message: 'A store needs at least one warehouse.' }
    }

    // Prevent deleting the default warehouse without assigning a new default first.
    if (existing.is_default) {
      return { status: 'error', message: 'Assign a different warehouse as default before removing this one.' }
    }

    const { error } = await commerce.from('warehouses').delete().eq('id', id.value).eq('store_id', storeId.value)
    if (error) return { status: 'error', message: messageFrom(error, 'Could not remove the warehouse.') }
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not remove the warehouse.') }
  }

  revalidatePath('/settings/store/warehouses')
  void auditLog({
    workspaceId: null,
    actorId: auth.caller.userId,
    actorEmail: auth.caller.email,
    action: 'store.warehouse.delete',
    targetType: 'warehouse',
    targetId: id.value,
    metadata: { storeId: storeId.value },
  })
  return { status: 'success', message: 'Warehouse removed.' }
}
