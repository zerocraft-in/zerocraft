import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { User } from '@supabase/supabase-js'

function getPublicEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !anonKey) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY environment variables.'
    )
  }

  return { url, anonKey }
}

/**
 * Returns true only when running in local development with the explicit
 * ZEROCRAFT_LOCAL_MOCK_MODE flag. Never true in production or other
 * environments.
 */
function isMockMode(): boolean {
  return (
    process.env.NODE_ENV === 'development' &&
    process.env.ZEROCRAFT_LOCAL_MOCK_MODE === 'true'
  )
}

/**
 * Server-side Supabase client bound to the request cookie jar.
 *
 * Uses the public anon key only — never the service role key.
 * Works in Server Components, Server Actions and Route Handlers.
 */
export async function createServerSupabaseClient() {
  const { url, anonKey } = getPublicEnv()
  const cookieStore = await cookies()

  return createServerClient(url, anonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cs: { name: string; value: string; options?: { [key: string]: unknown } }[]) => {
        try {
          cs.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // Server Components have a read-only cookie store.
          // Middleware refreshes the session for actual requests, so this is safe to ignore.
        }
      },
    },
  })
}

/**
 * Returns the currently authenticated user, or null when signed out.
 *
 * Uses `getUser()` (not `getSession()`) so the JWT is revalidated against
 * the Supabase Auth server rather than trusted from the cookie.
 *
 * When local mock mode is active (NODE_ENV=development AND
 * ZEROCRAFT_LOCAL_MOCK_MODE=true), returns a mock session without
 * contacting Supabase.
 */
export async function getSession(): Promise<User | null> {
  if (isMockMode()) {
    return {
      id: 'mock-user-001',
      user_metadata: { full_name: 'Mock User' },
      app_metadata: { role: 'owner' },
      aud: 'authenticated',
      confirmation_sent_at: '2026-01-01T00:00:00Z',
      created_at: '2026-01-01T00:00:00Z',
      email: 'mock-user@localhost.example.com',
      email_confirmed_at: '2026-01-01T00:00:00Z',
        instance_id: 'mock-instance',
      last_sign_in_at: '2026-01-01T00:00:00Z',
      phone: null,
      phone_confirmed_at: null,
      recovery_sent_at: null,
      role: 'authenticated' as const,
      updated_at: '2026-01-01T00:00:00Z',
    } as unknown as User
  }

  const supabase = await createServerSupabaseClient()
  const { data: { user }, error } = await supabase.auth.getUser()

  if (error || !user) return null
  return user
}

/** Signs the current user out and clears their session cookies. */
export async function signOut() {
  const supabase = await createServerSupabaseClient()
  await supabase.auth.signOut()
}
