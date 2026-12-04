'use server'

/**
 * Server actions for the shared account settings.
 *
 * These act on the signed-in user only — every action re-reads the session on
 * the server, so a client cannot act on somebody else's account.
 */

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createServerSupabaseClient, getSession } from '@zerocraft/auth-core'
import { createPlatformAdminClient } from '@zerocraft/database/platform'
import { createCommerceAdminClient } from '@zerocraft/database/commerce'
import { createAuthAdminClient } from '../auth/admin-client'
import { auditLog } from '../audit-log'
import { collect, readString } from './validate'
import type { ActionState } from './types'

const AVATAR_BUCKET = 'avatars'
const MAX_AVATAR_BYTES = 2 * 1024 * 1024
const ALLOWED_AVATAR_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']

function messageFrom(error: unknown, fallback: string) {
  if (error && typeof error === 'object' && 'message' in error) {
    const detail = String((error as { message: unknown }).message)
    if (detail) return detail
  }
  return fallback
}

// ---------------------------------------------------------------- profile --

export async function updateProfileAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await getSession()
  if (!user) return { status: 'error', message: 'Your session has expired. Sign in again.' }

  const result = collect<{ firstName: string; lastName: string }>({
    firstName: readString(formData, 'firstName', { label: 'First name', max: 60 }),
    lastName: readString(formData, 'lastName', { label: 'Last name', max: 60 }),
  })

  if (result.status === 'error') {
    return {
      status: 'error',
      message: 'Please fix the highlighted fields.',
      fieldErrors: result.fieldErrors,
    }
  }

  const fullName = [result.values.firstName, result.values.lastName]
    .filter(Boolean)
    .join(' ')
    .trim()

  try {
    const platform = createPlatformAdminClient()
    const { error } = await platform
      .from('profiles')
      .update({ full_name: fullName || null })
      .eq('id', user.id)

    if (error) return { status: 'error', message: messageFrom(error, 'Could not save your profile.') }

    // Keep the auth metadata in step so other surfaces show the same name.
    const admin = createAuthAdminClient()
    await admin.auth.admin.updateUserById(user.id, { user_metadata: { full_name: fullName } })
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not save your profile.') }
  }

  revalidatePath('/settings')
  void auditLog({
    workspaceId: null,
    actorId: user.id,
    actorEmail: user.email,
    action: 'account.profile.update',
    targetType: 'profile',
    targetId: user.id,
    metadata: { fields: Object.keys(result.values) },
  })
  return { status: 'success', message: 'Profile saved.' }
}

export async function uploadAvatarAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await getSession()
  if (!user) return { status: 'error', message: 'Your session has expired. Sign in again.' }

  const file = formData.get('avatar')

  if (!(file instanceof File) || file.size === 0) {
    return { status: 'error', message: 'Choose an image to upload.' }
  }

  if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
    return { status: 'error', message: 'Use a PNG, JPEG, WebP or GIF image.' }
  }

  if (file.size > MAX_AVATAR_BYTES) {
    return { status: 'error', message: 'Images must be 2 MB or smaller.' }
  }

  const extension = file.type.split('/')[1] ?? 'png'
  const path = `${user.id}/${Date.now()}.${extension}`

  try {
    const supabase = await createServerSupabaseClient()
    const { error: uploadError } = await supabase.storage
      .from(AVATAR_BUCKET)
      .upload(path, file, { contentType: file.type, upsert: true })

    if (uploadError) {
      return { status: 'error', message: messageFrom(uploadError, 'Could not upload the image.') }
    }

    const { data: urlData } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path)
    const avatarUrl = urlData.publicUrl

    const platform = createPlatformAdminClient()
    const { data: previous } = await platform
      .from('profiles')
      .select('avatar_url')
      .eq('id', user.id)
      .maybeSingle()

    const { error } = await platform
      .from('profiles')
      .update({ avatar_url: avatarUrl })
      .eq('id', user.id)

    if (error) return { status: 'error', message: messageFrom(error, 'Could not save the avatar.') }

    // Remove the previous avatar so the bucket does not grow forever.
    if (previous?.avatar_url) {
      const previousPath = previous.avatar_url.split('/avatars/')[1]
      if (previousPath && previousPath.startsWith(`${user.id}/`)) {
        await supabase.storage.from(AVATAR_BUCKET).remove([previousPath])
      }
    }
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not upload the image.') }
  }

  revalidatePath('/settings')
  void auditLog({
    workspaceId: null,
    actorId: user.id,
    actorEmail: user.email,
    action: 'account.avatar.upload',
    targetType: 'profile',
    targetId: user.id,
    metadata: {},
  })
  return { status: 'success', message: 'Avatar updated.' }
}

// ----------------------------------------------------------------- email --

