import type { Metadata } from 'next'
import { Confetti } from '@phosphor-icons/react/ssr'
import { EmptyState } from '../../../../components/layout/EmptyState'
import { PageHeader } from '../../../../components/layout/PageHeader'

export const metadata: Metadata = { title: 'Support' }

export default function SupportPage() {
  return (
    <div className="zc-list-layout">
      <PageHeader title="Support" description="Tickets raised by clients." />

      <EmptyState
        icon={<Confetti size={20} />}
        title="No open tickets"
        description="Nothing is waiting on the team right now. New tickets land here."
      />
    </div>
  )
}
