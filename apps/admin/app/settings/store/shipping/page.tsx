import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getSession } from '@zerocraft/auth-core'
import { SettingsPageHeader } from '@/components/settings/SettingsPageHeader'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { SettingsForm } from '@/components/settings/SettingsForm'
import { ShippingMethodsEditor } from '@/components/settings/store/ShippingMethodsEditor'
import { saveStoreShippingAction } from '@/lib/settings/actions'
import { getStoreShipping } from '@/lib/settings/data'
import { canEditSettings, getCaller } from '@/lib/settings/authorize'

export const metadata: Metadata = { title: 'Store · Shipping' }

export default async function StoreShippingSettingsPage() {
  const session = await getSession()
  if (!session) redirect('/login')

  const [settings, caller] = await Promise.all([getStoreShipping(), getCaller()])
  const readOnly = !canEditSettings(caller?.role)

  return (
    <>
      <SettingsPageHeader
        title="Store shipping"
        description="The delivery options offered at checkout and what each one costs."
      />

      <SettingsForm action={saveStoreShippingAction} id="store-shipping-form"
      label="Store shipping" readOnly={readOnly}>
        <SettingsSection
          title="Shipping methods"
          description="Rates are stored in paise, so 9900 is ₹99.00."
        >
          <ShippingMethodsEditor methods={settings.methods} readOnly={readOnly} />
        </SettingsSection>
      </SettingsForm>
    </>
  );
}