export async function changeEmailAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await getSession()
  if (!user) return { status: 'error', message: 'Your session has expired. Sign in again.' }

  const result = collect<{ email: string }>({
    email: readString(formData, 'email', {
      label: 'Email address',
      required: true,
      email: true,
      max: 160,
    }),
  })

  if (result.status === 'error') {
    return {
      status: 'error',
      message: 'Please fix the highlighted fields.',
      fieldErrors: result.fieldErrors,
    }
  }

  const email = result.values.email.toLowerCase()

  if (email === (user.email ?? '').toLowerCase()) {
    return { status: 'error', message: 'That is already your email address.' }
  }

  try {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase.auth.updateUser({ email })

    if (error) {
      // GoTrue asks for reauthentication when the session is not fresh.
      return { status: 'error', message: messageFrom(error, 'Could not change your email address.') }
    }

    if (data.user?.email !== email && (data.user as { new_email?: string } | null)?.new_email !== email) {
      return {
        status: 'error',
        message: 'The address was not changed. Check your inbox for a confirmation link first.',
      }
    }
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not change your email address.') }
  }

  revalidatePath('/settings')
  void auditLog({
    workspaceId: null,
    actorId: user.id,
    actorEmail: user.email,
    action: 'account.email.change',
    targetType: 'account',
    targetId: user.id,
    metadata: { newEmail: email },
  })
  return {
    status: 'success',
    message: 'We sent a confirmation link to the new address. The change applies once you open it.',
  }
}

// -------------------------------------------------------------- password --

export async function updatePasswordAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await getSession()
  if (!user) return { status: 'error', message: 'Your session has expired. Sign in again.' }

  const password = readString(formData, 'password', {
    label: 'Password',
    required: true,
    min: 8,
    max: 200,
  })

  if (password.status === 'error') {
    return { status: 'error', message: password.error, fieldErrors: { password: password.error } }
  }

  const confirmation = readString(formData, 'confirmation', {
    label: 'Confirmation',
    required: true,
    max: 200,
  })

  if (confirmation.status === 'error') {
    return {
      status: 'error',
      message: confirmation.error,
      fieldErrors: { confirmation: confirmation.error },
    }
  }

  if (password.value !== confirmation.value) {
    return {
      status: 'error',
      message: 'The passwords do not match.',
      fieldErrors: { confirmation: 'The passwords do not match.' },
    }
  }

  try {
    const supabase = await createServerSupabaseClient()
    const { error } = await supabase.auth.updateUser({ password: password.value })

    if (error) {
      return { status: 'error', message: messageFrom(error, 'Could not update your password.') }
    }
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not update your password.') }
  }

  revalidatePath('/settings/security')
  void auditLog({
    workspaceId: null,
    actorId: user.id,
    actorEmail: user.email,
    action: 'account.password.update',
    targetType: 'account',
    targetId: user.id,
    metadata: {},
  })
  return { status: 'success', message: 'Password updated.' }
}

// -------------------------------------------------------------- sessions --

async function getAuthenticatedSessionClient() {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) return null
  return { supabase, user }
}

export async function revokeSessionAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const authenticated = await getAuthenticatedSessionClient()
  if (!authenticated) return { status: 'error', message: 'Your session has expired. Sign in again.' }
  const { supabase, user } = authenticated

  const sessionId = readString(formData, 'sessionId', {
    label: 'Session',
    required: true,
    max: 64,
  })

  if (sessionId.status === 'error') return { status: 'error', message: sessionId.error }

  try {
    const { data, error } = await supabase.rpc('revoke_user_session', {
      p_session_id: sessionId.value,
    })

    if (error) {
      return { status: 'error', message: messageFrom(error, 'Could not sign that session out.') }
    }

    if (!data) {
      return { status: 'error', message: 'That session was already signed out.' }
    }
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not sign that session out.') }
  }

  revalidatePath('/settings')
  revalidatePath('/settings/sessions')
  void auditLog({
    workspaceId: null,
    actorId: user.id,
    actorEmail: user.email,
    action: 'account.session.revoke',
    targetType: 'session',
    targetId: sessionId.value,
    metadata: {},
  })
  return { status: 'success', message: 'Session signed out.' }
}

export async function signOutOtherSessionsAction(
  _previous: ActionState,
  _formData: FormData
): Promise<ActionState> {
  const authenticated = await getAuthenticatedSessionClient()
  if (!authenticated) return { status: 'error', message: 'Your session has expired. Sign in again.' }
  const { supabase, user } = authenticated

  try {
    const { data, error } = await supabase.rpc('revoke_other_user_sessions')

    if (error) {
      return { status: 'error', message: messageFrom(error, 'Could not sign the sessions out.') }
    }

    const count = typeof data === 'number' ? data : 0
    revalidatePath('/settings')
    revalidatePath('/settings/sessions')
    void auditLog({
      workspaceId: null,
      actorId: user.id,
      actorEmail: user.email,
      action: 'account.session.revoke_all',
      targetType: 'session',
      targetId: user.id,
      metadata: { count },
    })
    return {
      status: 'success',
      message:
        count > 0
          ? `Signed out ${count} other session${count === 1 ? '' : 's'}.`
          : 'There were no other sessions to sign out.',
    }
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not sign the sessions out.') }
  }
}

// ------------------------------------------------------------------- mfa --

