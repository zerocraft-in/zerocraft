import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getSession } from '@zerocraft/auth-core'
import { SettingsPageHeader } from '@/components/settings/SettingsPageHeader'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { WarehousesPanel } from '@/components/settings/store/WarehousesPanel'
import {
  createWarehouseAction,
  deleteWarehouseAction,
  setDefaultWarehouseAction,
  updateWarehouseAction,
} from '@/lib/settings/members-actions'
import { getWarehouses } from '@/lib/settings/data'
import { canEditSettings, getCaller } from '@/lib/settings/authorize'

export const metadata: Metadata = { title: 'Store · Warehouses' }

export default async function StoreWarehousesSettingsPage() {
  const session = await getSession()
  if (!session) redirect('/login')

  const [warehouses, caller] = await Promise.all([getWarehouses(), getCaller()])
  const readOnly = !canEditSettings(caller?.role)

  return (
    <>
      <SettingsPageHeader
        title="Store warehouses"
        description="Where stock is kept. One warehouse is the default for new orders."
      />

      <SettingsSection
        title="Warehouses"
        description="Addresses are shown on packing slips and shipping labels."
      >
        <WarehousesPanel
          warehouses={warehouses}
          readOnly={readOnly}
          actions={{
            create: createWarehouseAction,
            update: updateWarehouseAction,
            setDefault: setDefaultWarehouseAction,
            remove: deleteWarehouseAction,
          }}
        />
      </SettingsSection>
    </>
  );
}
