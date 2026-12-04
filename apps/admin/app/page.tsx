import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { getSession } from '@zerocraft/auth-core'
import { createPlatformAdminClient } from '@zerocraft/database/platform'
import { createCommerceAdminClient } from '@zerocraft/database/commerce'
import { WorkspacePicker } from '../components/workspace/WorkspacePicker'
import { isMockMode } from '@/lib/mock/is-mock-mode'
import { MOCK_CLIENTS, MOCK_PRODUCTS, MOCK_ORDERS, MOCK_STORE_CUSTOMERS } from '@/lib/mock/fixtures'
import { getMockSession } from '@/lib/mock/session'

export const metadata: Metadata = { title: 'Workspaces' }

export default async function WorkspacesPage() {
  if (isMockMode()) {
    const session = getMockSession()
    return (
      <WorkspacePicker
        email={session.user.email}
        studio={{
          clients: MOCK_CLIENTS.length,
          invoices: 2,
          posts: 2,
        }}
        store={{
          products: MOCK_PRODUCTS.length,
          orders: MOCK_ORDERS.length,
          customers: MOCK_STORE_CUSTOMERS.length,
        }}
      />
    )
  }

  const session = await getSession()
  if (!session) redirect('/login')

  const platform = createPlatformAdminClient()
  const commerce = createCommerceAdminClient()

  const [clients, openInvoices, posts, products, orders, customers] = await Promise.all([
    platform.from('clients').select('*', { count: 'exact', head: true }),
    platform
      .from('invoices')
      .select('*', { count: 'exact', head: true })
      .in('status', ['draft', 'sent', 'overdue']),
    platform
      .from('blog_posts')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'published'),
    commerce.from('products').select('*', { count: 'exact', head: true }),
    commerce.from('orders').select('*', { count: 'exact', head: true }),
    commerce.from('store_customers').select('*', { count: 'exact', head: true }),
  ])

  return (
    <WorkspacePicker
      email={session.email ?? ''}
      studio={{
        clients: clients.count ?? 0,
        invoices: openInvoices.count ?? 0,
        posts: posts.count ?? 0,
      }}
      store={{
        products: products.count ?? 0,
        orders: orders.count ?? 0,
        customers: customers.count ?? 0,
      }}
    />
  )
}
