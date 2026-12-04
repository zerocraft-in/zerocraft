/**
 * Mock authentication actions for local development mode.
 *
 * Never contacts Supabase. Returns deterministic results that allow the
 * login flow to be exercised locally without real authentication.
 *
 * Used ONLY when isMockMode() returns true.
 */

import type { User } from '@supabase/supabase-js'
import { MOCK_USER } from './fixtures'

export type MockSignInWithEmailResult =
  | { type: 'magic_link' | 'otp'; error?: undefined }
  | { type: 'error'; error: string }

export type MockVerifyOtpResult =
  | { user: User; error?: undefined }
  | { user: null; error: string }

/** Simulates sending a magic link or OTP. Never contacts Supabase. */
export function mockSignInWithEmail(email: string): MockSignInWithEmailResult {
  const address = email.trim().toLowerCase()

  if (!address || !address.includes('@')) {
    return { type: 'error', error: 'Enter a valid email address.' }
  }

  // In mock mode, any valid-looking email triggers a magic_link flow.
  // This lets developers exercise the login UI without real auth.
  return { type: 'magic_link' }
}

/** Simulates verifying a 6-digit OTP. Never contacts Supabase. */
export function mockVerifyOtp(email: string, token: string): MockVerifyOtpResult {
  const address = email.trim().toLowerCase()
  const code = token.trim()

  if (!address || !address.includes('@')) {
    return { user: null, error: 'Enter a valid email address.' }
  }

  if (!code || code.length !== 6 || !/^\d+$/.test(code)) {
    return { user: null, error: 'Enter the full 6-digit code.' }
  }

  // In mock mode, any 6-digit code is accepted. This lets developers
  // exercise the OTP flow without real email delivery.
  return {
    user: {
      ...MOCK_USER,
    } as unknown as User,
    error: undefined,
  }
}
