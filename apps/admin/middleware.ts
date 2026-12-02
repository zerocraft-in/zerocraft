import { type NextRequest, NextResponse } from 'next/server'
import { updateSession } from '@zerocraft/auth-core'

/**
 * Paths that moved when the admin split into the /studio and /store
 * workspaces, and when settings moved into one central place.
 * Old bookmarks and links keep working.
 */
const LEGACY_REDIRECTS: Record<string, string> = {
  '/auth/login': '/login',
  '/auth/forgot-password': '/forgot-password',
  '/dashboard': '/studio/dashboard',
  '/studio': '/studio/dashboard',
  '/store': '/store/dashboard',
  '/settings': '/settings/studio/general',
  '/clients': '/studio/clients',
  '/blog': '/studio/blog',
  '/support': '/studio/support',
  '/templates': '/studio/templates',
  '/invoices': '/studio/invoices',
  '/team': '/studio/team',
  '/studio/settings': '/settings/studio/general',
  '/store/settings': '/settings/store/general',
}

// Public routes that must not trigger the authenticated-only redirect.
const PUBLIC_ROUTES = ['/login', '/forgot-password']

export async function middleware(request: NextRequest) {
  const { pathname } = new URL(request.url)

  // Public auth routes (login, callback, forgot-password) bypass the session guard.
  if (pathname.startsWith('/auth') || PUBLIC_ROUTES.includes(pathname)) {
    const { response } = await updateSession(request)
    return response
  }

  // Refresh the session and resolve the user in one pass.
  const { response, user } = await updateSession(request)

  if (!user) {
    const redirect = NextResponse.redirect(new URL('/login', request.url))
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
    return redirect
  }

  const legacyTarget = LEGACY_REDIRECTS[pathname]
  if (legacyTarget) {
    const redirect = NextResponse.redirect(new URL(legacyTarget, request.url))
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
    return redirect
  }

  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|auth(?:/|$)|login|forgot-password).*)'],
}
