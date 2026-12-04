import { createServerClient } from '@supabase/ssr'
import { type NextRequest, NextResponse } from 'next/server'
import type { User } from '@supabase/supabase-js'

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
 * Refreshes the Supabase session for an incoming request and returns the
 * response (carrying any rotated auth cookies) together with the user.
 *
 * `setAll` recreates the response because the request cookies may have been
 * rotated with a refreshed access token.
 *
 * When local mock mode is active, returns a mock session without contacting
 * Supabase Auth.
 */
export async function updateSession(request: NextRequest): Promise<{
  response: NextResponse
  user: User | null
}> {
  if (isMockMode()) {
    return {
      response: NextResponse.next({ request }),
      user: {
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
      } as unknown as User,
    }
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !anonKey) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY environment variables.'
    )
  }

  let response = NextResponse.next({ request })

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cs: { name: string; value: string; options?: { [key: string]: unknown } }[]) => {
        cs.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        cs.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })

  const {
    data: { user },
  } = await supabase.auth.getUser()

  return { response, user }
}
