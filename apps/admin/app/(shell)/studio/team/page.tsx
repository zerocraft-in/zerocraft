import type { Metadata } from 'next'
import { Plus, UserCircle } from '@phosphor-icons/react/ssr'
import { EmptyState } from '../../../../components/layout/EmptyState'
import { PageHeader } from '../../../../components/layout/PageHeader'
import { PrimaryAction } from '../../../../components/layout/PrimaryAction'

export const metadata: Metadata = { title: 'Team' }

export default function TeamPage() {
  return (
    <div className="zc-list-layout">
      <PageHeader
        title="Team"
        description="Everyone who can work in the studio."
        action={
          <PrimaryAction workspace="studio">
            <Plus size={15} weight="bold" aria-hidden="true" />
            Invite member
          </PrimaryAction>
        }
      />

      <EmptyState
        icon={<UserCircle size={20} />}
        title="Only you so far"
        description="Invite a teammate so they can pick up clients, invoices and posts."
      />
    </div>
  )
}
