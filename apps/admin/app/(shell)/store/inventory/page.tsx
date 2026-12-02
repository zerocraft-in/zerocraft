import type { Metadata } from 'next'
import { Package } from '@phosphor-icons/react/ssr'
import { EmptyState } from '../../../../components/layout/EmptyState'
import { PageHeader } from '../../../../components/layout/PageHeader'

export const metadata: Metadata = { title: 'Inventory' }

export default function InventoryPage() {
  return (
    <div className="zc-list-layout">
      <PageHeader title="Inventory" description="Stock levels for every tracked product." />

      <EmptyState
        icon={<Package size={20} />}
        title="No stock tracked yet"
        description="Turn on inventory tracking for a product and its stock level shows up here."
      />
    </div>
  )
}
