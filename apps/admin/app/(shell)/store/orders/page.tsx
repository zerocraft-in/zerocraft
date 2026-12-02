import type { Metadata } from 'next'
import { ClipboardText } from '@phosphor-icons/react/ssr'
import { EmptyState } from '../../../../components/layout/EmptyState'
import { PageHeader } from '../../../../components/layout/PageHeader'

export const metadata: Metadata = { title: 'Orders' }

export default function OrdersPage() {
  return (
    <div className="zc-list-layout">
      <PageHeader title="Orders" description="Every order placed in the store." />

      <EmptyState
        icon={<ClipboardText size={20} />}
        title="No orders yet"
        description="Orders show up here the moment someone checks out."
      />
    </div>
  )
}
