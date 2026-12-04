import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getSession } from '@zerocraft/auth-core'
import { SettingsShell } from '@/components/settings/SettingsShell'

export const metadata: Metadata = {
  title: { default: 'Settings', template: '%s | Settings' },
}

/**
 * The settings layout.
 *
 * One layout for every settings route - account settings and both
 * workspaces - so there is never a second, conflicting shell.
 */
export default async function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession()
  if (!session) redirect('/login')

  const email = session.email ?? ''

  return <SettingsShell email={email}>{children}</SettingsShell>
}
