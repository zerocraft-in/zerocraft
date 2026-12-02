import type { Metadata } from 'next'
import { Plus, ShoppingBag } from '@phosphor-icons/react/ssr'
import { EmptyState } from '../../../../components/layout/EmptyState'
import { PageHeader } from '../../../../components/layout/PageHeader'
import { PrimaryAction } from '../../../../components/layout/PrimaryAction'

export const metadata: Metadata = { title: 'Products' }

export default function ProductsPage() {
  return (
    <div className="zc-list-layout">
      <PageHeader
        title="Products"
        description="Everything listed in the Zerocraft store."
        action={
          <PrimaryAction workspace="store">
            <Plus size={15} weight="bold" aria-hidden="true" />
            Add product
          </PrimaryAction>
        }
      />

      <EmptyState
        icon={<ShoppingBag size={20} />}
        title="No products yet"
        description="Add your first product to start selling."
      />
    </div>
  )
}
