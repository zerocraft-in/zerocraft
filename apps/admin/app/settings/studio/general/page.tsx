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
import {
  InputGroup,
  InputGroupInput,
  InputGroupAddon,
} from '@/components/ui/inputs'
import { saveStudioGeneralAction } from '@/lib/settings/actions'
import { getStudioGeneral } from '@/lib/settings/data'
import { canEditSettings, getCaller } from '@/lib/settings/authorize'
import { CURRENCIES, MONTHS, TIMEZONES } from '@/lib/settings/options'

export const metadata: Metadata = { title: 'Studio · General' }

export default async function StudioGeneralSettingsPage() {
  const session = await getSession()
  if (!session) redirect('/login')

  const [settings, caller] = await Promise.all([getStudioGeneral(), getCaller()])
  const readOnly = !canEditSettings(caller?.role)

  return (
    <>
      <SettingsPageHeader
        title="Studio general"
        description="The identity, contact details and regional preferences of the studio workspace."
      />

      <SettingsForm action={saveStudioGeneralAction} id="studio-general-form"
      label="Studio general" readOnly={readOnly}>
        <SettingsSection
          title="Identity"
          description="How the studio presents itself to clients and on the public site."
        >
          <SettingsCard>
            <SettingsRow label="Workspace name" htmlFor="studio-name">
              <SettingsField
                id="studio-name"
                name="name"
                defaultValue={settings.name}
                required
                maxLength={80}
              />
            </SettingsRow>

            <SettingsRow
              label="Tagline"
              description="One line that sums up what the studio does."
              htmlFor="studio-tagline"
            >
              <SettingsField
                id="studio-tagline"
                name="tagline"
                defaultValue={settings.tagline}
                maxLength={120}
              />
            </SettingsRow>

            <SettingsRow
              label="Description"
              description="A longer introduction used on proposals and the about page."
              htmlFor="studio-description"
            >
              <SettingsTextarea
                id="studio-description"
                name="description"
                defaultValue={settings.description}
                rows={5}
                maxLength={600}
                autoResize
              />
            </SettingsRow>
          </SettingsCard>
        </SettingsSection>

        <SettingsSection
          title="Contact"
          description="Where clients and the team reach the studio."
        >
          <SettingsCard>
            <SettingsRow
              label="Business email"
              description="The address shown on invoices and contracts."
              htmlFor="studio-business-email"
            >
              <SettingsField
                id="studio-business-email"
                name="businessEmail"
                type="email"
                defaultValue={settings.businessEmail}
                maxLength={160}
              />
            </SettingsRow>

            <SettingsRow label="Phone" htmlFor="studio-phone">
              <SettingsField
                id="studio-phone"
                name="phone"
                type="tel"
                defaultValue={settings.phone}
                maxLength={40}
              />
            </SettingsRow>

            <SettingsRow
              label="Website"
              description="The studio's public site."
              htmlFor="studio-website"
            >
              <InputGroup>
                <InputGroupInput
                  id="studio-website"
                  name="website"
                  type="url"
                  placeholder="https://zerocraft.in"
                  defaultValue={settings.website}
                  maxLength={200}
                />
                {!settings.website?.startsWith('http') && (
                  <InputGroupAddon align="inline-start">https://</InputGroupAddon>
                )}
              </InputGroup>
            </SettingsRow>

            <SettingsRow label="Address" htmlFor="studio-address">
              <SettingsTextarea
                id="studio-address"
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
          title="Preferences"
          description="How dates, money and invoices are formatted for the studio."
        >
          <SettingsCard>
            <SettingsRow label="Timezone" htmlFor="studio-timezone">
              <SettingsSelect
                id="studio-timezone"
                name="timezone"
                options={[...TIMEZONES]}
                defaultValue={settings.timezone}
              />
            </SettingsRow>

            <SettingsRow label="Currency" htmlFor="studio-currency">
              <SettingsSelect
                id="studio-currency"
                name="currency"
                options={[...CURRENCIES]}
                defaultValue={settings.currency}
              />
            </SettingsRow>

            <SettingsRow
              label="Fiscal year starts"
              description="The month invoices and reports count from."
              htmlFor="studio-fiscal"
            >
              <SettingsSelect
                id="studio-fiscal"
                name="fiscalYearStartMonth"
                options={MONTHS.map((month) => ({ value: month, label: month }))}
                defaultValue={settings.fiscalYearStartMonth}
              />
            </SettingsRow>
          </SettingsCard>
        </SettingsSection>
      </SettingsForm>
    </>
  );
}
