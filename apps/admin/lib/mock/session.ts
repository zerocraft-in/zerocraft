/**
 * Mock session for local development mode.
 *
 * Never contacts Supabase. Returns a deterministic mock user and session
 * that can be used to render the authenticated shell without real auth.
 *
 * Used ONLY when isMockMode() returns true.
 */

import type { ZerocraftUser, Session } from '@zerocraft/auth-core'
import { MOCK_USER } from './fixtures'

/**
 * Mock session object. The access_token is clearly fake and must never
 * be used against a real Supabase instance.
 */
export const MOCK_SESSION: Session = {
  user: { ...MOCK_USER },
  access_token: 'mock-local-access-token-do-not-use-in-production',
}

/**
 * Returns a mock session without contacting Supabase.
 * Each call returns a new session object with a fresh user object.
 */
export function getMockSession(): Session {
  return {
    user: { ...MOCK_USER },
    access_token: 'mock-local-access-token-do-not-use-in-production',
  }
}

/**
 * Returns the mock user without contacting Supabase.
 */
export function getMockUser(): ZerocraftUser {
  return { ...MOCK_USER }
}
