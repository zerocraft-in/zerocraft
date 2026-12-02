import type { Metadata } from 'next'
import { Plus, UsersThree } from '@phosphor-icons/react/ssr'
import { EmptyState } from '../../../../components/layout/EmptyState'
import { PageHeader } from '../../../../components/layout/PageHeader'
import { PrimaryAction } from '../../../../components/layout/PrimaryAction'

export const metadata: Metadata = { title: 'Clients' }

export default function ClientsPage() {
  return (
    <div className="zc-list-layout">
      <PageHeader
        title="Clients"
        description="Everyone Zerocraft is delivering for."
        action={
          <PrimaryAction workspace="studio">
            <Plus size={15} weight="bold" aria-hidden="true" />
            Add client
          </PrimaryAction>
        }
      />

      <EmptyState
        icon={<UsersThree size={20} />}
        title="No clients yet"
        description="Add your first client to keep their projects, invoices and support in one place."
      />
    </div>
  )
}