export async function enrollMfaAction(
  _previous: ActionState,
  _formData: FormData
): Promise<ActionState> {
  const user = await getSession()
  if (!user) return { status: 'error', message: 'Your session has expired. Sign in again.' }

  try {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp' })

    if (error || !data) {
      return { status: 'error', message: messageFrom(error, 'Could not start the setup.') }
    }

    void auditLog({
      workspaceId: null,
      actorId: user.id,
      actorEmail: user.email,
      action: 'account.mfa.enroll',
      targetType: 'account',
      targetId: user.id,
      metadata: { factorId: data.id },
    })

    return {
      status: 'success',
      message: 'Scan the code with your authenticator app, then enter the six-digit code.',
      payload: {
        factorId: data.id,
        qrCode: data.totp?.qr_code ?? '',
        secret: data.totp?.secret ?? '',
      },
    }
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not start the setup.') }
  }
}

export async function verifyMfaAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await getSession()
  if (!user) return { status: 'error', message: 'Your session has expired. Sign in again.' }

  const factorId = readString(formData, 'factorId', {
    label: 'Factor',
    required: true,
    max: 64,
  })

  if (factorId.status === 'error') return { status: 'error', message: factorId.error }

  const code = readString(formData, 'code', { label: 'Code', required: true, max: 12 })

  if (code.status === 'error') {
    return { status: 'error', message: code.error, fieldErrors: { code: code.error } }
  }

  try {
    const supabase = await createServerSupabaseClient()
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: factorId.value,
      code: code.value,
    })

    if (error) {
      return { status: 'error', message: messageFrom(error, 'That code was not accepted.') }
    }

    void auditLog({
      workspaceId: null,
      actorId: user.id,
      actorEmail: user.email,
      action: 'account.mfa.verify',
      targetType: 'account',
      targetId: user.id,
      metadata: { factorId: factorId.value },
    })
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'That code was not accepted.') }
  }

  revalidatePath('/settings/security')
  return { status: 'success', message: 'Authenticator app enabled for your account.' }
}

export async function removeMfaFactorAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await getSession()
  if (!user) return { status: 'error', message: 'Your session has expired. Sign in again.' }

  const factorId = readString(formData, 'factorId', {
    label: 'Factor',
    required: true,
    max: 64,
  })

  if (factorId.status === 'error') return { status: 'error', message: factorId.error }

  try {
    const supabase = await createServerSupabaseClient()
    const { error } = await supabase.auth.mfa.unenroll({ factorId: factorId.value })

    if (error) {
      return { status: 'error', message: messageFrom(error, 'Could not turn it off.') }
    }

    void auditLog({
      workspaceId: null,
      actorId: user.id,
      actorEmail: user.email,
      action: 'account.mfa.remove',
      targetType: 'account',
      targetId: user.id,
      metadata: { factorId: factorId.value },
    })
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not turn it off.') }
  }

  revalidatePath('/settings/security')
  return { status: 'success', message: 'Authenticator app turned off.' }
}

// ---------------------------------------------------------------- delete --

export async function deleteAccountAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await getSession()
  if (!user) return { status: 'error', message: 'Your session has expired. Sign in again.' }

  const confirmation = formData.get('confirmation')
  const expected = (user.email ?? '').toLowerCase()

  if (typeof confirmation !== 'string' || confirmation.trim().toLowerCase() !== expected) {
    return {
      status: 'error',
      message: 'Type your email address exactly to confirm the deletion.',
    }
  }

  try {
    // Remove the store membership first — it lives in another database and
    // cannot be cascaded from the auth user.
    const commerce = createCommerceAdminClient()
    await commerce.from('store_members').delete().eq('auth_user_id', user.id)

    const admin = createAuthAdminClient()
    const { error } = await admin.auth.admin.deleteUser(user.id)

    if (error) {
      return { status: 'error', message: messageFrom(error, 'Could not delete your account.') }
    }
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not delete your account.') }
  }

  // Clear the session cookies, then leave.
  try {
    const supabase = await createServerSupabaseClient()
    await supabase.auth.signOut()
  } catch {
    // The account is gone; stale cookies are harmless.
  }

  void auditLog({
    workspaceId: null,
    actorId: user.id,
    actorEmail: user.email,
    action: 'account.delete',
    targetType: 'account',
    targetId: user.id,
    metadata: {},
  })

  const cookieStore = await cookies()
  cookieStore.getAll().forEach((cookie) => cookieStore.delete(cookie.name))

  redirect('/auth/login?deleted=1')
}

// ---------------------------------------------------------- verification --

export async function resendVerificationAction(
  _previous: ActionState,
  _formData: FormData
): Promise<ActionState> {
  const user = await getSession()
  if (!user) return { status: 'error', message: 'Your session has expired. Sign in again.' }

  try {
    const supabase = await createServerSupabaseClient()
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: user.email ?? '',
    })

    if (error) {
      return { status: 'error', message: messageFrom(error, 'Could not send the email.') }
    }
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not send the email.') }
  }

  void auditLog({
    workspaceId: null,
    actorId: user.id,
    actorEmail: user.email,
    action: 'account.verification.resend',
    targetType: 'account',
    targetId: user.id,
    metadata: {},
  })

  return { status: 'success', message: 'Confirmation email sent. Check your inbox.' }
}
