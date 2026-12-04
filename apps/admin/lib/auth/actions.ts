'use server'

import { redirect } from 'next/navigation'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import type { User } from '@supabase/supabase-js'
import { createServerSupabaseClient, signOut as supabaseSignOut } from '@zerocraft/auth-core'
import { isMockMode } from '@/lib/mock/is-mock-mode'
import { mockSignInWithEmail, mockVerifyOtp } from '@/lib/mock/auth-actions'

export type SignInWithEmailResult =
  | { type: 'magic_link' | 'otp'; error?: undefined }
  | { type: 'error'; error: string }

export type VerifyOtpResult =
  | { user: User; error?: undefined }
  | { user: null; error: string }

const AUTH_CALLBACK_URL =
  process.env.NEXT_PUBLIC_SITE_URL
    ? `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`
    : 'http://localhost:3001/auth/callback'

/**
 * Service-role client — server-only, never imported by a client component.
 *
 * Used to check whether a user already exists before choosing the auth flow.
 * The service role key is read from the server environment and is never
 * exposed to the browser.
 */
async function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !serviceRoleKey) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.'
    )
  }

  return createSupabaseClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
}

/** Normalises an email for lookups and auth calls. */
function normaliseEmail(email: string) {
  return email.trim().toLowerCase()
}

/**
 * Starts the email auth flow.
 *
 * New users  -> magic link (account is created on click).
 * Known users -> 6-digit one-time code.
 *
 * When local mock mode is active, returns a mock result without contacting
 * Supabase or the Production database.
 */
export async function signInWithEmail(email: string): Promise<SignInWithEmailResult> {
  if (isMockMode()) {
    return mockSignInWithEmail(email)
  }

  const address = normaliseEmail(email)

  if (!address || !address.includes('@')) {
    return { type: 'error', error: 'Enter a valid email address.' }
  }

  try {
    const admin = await createAdminClient()
    const { data: profile, error: lookupError } = await admin
      .from('profiles')
      .select('id')
      .eq('email', address)
      .maybeSingle()

    if (lookupError) {
      return { type: 'error', error: lookupError.message }
    }

    const isExistingUser = Boolean(profile)
    const supabase = await createServerSupabaseClient()

    const { error } = isExistingUser
      ? await supabase.auth.signInWithOtp({
          email: address,
          options: { shouldCreateUser: false },
        })
      : await supabase.auth.signInWithOtp({
          email: address,
          options: {
            shouldCreateUser: true,
            emailRedirectTo: AUTH_CALLBACK_URL,
          },
        })

    if (error) {
      return { type: 'error', error: error.message }
    }

    return { type: isExistingUser ? 'otp' : 'magic_link' }
  } catch (err) {
    return {
      type: 'error',
      error: err instanceof Error ? err.message : 'Something went wrong. Please try again.',
    }
  }
}

/**
 * Verifies the 6-digit one-time code sent to an existing user.
 *
 * When local mock mode is active, returns a mock result without contacting
 * Supabase.
 */
export async function verifyOtp(email: string, token: string): Promise<VerifyOtpResult> {
  if (isMockMode()) {
    return mockVerifyOtp(email, token)
  }

  const address = normaliseEmail(email)
  const code = token.trim()

  if (!address || !code) {
    return { user: null, error: 'Enter the 6-digit code from your email.' }
  }

  try {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase.auth.verifyOtp({
      email: address,
      token: code,
      type: 'email',
    })

    if (error) {
      return { user: null, error: error.message }
    }

    if (!data.user) {
      return { user: null, error: 'That code did not work. Try again.' }
    }

    return { user: data.user }
  } catch (err) {
    return {
      user: null,
      error: err instanceof Error ? err.message : 'Something went wrong. Please try again.',
    }
  }
}

/** Signs the current user out and returns them to the login page. */
export async function signOut() {
  await supabaseSignOut()
  redirect('/login')
}
