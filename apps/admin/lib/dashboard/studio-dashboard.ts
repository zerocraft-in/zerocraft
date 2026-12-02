export type CountResult = { count: number | null; error: unknown | null }
export type InvoiceResult = {
  data: Array<{ total_paise: number | null }> | null
  error: unknown | null
}

export type DashboardQueryResult = CountResult | InvoiceResult

export function resolveDashboardQueryResult<T extends DashboardQueryResult>(
  result: PromiseSettledResult<T>,
  fallback: T
): { result: T; failed: boolean } {
  if (result.status === 'rejected') return { result: fallback, failed: true }
  return { result: result.value, failed: Boolean(result.value.error) }
}

export function getDashboardAccessState(user: { email?: string | null } | null) {
  return user
    ? { authenticated: true, email: user.email ?? '' }
    : { authenticated: false, email: '' }
}

export function buildDashboardMetricValues(
  results: [CountResult, CountResult, CountResult, InvoiceResult]
) {
  const [clients, openTickets, publishedPosts, paidInvoices] = results
  const revenueRupees = (paidInvoices.data ?? []).reduce(
    (sum, invoice) => sum + (invoice.total_paise ?? 0),
    0
  ) / 100

  return [
    { label: 'Total clients', value: String(clients.count ?? 0) },
    { label: "This month's revenue", value: `₹${revenueRupees.toLocaleString('en-IN')}` },
    { label: 'Open tickets', value: String(openTickets.count ?? 0) },
    { label: 'Published posts', value: String(publishedPosts.count ?? 0) },
  ]
}
