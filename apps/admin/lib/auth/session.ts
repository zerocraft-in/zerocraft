import { redirect } from 'next/navigation'
import { getSession } from '@zerocraft/auth-core'

/**
 * Returns the signed-in user, or redirects to the login page when there is
 * no valid session. Use this at the top of every protected Server Action and
 * Route Handler so authorization never depends on the client.
 */
export async function requireSession() {
  const user = await getSession()
  if (!user) redirect('/login')
  return user
}
