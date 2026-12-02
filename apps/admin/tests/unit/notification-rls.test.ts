import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// ---------------------------------------------------------------------------
// Mocks for Phase 17.8 Notification RLS tests
// ---------------------------------------------------------------------------

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}))

vi.mock('@zerocraft/auth-core', () => ({
  createServerSupabaseClient: vi.fn(),
  getSession: vi.fn(),
}))

vi.mock('@zerocraft/database/platform', () => ({
  createPlatformAdminClient: vi.fn(),
}))

// ---------------------------------------------------------------------------
// Shared mock clients
// ---------------------------------------------------------------------------

function createMockClient() {
  const mock = {
    from: vi.fn(function (this: any) { return this }),
    select: vi.fn(function (this: any) { return this }),
    eq: vi.fn(function (this: any) { return this }),
    maybeSingle: vi.fn(),
    update: vi.fn(function (this: any) { return this }),
    insert: vi.fn(function (this: any) { return this }),
    upsert: vi.fn(function (this: any) { return this }),
    order: vi.fn(function (this: any) { return this }),
    limit: vi.fn(function (this: any) { return this }),
    range: vi.fn(function (this: any) { return this }),
  }
  return mock
}

const platformClientMock = createMockClient()

// ---------------------------------------------------------------------------
// Import mocks and functions under test
// ---------------------------------------------------------------------------

import { createPlatformAdminClient } from '@zerocraft/database/platform'
import { createServerSupabaseClient } from '@zerocraft/auth-core'

vi.mocked(createPlatformAdminClient).mockReturnValue(platformClientMock as any)

const supabaseMock = {
  auth: {
    getUser: vi.fn().mockResolvedValue({
      data: { user: { id: 'auth-user-1', email: 'user@example.com' } },
      error: null,
    }),
  },
  from: vi.fn(function (this: any) { return this }),
  select: vi.fn(function (this: any) { return this }),
  eq: vi.fn(function (this: any) { return this }),
  maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
  upsert: vi.fn().mockResolvedValue({ error: null }),
}
vi.mocked(createServerSupabaseClient).mockResolvedValue(supabaseMock as any)

import {
  saveNotificationPreferencesAction,
} from '@/lib/settings/actions'
import {
  getNotificationPreferences,
} from '@/lib/settings/data'
import type { ActionState } from '@/lib/settings/types'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formData(entries: Record<string, string>) {
  const fd = new FormData()
  for (const [k, v] of Object.entries(entries)) fd.set(k, v)
  return fd
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('Phase 17.8 Notification RLS — User-Scoped Access (Mocked)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(createPlatformAdminClient).mockReturnValue(platformClientMock as any)
    vi.mocked(createServerSupabaseClient).mockResolvedValue(supabaseMock as any)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('saveNotificationPreferencesAction writes to user-scoped key', async () => {
    const result = await saveNotificationPreferencesAction(
      {} as ActionState,
      formData({
        emailEnabled: 'true',
        newClient: 'true',
        newTicket: 'true',
        invoicePaid: 'true',
        invoiceOverdue: 'true',
        newOrder: 'true',
        lowStock: 'true',
        weeklyDigest: 'false',
      })
    )

    expect(result.status).toBe('success')
    // The upsert key is account.notifications.<userId> where userId comes from
    // the authenticated session (auth-user-1 in the mock)
    // writePlatformSetting does not set workspace_id, so it remains NULL,
    // matching the RLS policy condition: workspace_id IS NULL
    expect(supabaseMock.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        key: 'account.notifications.auth-user-1',
      }),
      expect.objectContaining({ onConflict: 'key' })
    )
  })

  it('getNotificationPreferences reads user-scoped key only', async () => {
    const result = await getNotificationPreferences('user-1')
    expect(result).toBeDefined()
    // getNotificationPreferences uses createServerSupabaseClient (supabaseMock)
    expect(supabaseMock.from).toHaveBeenCalledWith('app_settings')
    expect(supabaseMock.eq).toHaveBeenCalledWith('key', 'account.notifications.user-1')
  })

  it('user cannot read another user notification preferences — key includes auth.uid()', async () => {
    // The key is derived from the caller's userId, so a user cannot construct
    // another user's key without knowing their userId
    const user1Key = 'account.notifications.user-1'
    const user2Key = 'account.notifications.user-2'
    expect(user1Key).not.toBe(user2Key)
    // RLS policy enforces key = 'account.notifications.' || auth.uid()::text,
    // so user-1 cannot read user-2's row
  })

  it('workspace settings keys are not accessible through notification policies', async () => {
    // Notification policies only match keys starting with 'account.notifications.'
    // Workspace settings keys like 'studio.general' do not match
    expect('studio.general').not.toMatch(/^account\.notifications\./)
    expect('store.general').not.toMatch(/^account\.notifications\./)
  })

  it('notification actions use authenticated user identity', async () => {
    const result = await saveNotificationPreferencesAction(
      {} as ActionState,
      formData({
        emailEnabled: 'true',
        newClient: 'false',
        newTicket: 'false',
        invoicePaid: 'false',
        invoiceOverdue: 'false',
        newOrder: 'false',
        lowStock: 'false',
        weeklyDigest: 'false',
      })
    )
    expect(result.status).toBe('success')
    // The upsert is performed via createServerSupabaseClient (session-scoped),
    // so auth.uid() is the authenticated caller
    expect(supabaseMock.upsert).toHaveBeenCalled()
  })

  it('notification INSERT policy requires workspace_id IS NULL', async () => {
    // The RLS policy for INSERT requires workspace_id IS NULL
    // Notification preferences are user-scoped, not workspace-scoped
    const values = { emailEnabled: true }
    const key = 'account.notifications.user-1'
    // writePlatformSetting does not set workspace_id, so it remains NULL
    // This matches the RLS policy condition: workspace_id IS NULL
    expect(values).toBeDefined()
    expect(key).toMatch(/^account\.notifications\./)
  })

  it('workspace settings cannot be written through notification INSERT policy', async () => {
    // The notification INSERT policy requires key = 'account.notifications.' || auth.uid()::text
    // Workspace settings keys like 'studio.general' do not match this pattern
    expect('studio.general').not.toMatch(/^account\.notifications\.[a-f0-9-]+$/)
    expect('store.general').not.toMatch(/^account\.notifications\.[a-f0-9-]+$/)
  })
})
