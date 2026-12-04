import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getSession } from '@zerocraft/auth-core'
import { createPlatformAdminClient } from '@zerocraft/database/platform'
import {
  buildDashboardMetricValues,
  getDashboardAccessState,
  resolveDashboardQueryResult,
  type CountResult,
  type InvoiceResult,
} from '@/lib/dashboard/studio-dashboard'
import { isMockMode } from '@/lib/mock/is-mock-mode'
import { MOCK_CLIENTS, MOCK_SUPPORT_TICKETS, MOCK_PROJECT_TEMPLATES, MOCK_ORDERS } from '@/lib/mock/fixtures'
import {
  HandWaving,
  Lifebuoy,
  Money,
  NotePencil,
  Robot,
  UsersThree,
} from '@phosphor-icons/react/ssr'

export const metadata: Metadata = { title: 'Studio Dashboard' }

type DashboardStat = { label: string; value: string; icon: typeof UsersThree }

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
  if (isMockMode()) {
    const session = await getSession()
    const access = getDashboardAccessState(session)
    if (!access.authenticated) redirect('/login')

    const stats: DashboardStat[] = [
      { label: 'Total clients', value: String(MOCK_CLIENTS.length), icon: UsersThree },
      { label: "This month's revenue", value: '₹0', icon: Money },
      { label: 'Open tickets', value: String(MOCK_SUPPORT_TICKETS.length), icon: Lifebuoy },
      { label: 'Published posts', value: String(MOCK_PROJECT_TEMPLATES.length), icon: NotePencil },
    ]

    return (
      <div className="zc-studio-overview">
        <div>
          <h1 className="zc-studio-overview__greeting">
            {getGreeting()}, {access.email}
            <HandWaving size={20} weight="bold" className="zc-studio-overview__emoji" aria-hidden="true" />
          </h1>
          <p className="zc-studio-overview__lede">Mock dashboard — local development mode.</p>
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
                <p className="zc-studio-overview__stat-value">{stat.value}</p>
              </div>
            )
          })}
        </div>

        <div className="zc-studio-overview__card">
          <div aria-hidden="true" className="zc-studio-overview__card-glow" />
          <div className="zc-studio-overview__card-body">
            <div className="zc-studio-overview__card-header">
              <span className="zc-studio-overview__card-avatar">
                <Robot size={17} weight="fill" className="zc-studio-overview__card-avatar-icon" aria-hidden="true" />
              </span>
              <span className="zc-studio-overview__card-title">AI Daily Brief</span>
            </div>
            <p className="zc-studio-overview__card-description">
              AI assistant is not enabled yet. Dashboard metrics remain available.
            </p>
          </div>
        </div>
      </div>
    )
  }

  const access = getDashboardAccessState(await getSession())
  if (!access.authenticated) redirect('/login')

  let stats: DashboardStat[]
  let hasDataError = false

  try {
    const supabase = createPlatformAdminClient()
    const results = await Promise.allSettled([
      supabase.from('clients').select('*', { count: 'exact', head: true }),
      supabase.from('support_tickets').select('*', { count: 'exact', head: true }).eq('status', 'open'),
      supabase.from('blog_posts').select('*', { count: 'exact', head: true }).eq('status', 'published'),
      supabase.from('invoices').select('total_paise').eq('status', 'paid').gte('created_at', getStartOfMonth()),
    ])

    const safeResults = [
      resolveDashboardQueryResult(results[0] as PromiseSettledResult<CountResult>, { count: null, error: null }),
      resolveDashboardQueryResult(results[1] as PromiseSettledResult<CountResult>, { count: null, error: null }),
      resolveDashboardQueryResult(results[2] as PromiseSettledResult<CountResult>, { count: null, error: null }),
      resolveDashboardQueryResult(results[3] as PromiseSettledResult<InvoiceResult>, { data: null, error: null }),
    ]

    hasDataError = safeResults.some(({ failed }) => failed)
    const icons = [UsersThree, Money, Lifebuoy, NotePencil] as const
    stats = buildDashboardMetricValues(
      safeResults.map(({ result }) => result) as [CountResult, CountResult, CountResult, InvoiceResult]
    ).map((stat, index) => ({ ...stat, icon: icons[index] }))
  } catch {
    stats = [
      { label: 'Total clients', value: '—', icon: UsersThree },
      { label: "This month's revenue", value: '—', icon: Money },
      { label: 'Open tickets', value: '—', icon: Lifebuoy },
      { label: 'Published posts', value: '—', icon: NotePencil },
    ]
    hasDataError = true
  }

  return (
    <div className="zc-studio-overview">
      <div>
        <h1 className="zc-studio-overview__greeting">
          {getGreeting()}, {access.email}
          <HandWaving size={20} weight="bold" className="zc-studio-overview__emoji" aria-hidden="true" />
        </h1>
        <p className="zc-studio-overview__lede">Here is where the studio stands today.</p>
      </div>

      {hasDataError && (
        <div className="zc-studio-overview__error" role="alert">
          Dashboard metrics are temporarily unavailable. Please refresh and try again.
        </div>
      )}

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
            AI assistant is not enabled yet. Dashboard metrics remain available.
          </p>
        </div>
      </div>
    </div>
  )
}
