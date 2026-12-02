import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getSession } from '@zerocraft/auth-core'
import { CheckCircle, ShieldCheck, Warning } from '@phosphor-icons/react/ssr'
import { SettingsPageHeader } from '@/components/settings/SettingsPageHeader'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { SettingsCard } from '@/components/settings/SettingsCard'
import { SettingsRow } from '@/components/settings/SettingsRow'
import { PasswordCard } from '@/components/settings/account/PasswordCard'
import { MfaPanel } from '@/components/settings/account/MfaPanel'
import { getHasPassword, getMfaFactors } from '@/lib/settings/sessions'

export const metadata: Metadata = { title: 'Security' }

export default async function SecuritySettingsPage() {
  const session = await getSession()
  if (!session) redirect('/login')

  const [factors, hasPassword] = await Promise.all([
    getMfaFactors().catch(() => []),
    getHasPassword().catch(() => false),
  ])
  const aal = (session.user_metadata?.aal as string | undefined) ?? 'aal1'

  const checks = [
    {
      label: 'Email verified',
      ok: Boolean(session.email_confirmed_at),
      detail: session.email_confirmed_at
        ? 'Your email address is confirmed.'
        : 'Confirm your address so we know it belongs to you.',
    },
    {
      label: 'Authenticator app',
      ok: factors.length > 0,
      detail:
        factors.length > 0
          ? 'A second factor is required when you sign in.'
          : 'Add a second factor to protect your account.',
    },
    {
      label: 'Password set',
      ok: hasPassword,
      detail: hasPassword
        ? 'You can sign in with your password.'
        : 'You sign in with a one-time code sent to your inbox.',
    },
  ]

  return (
    <>
      <SettingsPageHeader
        title="Security"
        description="Your password, your second factor and how strong your sign-in is."
      />

      <SettingsSection
        title="Security status"
        description="A quick read on how your account is protected right now."
      >
        <SettingsCard>
          {checks.map((check) => (
            <SettingsRow key={check.label} label={check.label} description={check.detail}>
              <span className={`zc-settings-status-badge ${check.ok ? 'zc-settings-status-badge--ok' : 'zc-settings-status-badge--warn'}`}>
                {check.ok ? (
                  <CheckCircle size={13} weight="fill" aria-hidden="true" />
                ) : (
                  <Warning size={13} weight="fill" aria-hidden="true" />
                )}
                {check.ok ? 'Good' : 'Needs attention'}
              </span>
            </SettingsRow>
          ))}

          <SettingsRow
            label="Assurance level"
            description="How strongly this session is authenticated."
          >
            <span className="zc-settings-status-badge zc-settings-status-badge--neutral">
              <ShieldCheck size={13} aria-hidden="true" />
              {aal}
            </span>
          </SettingsRow>
        </SettingsCard>
      </SettingsSection>

      <SettingsSection
        title="Password"
        description="Set or change the password on your account. Password changes keep your current session signed in."
      >
        <PasswordCard hasPassword={hasPassword} />
      </SettingsSection>

      <SettingsSection
        title="Multi-factor authentication"
        description="Require a code from an authenticator app in addition to your email code."
      >
        <MfaPanel factors={factors} />
      </SettingsSection>
    </>
  );
}
