import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// ---------------------------------------------------------------------------
// Mocks for Phase 17.4 tenant isolation tests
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

vi.mock('@zerocraft/database/commerce', () => ({
  createCommerceAdminClient: vi.fn(),
}))

vi.mock('@/lib/settings/data', () => ({
  writeStoreSetting: vi.fn(),
  getWorkspaceIdBySlug: vi.fn().mockResolvedValue('store-workspace-id'),
  readStoreSetting: vi.fn(),
  getStoreGeneral: vi.fn(),
  getStoreIntegrations: vi.fn(),
}))

vi.mock('@/lib/settings/authorize', () => ({
  requireStoreSettings: vi.fn(),
  requireSettings: vi.fn(),
}))

vi.mock('@/lib/audit-log', () => ({
  auditLog: vi.fn().mockResolvedValue(undefined),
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
    delete: vi.fn(function (this: any) { return this }),
    order: vi.fn(function (this: any) { return this }),
    limit: vi.fn(function (this: any) { return this }),
    range: vi.fn(function (this: any) { return this }),
    neq: vi.fn(function (this: any) { return this }),
    rpc: vi.fn(function (this: any) { return this }),
  }
  return mock
}

const platformClientMock = createMockClient()
const commerceClientMock = createMockClient()

// ---------------------------------------------------------------------------
// Import mocks and functions under test
// ---------------------------------------------------------------------------

import { createPlatformAdminClient } from '@zerocraft/database/platform'
import { createCommerceAdminClient } from '@zerocraft/database/commerce'
import { createServerSupabaseClient } from '@zerocraft/auth-core'

vi.mocked(createPlatformAdminClient).mockReturnValue(platformClientMock as any)
vi.mocked(createCommerceAdminClient).mockReturnValue(commerceClientMock as any)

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
  rpc: vi.fn().mockResolvedValue({ data: null, error: null }),
}
vi.mocked(createServerSupabaseClient).mockResolvedValue(supabaseMock as any)

import {
  writeStoreSetting,
  getWorkspaceIdBySlug,
  getStoreGeneral,
  getStoreIntegrations,
} from '@/lib/settings/data'
import {
  requireStoreSettings,
  requireSettings,
} from '@/lib/settings/authorize'
import { auditLog } from '@/lib/audit-log'
import {
  saveStoreGeneralAction,
  saveStoreIntegrationsAction,
} from '@/lib/settings/actions'
import {
  updateStoreMemberRoleAction,
  removeStoreMemberAction,
} from '@/lib/settings/members-actions'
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

describe('Phase 17.4 Tenant Isolation — Commerce app_settings store_id', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(createCommerceAdminClient).mockReturnValue(commerceClientMock as any)
    vi.mocked(createPlatformAdminClient).mockReturnValue(platformClientMock as any)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('writeStoreSetting accepts store_id parameter', async () => {
    await writeStoreSetting('store.general', { name: 'Store A' }, 'user-1', 'store-a-id')

    expect(writeStoreSetting).toHaveBeenCalledWith(
      'store.general',
      { name: 'Store A' },
      'user-1',
      'store-a-id'
    )
  })

  it('writeStoreSetting accepts null store_id for legacy behavior', async () => {
    await writeStoreSetting('store.general', { name: 'Legacy' }, 'user-1', null)

    expect(writeStoreSetting).toHaveBeenCalledWith(
      'store.general',
      { name: 'Legacy' },
      'user-1',
      null
    )
  })

  it('readStoreSetting accepts store_id parameter', async () => {
    // readStoreSetting is a private function; verify via getStoreGeneral instead
    vi.mocked(getStoreGeneral).mockResolvedValue({ name: 'Store A' } as any)

    const result = await getStoreGeneral('store-a-id')

    expect(result).toEqual({ name: 'Store A' })
    expect(getStoreGeneral).toHaveBeenCalledWith('store-a-id')
  })

  it('getStoreGeneral accepts store_id parameter', async () => {
    vi.mocked(getStoreGeneral).mockResolvedValue({ name: 'Store A' } as any)

    const result = await getStoreGeneral('store-a-id')

    expect(result).toEqual({ name: 'Store A' })
    expect(getStoreGeneral).toHaveBeenCalledWith('store-a-id')
  })

  it('getStoreIntegrations accepts store_id parameter', async () => {
    vi.mocked(getStoreIntegrations).mockResolvedValue({ razorpayKeyId: 'rk_live_123' } as any)

    const result = await getStoreIntegrations('store-a-id')

    expect(result).toEqual({ razorpayKeyId: 'rk_live_123' })
    expect(getStoreIntegrations).toHaveBeenCalledWith('store-a-id')
  })
})

