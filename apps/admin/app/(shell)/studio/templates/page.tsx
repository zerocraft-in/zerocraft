import type { Metadata } from 'next'
import { Plus, Stack } from '@phosphor-icons/react/ssr'
import { EmptyState } from '../../../../components/layout/EmptyState'
import { PageHeader } from '../../../../components/layout/PageHeader'
import { PrimaryAction } from '../../../../components/layout/PrimaryAction'

export const metadata: Metadata = { title: 'Templates' }

export default function TemplatesPage() {
  return (
    <div className="zc-list-layout">
      <PageHeader
        title="Templates"
        description="Reusable project setups for faster builds."
        action={
          <PrimaryAction workspace="studio">
            <Plus size={15} weight="bold" aria-hidden="true" />
            Add template
          </PrimaryAction>
        }
      />

      <EmptyState
        icon={<Stack size={20} />}
        title="No templates yet"
        description="Save a project setup once and reuse it on the next build."
      />
    </div>
  )
}
