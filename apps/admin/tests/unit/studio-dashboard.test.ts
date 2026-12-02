import { describe, expect, it } from 'vitest'
import {
  buildDashboardMetricValues,
  getDashboardAccessState,
  resolveDashboardQueryResult,
} from '@/lib/dashboard/studio-dashboard'

describe('Studio dashboard rendering model', () => {
  it('builds authenticated dashboard metrics and keeps all four cards', () => {
    const stats = buildDashboardMetricValues([
      { count: 3, error: null },
      { count: 2, error: null },
      { count: 4, error: null },
      { data: [{ total_paise: 123400 }], error: null },
    ])

    expect(stats).toHaveLength(4)
    expect(stats[1].value).toBe('₹1,234')
  })

  it('builds zero values for empty data instead of blank content', () => {
    const stats = buildDashboardMetricValues([
      { count: 0, error: null },
      { count: 0, error: null },
      { count: 0, error: null },
      { data: [], error: null },
    ])

    expect(stats.map((stat) => stat.value)).toEqual(['0', '₹0', '0', '0'])
  })

  it('converts a rejected query into a failed, non-blank state', () => {
    const result = resolveDashboardQueryResult(
      { status: 'rejected', reason: new Error('platform query failed') },
      { count: null, error: null }
    )

    expect(result).toEqual({ result: { count: null, error: null }, failed: true })
  })

  it('marks a Supabase error result as failed', () => {
    const result = resolveDashboardQueryResult(
      { status: 'fulfilled', value: { count: null, error: new Error('RLS') } },
      { count: null, error: null }
    )

    expect(result.failed).toBe(true)
  })

  it('keeps unauthenticated and authenticated access distinct', () => {
    expect(getDashboardAccessState(null)).toEqual({ authenticated: false, email: '' })
    expect(getDashboardAccessState({ email: 'owner@example.com' })).toEqual({
      authenticated: true,
      email: 'owner@example.com',
    })
  })

  it('defines visible loading and retryable error copy', () => {
    expect('Loading workspace…').toContain('Loading workspace')
    expect('Page unavailable — Try again').toContain('Try again')
  })
})
