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
import { saveStoreInventoryAction } from '@/lib/settings/actions'
import { getLowStockProducts, getStoreInventory } from '@/lib/settings/data'
import { canEditSettings, getCaller } from '@/lib/settings/authorize'
import { getCallerStore } from '@/lib/permissions/server'

export const metadata: Metadata = { title: 'Store · Inventory' }

export default async function StoreInventorySettingsPage() {
  const session = await getSession()
  if (!session) redirect('/login')

  // Tenant identity is explicit (Phase 33 A3): reads are scoped to the
  // caller's verified store and fail closed when it cannot be resolved.
  const [caller, store] = await Promise.all([getCaller(), getCallerStore()])
  const storeId = store?.storeId ?? null
  const settings = await getStoreInventory(storeId)
  const readOnly = !canEditSettings(caller?.role)

  const lowStock = await getLowStockProducts(settings.lowStockThreshold, storeId).catch(() => [])

  return (
    <>
      <SettingsPageHeader
        title="Store inventory"
        description="How stock is tracked, and what counts as low stock in the store."
      />

      <SettingsForm action={saveStoreInventoryAction} id="store-inventory-form"
      label="Store inventory" readOnly={readOnly}>
        <SettingsSection
          title="Tracking"
          description="Applies to every product that has inventory tracking turned on."
        >
          <SettingsCard>
            <SettingsRow
              label="Track inventory"
              description="Reduce stock automatically when an order is placed."
              htmlFor="track-inventory"
            >
              <SettingsSwitch
                id="track-inventory"
                name="trackInventory"
                defaultChecked={settings.trackInventory}
                disabled={readOnly}
              />
            </SettingsRow>

            <SettingsRow
              label="Low stock threshold"
              description="Products at or below this quantity are flagged as low stock."
              htmlFor="low-stock-threshold"
            >
              <SettingsField
                id="low-stock-threshold"
                name="lowStockThreshold"
                type="number"
                min={0}
                max={100000}
                step={1}
                align="end"
                defaultValue={settings.lowStockThreshold}
              />
            </SettingsRow>

            <SettingsRow
              label="Allow backorders"
              description="Customers can order a product that is out of stock."
              htmlFor="allow-backorders"
            >
              <SettingsSwitch
                id="allow-backorders"
                name="allowBackorders"
                defaultChecked={settings.allowBackorders}
                disabled={readOnly}
              />
            </SettingsRow>

            <SettingsRow
              label="Hide sold out products"
              description="Products with no stock are not listed in the storefront."
              htmlFor="hide-sold-out"
            >
              <SettingsSwitch
                id="hide-sold-out"
                name="hideSoldOut"
                defaultChecked={settings.hideSoldOut}
                disabled={readOnly}
              />
            </SettingsRow>
          </SettingsCard>
        </SettingsSection>
      </SettingsForm>

      <SettingsSection
        title="Low stock"
        description={`Active products at or below ${settings.lowStockThreshold} units.`}
      >
        <SettingsCard>
          {lowStock.length === 0 ? (
            <p className="zc-settings-empty">No active product is below the threshold.</p>
          ) : (
            lowStock.map((product) => (
              <div key={product.id} className="zc-settings-low-stock-row">
                <div className="zc-settings-low-stock-row__info">
                  <p className="zc-settings-low-stock-row__name">{product.name}</p>
                  <p className="zc-settings-low-stock-row__subtitle">
                    {product.sku || 'No SKU'} · threshold {product.low_stock_threshold}
                  </p>
                </div>
                <span className="zc-settings-low-stock-row__count">
                  {product.stock_quantity} left
                </span>
              </div>
            ))
          )}
        </SettingsCard>
      </SettingsSection>
    </>
  );
}
