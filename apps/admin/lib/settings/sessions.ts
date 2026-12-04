import { createServerSupabaseClient } from '@zerocraft/auth-core'

/** One live session, as recorded by Supabase Auth. */
export type UserSession = {
  id: string
  created_at: string
  refreshed_at: string | null
  not_after: string | null
  user_agent: string | null
  ip_address: string | null
  aal: string | null
  is_current: boolean
}

/**
 * The signed-in user's live sessions.
 *
 * Supabase exposes no public API for this, so the platform database provides
 * a `list_user_sessions` function that is scoped to `auth.uid()`.
 */
export async function getUserSessions(): Promise<UserSession[]> {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) return []

  const { data, error } = await supabase.rpc('list_user_sessions')

  if (error) throw error
  return (data ?? []) as UserSession[]
}

/** The MFA factors enrolled for the signed-in user. */
export type MfaFactor = {
  id: string
  friendly_name: string | null
  factor_type: string
  status: string
  created_at: string
  updated_at: string
}

export async function getMfaFactors(): Promise<MfaFactor[]> {
  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase.auth.mfa.listFactors()

  if (error) throw error
  return (data?.all ?? []) as MfaFactor[]
}

/**
 * Whether the account has a password set.
 *
 * Supabase does not expose this on the user object, so the platform database
 * answers it with a scoped function that returns only a boolean.
 */
export async function getHasPassword(): Promise<boolean> {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) return false

  const { data, error } = await supabase.rpc('has_password')

  if (error) throw error
  return Boolean(data)
}
