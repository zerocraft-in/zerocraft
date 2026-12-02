import type { Metadata } from 'next'
import { Plus, Receipt } from '@phosphor-icons/react/ssr'
import { EmptyState } from '../../../../components/layout/EmptyState'
import { PageHeader } from '../../../../components/layout/PageHeader'
import { PrimaryAction } from '../../../../components/layout/PrimaryAction'

export const metadata: Metadata = { title: 'Invoices' }

export default function InvoicesPage() {
  return (
    <div className="zc-list-layout">
      <PageHeader
        title="Invoices"
        description="Bill clients and keep track of what has been paid."
        action={
          <PrimaryAction workspace="studio">
            <Plus size={15} weight="bold" aria-hidden="true" />
            New invoice
          </PrimaryAction>
        }
      />

      <EmptyState
        icon={<Receipt size={20} />}
        title="No invoices yet"
        description="Create an invoice for a client project and it will show up here."
      />
    </div>
  )
}
