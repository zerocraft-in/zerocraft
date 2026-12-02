import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getSession } from '@zerocraft/auth-core'
import { Key, ShieldWarning } from '@phosphor-icons/react/ssr'
import { SettingsPageHeader } from '@/components/settings/SettingsPageHeader'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { SettingsCard } from '@/components/settings/SettingsCard'
import { SettingsRow } from '@/components/settings/SettingsRow'
import { SettingsField } from '@/components/settings/SettingsField'
import { SettingsForm } from '@/components/settings/SettingsForm'
import { saveStudioIntegrationsAction } from '@/lib/settings/actions'
import { getStudioIntegrations } from '@/lib/settings/data'
import { canEditSettings, getCaller } from '@/lib/settings/authorize'

export const metadata: Metadata = { title: 'Studio · Integrations' }

export default async function StudioIntegrationsSettingsPage() {
  const session = await getSession()
  if (!session) redirect('/login')

  const [settings, caller] = await Promise.all([getStudioIntegrations(), getCaller()])
  const readOnly = !canEditSettings(caller?.role)

  return (
    <>
      <SettingsPageHeader
        title="Studio integrations"
        description="The third-party services the studio site and the admin connect to."
      />

      <SettingsForm
        action={saveStudioIntegrationsAction}
        id="studio-integrations-form"
      label="Studio integrations"
        readOnly={readOnly}
      >
        <SettingsSection
          title="Analytics"
          description="Measurement identifiers only — no scripts are embedded by the admin."
        >
          <SettingsCard>
            <SettingsRow
              label="Google Analytics 4"
              description="The measurement ID, for example G-XXXXXXXXXX."
              htmlFor="studio-ga4"
            >
              <SettingsField
                id="studio-ga4"
                name="ga4MeasurementId"
                defaultValue={settings.ga4MeasurementId}
                maxLength={32}
                className="font-mono"
              />
            </SettingsRow>

            <SettingsRow
              label="Meta Pixel"
              description="The pixel ID used for ad attribution."
              htmlFor="studio-pixel"
            >
              <SettingsField
                id="studio-pixel"
                name="metaPixelId"
                defaultValue={settings.metaPixelId}
                maxLength={32}
                className="zc-font-mono"
              />
            </SettingsRow>
          </SettingsCard>
        </SettingsSection>

        <SettingsSection
          title="Messaging and payments"
          description="Identifiers for the services the studio uses day to day."
        >
          <SettingsCard>
            <SettingsRow
              label="WhatsApp Cloud API"
              description="The phone number ID that sends WhatsApp messages."
              htmlFor="studio-whatsapp"
            >
              <SettingsField
                id="studio-whatsapp"
                name="whatsappPhoneNumberId"
                defaultValue={settings.whatsappPhoneNumberId}
                maxLength={32}
                className="zc-font-mono"
              />
            </SettingsRow>

            <SettingsRow
              label="Razorpay key ID"
              description="The publishable key used for studio invoices."
              htmlFor="studio-razorpay"
            >
              <SettingsField
                id="studio-razorpay"
                name="razorpayKeyId"
                defaultValue={settings.razorpayKeyId}
                maxLength={64}
                className="zc-font-mono"
              />
            </SettingsRow>
          </SettingsCard>
        </SettingsSection>

        <SettingsSection
          title="Secrets"
          description="Where the private half of every integration lives."
        >
          <div className="zc-settings-info-box zc-settings-info-box--warning">
            <span className="zc-settings-info-box__icon">
              <ShieldWarning size={17} weight="fill" aria-hidden="true" />
            </span>
            <div>
              <p className="zc-settings-info-box__title">Secret keys are never stored in the database</p>
              <p className="zc-settings-info-box__description">
                Only public identifiers are saved here. Secret keys, API tokens and webhook secrets
                stay in the server environment (<span className="zc-font-mono">.env.local</span> in
                development, the host&apos;s secret store in production) and are never sent to the
                browser.
              </p>
              <p className="zc-settings-info-box__footer">
                <Key size={13} aria-hidden="true" />
                Environment variables stay server-side.
              </p>
            </div>
          </div>
        </SettingsSection>
      </SettingsForm>
    </>
  );
}
