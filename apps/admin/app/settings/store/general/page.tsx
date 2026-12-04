import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getSession } from '@zerocraft/auth-core'
import { SettingsPageHeader } from '@/components/settings/SettingsPageHeader'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { SettingsCard } from '@/components/settings/SettingsCard'
import { SettingsRow } from '@/components/settings/SettingsRow'
import { SettingsField } from '@/components/settings/SettingsField'
import { SettingsTextarea } from '@/components/settings/SettingsField'
import { SettingsSelect } from '@/components/settings/SettingsField'
import { SettingsForm } from '@/components/settings/SettingsForm'
import { saveStoreGeneralAction } from '@/lib/settings/actions'
import { getStoreGeneral } from '@/lib/settings/data'
import { canEditSettings, getCaller } from '@/lib/settings/authorize'
import { getCallerStore } from '@/lib/permissions/server'
import { CURRENCIES, LOCALES, TIMEZONES } from '@/lib/settings/options'

export const metadata: Metadata = { title: 'Store · General' }

export default async function StoreGeneralSettingsPage() {
  const session = await getSession()
  if (!session) redirect('/login')

  // Tenant identity is explicit (Phase 33 A3): reads are scoped to the
  // caller's verified store and fail closed when it cannot be resolved.
  const [caller, store] = await Promise.all([getCaller(), getCallerStore()])
  const storeId = store?.storeId ?? null
  const settings = await getStoreGeneral(storeId)
  const readOnly = !canEditSettings(caller?.role)

  return (
    <>
      <SettingsPageHeader
        title="Store general"
        description="The shop's identity, customer-facing contact details and regional preferences."
      />

      <SettingsForm action={saveStoreGeneralAction} id="store-general-form"
      label="Store general" readOnly={readOnly}>
        <SettingsSection
          title="Identity"
          description="What customers see on the storefront, receipts and order emails."
        >
          <SettingsCard>
            <SettingsRow label="Store name" htmlFor="store-name">
              <SettingsField
                id="store-name"
                name="name"
                defaultValue={settings.name}
                required
                maxLength={80}
              />
            </SettingsRow>

            <SettingsRow
              label="Description"
              description="A short introduction shown on the storefront and in order emails."
              htmlFor="store-description"
            >
              <SettingsTextarea
                id="store-description"
                name="description"
                defaultValue={settings.description}
                rows={4}
                maxLength={600}
                autoResize
              />
            </SettingsRow>
          </SettingsCard>
        </SettingsSection>

        <SettingsSection
          title="Contact"
          description="Where customers reach you about an order."
        >
          <SettingsCard>
            <SettingsRow
              label="Support email"
              description="Printed on order confirmations and the returns page."
              htmlFor="store-support-email"
            >
              <SettingsField
                id="store-support-email"
                name="supportEmail"
                type="email"
                defaultValue={settings.supportEmail}
                maxLength={160}
              />
            </SettingsRow>

            <SettingsRow label="Support phone" htmlFor="store-support-phone">
              <SettingsField
                id="store-support-phone"
                name="supportPhone"
                type="tel"
                defaultValue={settings.supportPhone}
                maxLength={40}
              />
            </SettingsRow>

            <SettingsRow label="Address" htmlFor="store-address">
              <SettingsTextarea
                id="store-address"
                name="address"
                defaultValue={settings.address}
                rows={3}
                maxLength={240}
                autoResize
              />
            </SettingsRow>
          </SettingsCard>
        </SettingsSection>

        <SettingsSection
          title="Regional preferences"
          description="How prices, dates and the storefront language are formatted."
        >
          <SettingsCard>
            <SettingsRow label="Currency" htmlFor="store-currency">
              <SettingsSelect
                id="store-currency"
                name="currency"
                options={[...CURRENCIES]}
                defaultValue={settings.currency}
              />
            </SettingsRow>

            <SettingsRow label="Timezone" htmlFor="store-timezone">
              <SettingsSelect
                id="store-timezone"
                name="timezone"
                options={[...TIMEZONES]}
                defaultValue={settings.timezone}
              />
            </SettingsRow>

            <SettingsRow label="Locale" htmlFor="store-locale">
              <SettingsSelect
                id="store-locale"
                name="locale"
                options={[...LOCALES]}
                defaultValue={settings.locale}
              />
            </SettingsRow>

            <SettingsRow
              label="Region"
              description="The market the store ships to by default."
              htmlFor="store-region"
            >
              <SettingsField
                id="store-region"
                name="region"
                defaultValue={settings.region}
                maxLength={60}
              />
            </SettingsRow>
          </SettingsCard>
        </SettingsSection>
      </SettingsForm>
    </>
  );
}
