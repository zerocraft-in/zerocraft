import type { Metadata } from 'next'
import { Users } from '@phosphor-icons/react/ssr'
import { EmptyState } from '../../../../components/layout/EmptyState'
import { PageHeader } from '../../../../components/layout/PageHeader'

export const metadata: Metadata = { title: 'Customers' }

export default function StoreCustomersPage() {
  return (
    <div className="zc-list-layout">
      <PageHeader title="Customers" description="Everyone who has shopped in the store." />

      <EmptyState
        icon={<Users size={20} />}
        title="No customers yet"
        description="A customer record is created automatically the first time someone orders."
      />
    </div>
  )
}