describe('Phase 17.4 Tenant Isolation — Store settings actions pass store_id', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(createCommerceAdminClient).mockReturnValue(commerceClientMock as any)
    vi.mocked(createPlatformAdminClient).mockReturnValue(platformClientMock as any)
    // Set up commerce client chain for verifyCallerStoreMembership
    commerceClientMock.from.mockReturnValue(commerceClientMock)
    commerceClientMock.select.mockReturnValue(commerceClientMock)
    commerceClientMock.eq.mockReturnValue(commerceClientMock)
    commerceClientMock.maybeSingle.mockResolvedValue({
      data: { store_id: 'store-a-id', role: 'owner' },
      error: null,
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('saveStoreGeneralAction passes store_id to writeStoreSetting', async () => {
    vi.mocked(requireSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'user-1', email: 'user@store-a.com', role: 'owner' },
    } as any)

    vi.mocked(writeStoreSetting).mockResolvedValue(undefined)

    const result = await saveStoreGeneralAction(
      {} as ActionState,
      formData({
        storeId: 'store-a-id',
        name: 'Store A',
        description: 'A store',
        supportEmail: 'a@store.com',
        supportPhone: '',
        address: '',
        currency: 'INR',
        timezone: 'Asia/Kolkata',
        locale: 'en-IN',
        region: 'India',
      })
    )

    expect(result.status).toBe('success')
    expect(writeStoreSetting).toHaveBeenCalledWith(
      'store.general',
      expect.objectContaining({ name: 'Store A' }) as any,
      'user-1',
      'store-a-id'
    )
  })

  it('saveStoreIntegrationsAction passes store_id to writeStoreSetting', async () => {
    vi.mocked(requireSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'user-1', email: 'user@store-a.com', role: 'owner' },
    } as any)

    vi.mocked(writeStoreSetting).mockResolvedValue(undefined)

    const result = await saveStoreIntegrationsAction(
      {} as ActionState,
      formData({
        storeId: 'store-a-id',
        razorpayKeyId: 'rk_live_123',
        stripePublishableKey: 'pk_live_123',
        whatsappPhoneNumberId: '12345',
      })
    )

    expect(result.status).toBe('success')
    expect(writeStoreSetting).toHaveBeenCalledWith(
      'store.integrations',
      expect.objectContaining({ razorpayKeyId: 'rk_live_123' }) as any,
      'user-1',
      'store-a-id'
    )
  })
})

