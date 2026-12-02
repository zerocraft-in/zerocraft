import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getSession } from '@zerocraft/auth-core'
import { SettingsPageHeader } from '@/components/settings/SettingsPageHeader'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { SessionsPanel } from '@/components/settings/account/SessionsPanel'
import { getUserSessions } from '@/lib/settings/sessions'

export const metadata: Metadata = { title: 'Sessions' }

export default async function SessionsSettingsPage() {
  const session = await getSession()
  if (!session) redirect('/login')

  const sessions = await getUserSessions().catch(() => [])
  const others = sessions.filter((item) => !item.is_current).length

  return (
    <>
      <SettingsPageHeader
        title="Sessions"
        description="Every device currently signed in to your Zerocraft account. Sign out anything you do not recognise."
      />

      <SettingsSection
        title="Active sessions"
        description={`${sessions.length} device${sessions.length === 1 ? '' : 's'} signed in, ${others} of them other than this one.`}
      >
        <SessionsPanel sessions={sessions} />
      </SettingsSection>
    </>
  );
}
