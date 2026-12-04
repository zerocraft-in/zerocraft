import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { isMockMode } from '@/lib/mock/is-mock-mode'

/**
 * Magic-link callback.
 *
 * Supabase redirects here with `?code=...` (PKCE). We exchange the code for a
 * session, which writes the auth cookies, then send the user to the dashboard.
 *
 * When local mock mode is active, returns a safe local-only response without
 * contacting Supabase.
 */
export async function GET(request: Request) {
  if (isMockMode()) {
    const { searchParams, origin } = new URL(request.url)
    const next = searchParams.get('next') ?? '/'
    const redirectTo = next.startsWith('/') && !next.startsWith('//') ? next : '/'
    return NextResponse.redirect(`${origin}${redirectTo}?mock_mode=1`)
  }

  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/'

  // Only allow same-origin relative redirects.
  const redirectTo = next.startsWith('/') && !next.startsWith('//') ? next : '/'

  if (!code) {
    return NextResponse.redirect(`${origin}/auth/login?error=missing_code`)
  }

  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cs: { name: string; value: string; options: Record<string, unknown> }[]) => cs.forEach(({ name, value, options }) =>
          cookieStore.set(name, value, options)
        ),
      },
    }
  )

  const { error } = await supabase.auth.exchangeCodeForSession(code)

  if (error) {
    const params = new URLSearchParams({ error: error.message })
    return NextResponse.redirect(`${origin}/auth/login?${params.toString()}`)
  }

  return NextResponse.redirect(`${origin}${redirectTo}`)
}