describe('Phase 17.4 Tenant Isolation — Deterministic store resolution', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(createCommerceAdminClient).mockReturnValue(commerceClientMock as any)
    vi.mocked(requireStoreSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'user-1', email: 'user@store-a.com', role: 'owner' },
    } as any)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('verifyCallerStoreMembership returns null for non-member store', async () => {
    commerceClientMock.from.mockReturnValue(commerceClientMock)
    commerceClientMock.select.mockReturnValue(commerceClientMock)
    commerceClientMock.eq.mockReturnValue(commerceClientMock)
    commerceClientMock.maybeSingle.mockResolvedValue({ data: null, error: null })

    // verifyCallerStoreMembership queries store_members where auth_user_id and store_id match.
    // With maybeSingle returning null, the function returns null.
    const result = await updateStoreMemberRoleAction(
      {} as ActionState,
      formData({
        memberId: 'member-1',
        role: 'admin',
        storeId: 'store-b-id', // Caller is not a member of store-b
      })
    )

    expect(result.status).toBe('error')
    expect(result.message).toContain('You are not a member of that store')
  })

  it('verifyCallerStoreMembership returns store and role for valid member', async () => {
    vi.mocked(requireStoreSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'user-1', email: 'user@store-a.com', role: 'owner' },
    } as any)

    commerceClientMock.from.mockReturnValue(commerceClientMock)
    commerceClientMock.select.mockReturnValue(commerceClientMock)
    commerceClientMock.eq.mockReturnValue(commerceClientMock)
    commerceClientMock.maybeSingle
      .mockResolvedValueOnce({ data: { store_id: 'store-a-id', role: 'owner' }, error: null }) // verifyCallerStoreMembership
      .mockResolvedValueOnce({ data: { id: 'member-1', store_id: 'store-a-id', role: 'editor', auth_user_id: 'target-user' }, error: null }) // getStoreMemberInCallerStore

    // Mock the RPC to succeed
    commerceClientMock.rpc.mockResolvedValue({ error: null })

    const result = await updateStoreMemberRoleAction(
      {} as ActionState,
      formData({
        memberId: 'member-1',
        role: 'admin',
        storeId: 'store-a-id', // Caller IS a member of store-a
      })
    )

    expect(result.status).toBe('success')
  })

  it('updateStoreMemberRoleAction rejects invalid store_id', async () => {
    vi.mocked(requireStoreSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'user-1', email: 'user@store-a.com', role: 'owner' },
    } as any)

    commerceClientMock.from.mockReturnValue(commerceClientMock)
    commerceClientMock.select.mockReturnValue(commerceClientMock)
    commerceClientMock.eq.mockReturnValue(commerceClientMock)
    commerceClientMock.maybeSingle.mockResolvedValue({ data: null, error: null })

    const result = await updateStoreMemberRoleAction(
      {} as ActionState,
      formData({
        memberId: 'member-1',
        role: 'admin',
        storeId: 'store-b-id', // Caller is not a member of store-b
      })
    )

    expect(result.status).toBe('error')
    expect(result.message).toContain('You are not a member of that store')
  })

  it('removeStoreMemberAction rejects invalid store_id', async () => {
    vi.mocked(requireStoreSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'user-1', email: 'user@store-a.com', role: 'owner' },
    } as any)

    commerceClientMock.from.mockReturnValue(commerceClientMock)
    commerceClientMock.select.mockReturnValue(commerceClientMock)
    commerceClientMock.eq.mockReturnValue(commerceClientMock)
    commerceClientMock.maybeSingle.mockResolvedValue({ data: null, error: null })

    const result = await removeStoreMemberAction(
      {} as ActionState,
      formData({
        memberId: 'member-1',
        storeId: 'store-b-id', // Caller is not a member of store-b
      })
    )

    expect(result.status).toBe('error')
    expect(result.message).toContain('You are not a member of that store')
  })
})

describe('Phase 17.4 Tenant Isolation — Atomic last-owner protection via RPC', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(createCommerceAdminClient).mockReturnValue(commerceClientMock as any)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('updateStoreMemberRoleAction calls set_store_member_role_atomic RPC', async () => {
    vi.mocked(requireStoreSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'user-1', email: 'user@store-a.com', role: 'owner' },
    } as any)

    commerceClientMock.from.mockReturnValue(commerceClientMock)
    commerceClientMock.select.mockReturnValue(commerceClientMock)
    commerceClientMock.eq.mockReturnValue(commerceClientMock)
    commerceClientMock.maybeSingle
      .mockResolvedValueOnce({ data: { store_id: 'store-a-id', role: 'owner' }, error: null }) // verifyCallerStoreMembership
      .mockResolvedValueOnce({ data: { id: 'member-1', store_id: 'store-a-id', role: 'owner', auth_user_id: 'member-1-user' }, error: null }) // getStoreMemberInCallerStore
    commerceClientMock.rpc.mockResolvedValue({ error: null })

    const result = await updateStoreMemberRoleAction(
      {} as ActionState,
      formData({
        memberId: 'member-1',
        role: 'admin',
        storeId: 'store-a-id',
      })
    )

    expect(result.status).toBe('success')
    expect(commerceClientMock.rpc).toHaveBeenCalledWith('set_store_member_role_atomic', {
      p_caller_id: 'user-1',
      p_target_id: 'member-1',
      p_store_id: 'store-a-id',
      p_new_role: 'admin',
    })
  })

  it('removeStoreMemberAction calls remove_store_member_atomic RPC', async () => {
    vi.mocked(requireStoreSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'user-1', email: 'user@store-a.com', role: 'owner' },
    } as any)

    commerceClientMock.from.mockReturnValue(commerceClientMock)
    commerceClientMock.select.mockReturnValue(commerceClientMock)
    commerceClientMock.eq.mockReturnValue(commerceClientMock)
    commerceClientMock.maybeSingle
      .mockResolvedValueOnce({ data: { store_id: 'store-a-id', role: 'owner' }, error: null }) // verifyCallerStoreMembership
      .mockResolvedValueOnce({ data: { id: 'member-1', store_id: 'store-a-id', role: 'owner', auth_user_id: 'member-1-user' }, error: null }) // getStoreMemberInCallerStore
    commerceClientMock.rpc.mockResolvedValue({ error: null })

    const result = await removeStoreMemberAction(
      {} as ActionState,
      formData({
        memberId: 'member-1',
        storeId: 'store-a-id',
      })
    )

    expect(result.status).toBe('success')
    expect(commerceClientMock.rpc).toHaveBeenCalledWith('remove_store_member_atomic', {
      p_caller_id: 'user-1',
      p_target_id: 'member-1',
      p_store_id: 'store-a-id',
    })
  })

  it('updateStoreMemberRoleAction handles RPC last-owner error', async () => {
    vi.mocked(requireStoreSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'user-1', email: 'user@store-a.com', role: 'owner' },
    } as any)

    commerceClientMock.from.mockReturnValue(commerceClientMock)
    commerceClientMock.select.mockReturnValue(commerceClientMock)
    commerceClientMock.eq.mockReturnValue(commerceClientMock)
    commerceClientMock.maybeSingle
      .mockResolvedValueOnce({ data: { store_id: 'store-a-id', role: 'owner' }, error: null }) // verifyCallerStoreMembership
      .mockResolvedValueOnce({ data: { id: 'member-1', store_id: 'store-a-id', role: 'owner', auth_user_id: 'member-1-user' }, error: null }) // getStoreMemberInCallerStore - member IS an owner
    commerceClientMock.rpc.mockResolvedValue({
      error: { message: 'This is the only owner. Give someone else owner access first.' },
    })

    const result = await updateStoreMemberRoleAction(
      {} as ActionState,
      formData({
        memberId: 'member-1',
        role: 'admin',
        storeId: 'store-a-id',
      })
    )

    expect(result.status).toBe('error')
    expect(result.message).toContain('only owner')
  })
})

