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
import { saveStoreIntegrationsAction } from '@/lib/settings/actions'
import { getStoreIntegrations } from '@/lib/settings/data'
import { canEditSettings, getCaller } from '@/lib/settings/authorize'
import { getCallerStore } from '@/lib/permissions/server'

export const metadata: Metadata = { title: 'Store · Integrations' }

export default async function StoreIntegrationsSettingsPage() {
  const session = await getSession()
  if (!session) redirect('/login')

  // Tenant identity is explicit (Phase 33 A3): reads are scoped to the
  // caller's verified store and fail closed when it cannot be resolved.
  const [caller, store] = await Promise.all([getCaller(), getCallerStore()])
  const settings = await getStoreIntegrations(store?.storeId ?? null)
  const readOnly = !canEditSettings(caller?.role)

  return (
    <>
      <SettingsPageHeader
        title="Store integrations"
        description="The payment and messaging services the storefront connects to."
      />

      <SettingsForm
        action={saveStoreIntegrationsAction}
        id="store-integrations-form"
      label="Store integrations"
        readOnly={readOnly}
      >
        <SettingsSection
          title="Payments"
          description="Publishable identifiers only — the secret half stays on the server."
        >
          <SettingsCard>
            <SettingsRow
              label="Razorpay key ID"
              description="Used when a customer pays with Razorpay."
              htmlFor="store-razorpay"
            >
              <SettingsField
                id="store-razorpay"
                name="razorpayKeyId"
                defaultValue={settings.razorpayKeyId}
                maxLength={64}
                className="font-mono"
              />
            </SettingsRow>

            <SettingsRow
              label="Stripe publishable key"
              description="The pk_… key the storefront uses to start a payment."
              htmlFor="store-stripe"
            >
              <SettingsField
                id="store-stripe"
                name="stripePublishableKey"
                defaultValue={settings.stripePublishableKey}
                maxLength={120}
                className="zc-font-mono"
              />
            </SettingsRow>
          </SettingsCard>
        </SettingsSection>

        <SettingsSection
          title="Messaging"
          description="Order updates sent over WhatsApp Business."
        >
          <SettingsCard>
            <SettingsRow
              label="WhatsApp Cloud API"
              description="The phone number ID that sends order messages."
              htmlFor="store-whatsapp"
            >
              <SettingsField
                id="store-whatsapp"
                name="whatsappPhoneNumberId"
                defaultValue={settings.whatsappPhoneNumberId}
                maxLength={32}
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
                Only public identifiers are saved here. The commerce project&apos;s
                <span className="zc-font-mono"> COMMERCE_*</span> secrets stay in the server
                environment and are never bundled into the browser.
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
