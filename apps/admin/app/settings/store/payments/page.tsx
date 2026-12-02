import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getSession } from '@zerocraft/auth-core'
import { SettingsPageHeader } from '@/components/settings/SettingsPageHeader'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { SettingsCard } from '@/components/settings/SettingsCard'
import { SettingsRow } from '@/components/settings/SettingsRow'
import { SettingsField } from '@/components/settings/SettingsField'
import { SettingsSwitch } from '@/components/settings/SettingsSwitch'
import { SettingsForm } from '@/components/settings/SettingsForm'
import { saveStorePaymentsAction } from '@/lib/settings/actions'
import { getStorePayments } from '@/lib/settings/data'
import { canEditSettings, getCaller } from '@/lib/settings/authorize'

export const metadata: Metadata = { title: 'Store · Payments' }

const PROVIDER_NOTES: Record<string, string> = {
  razorpay: 'Cards, UPI and net banking through Razorpay.',
  stripe: 'Cards and wallets through Stripe.',
  cod: 'The customer pays the courier on delivery.',
  cash: 'Paid in person when the order is collected.',
}

export default async function StorePaymentsSettingsPage() {
  const session = await getSession()
  if (!session) redirect('/login')

  const [settings, caller] = await Promise.all([getStorePayments(), getCaller()])
  const readOnly = !canEditSettings(caller?.role)

  return (
    <>
      <SettingsPageHeader
        title="Store payments"
        description="The ways customers can pay. At least one method has to stay enabled."
      />

      <SettingsForm action={saveStorePaymentsAction} id="store-payments-form"
      label="Store payments" readOnly={readOnly}>
        <SettingsSection
          title="Payment methods"
          description="Enabled methods appear at checkout. The method names follow the store's order records."
        >
          <SettingsCard>
            {settings.methods.map((method) => (
              <SettingsRow
                key={method.id}
                label={method.label}
                description={PROVIDER_NOTES[method.id]}
                htmlFor={`enabled-${method.id}`}
              >
                <div className="zc-settings-payments-method">
                  <SettingsSwitch
                    id={`enabled-${method.id}`}
                    name={`enabled_${method.id}`}
                    defaultChecked={method.enabled}
                    disabled={readOnly}
                  />
                  <SettingsField
                    id={`instructions-${method.id}`}
                    name={`instructions_${method.id}`}
                    defaultValue={method.instructions}
                    placeholder="Shown to the customer at checkout (optional)"
                    maxLength={240}
                    disabled={readOnly}
                  />
                </div>
              </SettingsRow>
            ))}
          </SettingsCard>
        </SettingsSection>
      </SettingsForm>
    </>
  );
}