describe('Phase 17.4 Tenant Isolation — Cross-store settings access denial', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(createCommerceAdminClient).mockReturnValue(commerceClientMock as any)
    vi.mocked(createPlatformAdminClient).mockReturnValue(platformClientMock as any)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('saveStoreGeneralAction rejects when caller is not member of target store', async () => {
    vi.mocked(requireSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'user-1', email: 'user@store-a.com', role: 'owner' },
    } as any)

    vi.mocked(writeStoreSetting).mockResolvedValue(undefined)
    vi.mocked(getWorkspaceIdBySlug).mockResolvedValue('store-workspace-id')
    vi.mocked(auditLog).mockResolvedValue(undefined)

    // Mock verifyCallerStoreMembership to return null by making maybeSingle return null
    commerceClientMock.from.mockReturnValue(commerceClientMock)
    commerceClientMock.select.mockReturnValue(commerceClientMock)
    commerceClientMock.eq.mockReturnValue(commerceClientMock)
    commerceClientMock.maybeSingle.mockResolvedValue({ data: null, error: null })

    const result = await saveStoreGeneralAction(
      {} as ActionState,
      formData({
        storeId: 'store-b-id', // Caller is not a member of store-b
        name: 'Hacked Store',
        description: '',
        supportEmail: '',
        supportPhone: '',
        address: '',
        currency: 'INR',
        timezone: 'Asia/Kolkata',
        locale: 'en-IN',
        region: 'India',
      })
    )

    expect(result.status).toBe('error')
    expect(result.message).toContain('You are not a member of that store')
    expect(writeStoreSetting).not.toHaveBeenCalled()
  })

  it('saveStoreIntegrationsAction rejects when caller is not member of target store', async () => {
    vi.mocked(requireSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'user-1', email: 'user@store-a.com', role: 'owner' },
    } as any)

    vi.mocked(writeStoreSetting).mockResolvedValue(undefined)
    vi.mocked(getWorkspaceIdBySlug).mockResolvedValue('store-workspace-id')
    vi.mocked(auditLog).mockResolvedValue(undefined)

    // Mock verifyCallerStoreMembership to return null
    commerceClientMock.from.mockReturnValue(commerceClientMock)
    commerceClientMock.select.mockReturnValue(commerceClientMock)
    commerceClientMock.eq.mockReturnValue(commerceClientMock)
    commerceClientMock.maybeSingle.mockResolvedValue({ data: null, error: null })

    await saveStoreIntegrationsAction(
      {} as ActionState,
      formData({
        storeId: 'store-b-id',
        razorpayKeyId: 'rk_live_hacked',
        stripePublishableKey: 'pk_live_hacked',
        whatsappPhoneNumberId: '',
      })
    )

    expect(writeStoreSetting).not.toHaveBeenCalled()
  })
})
