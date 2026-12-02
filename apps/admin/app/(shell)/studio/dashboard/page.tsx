import type { Metadata } from 'next'
import { getSession } from '@zerocraft/auth-core'
import { createPlatformAdminClient } from '@zerocraft/database/platform'
import {
  HandWaving,
  Lifebuoy,
  Money,
  NotePencil,
  Robot,
  UsersThree,
} from '@phosphor-icons/react/ssr'

export const metadata: Metadata = { title: 'Studio Dashboard' }

/** "Good morning" / "Good afternoon" / "Good evening" based on server time. */
function getGreeting(date = new Date()) {
  const hour = date.getHours()

  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

/** Start of the current month, for month-to-date queries. */
function getStartOfMonth(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), 1).toISOString()
}

export default async function StudioDashboardPage() {
  const user = await getSession()
  const supabase = createPlatformAdminClient()

  const [clients, openTickets, publishedPosts, paidInvoices] = await Promise.all([
    supabase.from('clients').select('*', { count: 'exact', head: true }),
    supabase
      .from('support_tickets')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'open'),
    supabase
      .from('blog_posts')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'published'),
    supabase
      .from('invoices')
      .select('total_paise')
      .eq('status', 'paid')
      .gte('created_at', getStartOfMonth()),
  ])

  // Amounts are stored in paise; show rupees.
  const revenueRupees = (paidInvoices.data ?? []).reduce(
    (sum, invoice) => sum + (invoice.total_paise ?? 0),
    0
  ) / 100

  const stats = [
    { label: 'Total clients', value: String(clients.count ?? 0), icon: UsersThree },
    {
      label: "This month's revenue",
      value: `₹${revenueRupees.toLocaleString('en-IN')}`,
      icon: Money,
    },
    { label: 'Open tickets', value: String(openTickets.count ?? 0), icon: Lifebuoy },
    { label: 'Published posts', value: String(publishedPosts.count ?? 0), icon: NotePencil },
  ]

  return (
    <div className="zc-studio-overview">
      <div>
        <h1 className="zc-studio-overview__greeting">
          {getGreeting()}, {user?.email}
          <HandWaving size={20} weight="bold" className="zc-studio-overview__emoji" aria-hidden="true" />
        </h1>
        <p className="zc-studio-overview__lede">Here is where the studio stands today.</p>
      </div>

      <div className="zc-studio-overview__stats">
        {stats.map((stat) => {
          const StatIcon = stat.icon

          return (
            <div key={stat.label} className="zc-studio-overview__stat">
              <div className="zc-studio-overview__stat-head">
                <p className="zc-studio-overview__stat-label">{stat.label}</p>
                <StatIcon
                  size={16}
                  weight="bold"
                  className="zc-studio-overview__stat-icon"
                  aria-hidden="true"
                />
              </div>
              <p className="zc-studio-overview__stat-value">
                {stat.value}
              </p>
            </div>
          )
        })}
      </div>

      <div className="zc-studio-overview__card">
        <div
          aria-hidden="true"
          className="zc-studio-overview__card-glow"
        />

        <div className="zc-studio-overview__card-body">
          <div className="zc-studio-overview__card-header">
            <span className="zc-studio-overview__card-avatar">
              <Robot size={17} weight="fill" className="zc-studio-overview__card-avatar-icon" aria-hidden="true" />
            </span>
            <span className="zc-studio-overview__card-title">AI Daily Brief</span>
          </div>
          <p className="zc-studio-overview__card-description">
            AI assistant initializing...
          </p>
        </div>
      </div>
    </div>
  )
}
