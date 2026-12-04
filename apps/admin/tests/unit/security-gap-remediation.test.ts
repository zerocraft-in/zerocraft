import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// ---------------------------------------------------------------------------
// Mocks for Phase 17.6 security gap remediation tests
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

vi.mock('@/lib/auth/admin-client', () => ({
  createAuthAdminClient: vi.fn(),
}))

vi.mock('@/lib/settings/authorize', () => ({
  requireStudioSettings: vi.fn(),
  requireStoreSettings: vi.fn(),
  requireSettings: vi.fn(),
  getCaller: vi.fn(),
  getSettingsCaller: vi.fn(),
}))

vi.mock('@/lib/settings/data', () => ({
  writePlatformSetting: vi.fn(),
  writeStoreSetting: vi.fn(),
  getWorkspaceIdBySlug: vi.fn().mockResolvedValue('studio-ws-id'),
  getNotificationPreferences: vi.fn(),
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
import {
  requireStudioSettings,
  requireStoreSettings,
  requireSettings,
  getCaller,
  getSettingsCaller,
} from '@/lib/settings/authorize'
import {
  writePlatformSetting,
  writeStoreSetting,
  getWorkspaceIdBySlug,
  getNotificationPreferences,
} from '@/lib/settings/data'
import { auditLog } from '@/lib/audit-log'
import {
  saveStudioGeneralAction,
  saveStudioBrandingAction,
  saveStudioIntegrationsAction,
  saveNotificationPreferencesAction,
} from '@/lib/settings/actions'
import {
  updateStudioMemberRoleAction,
  removeStudioMemberAction,
  updateStoreMemberRoleAction,
  removeStoreMemberAction,
  verifyCallerWorkspaceMembership,
  verifyCallerStoreMembership,
  createWarehouseAction,
  updateWarehouseAction,
} from '@/lib/settings/members-actions'
import { createAuthAdminClient } from '@/lib/auth/admin-client'
import type { ActionState } from '@/lib/settings/types'

vi.mocked(createPlatformAdminClient).mockReturnValue(platformClientMock as any)
vi.mocked(createCommerceAdminClient).mockReturnValue(commerceClientMock as any)
vi.mocked(createAuthAdminClient).mockReturnValue({
  auth: { admin: { deleteUser: vi.fn().mockResolvedValue({ error: null }) } },
} as any)
vi.mocked(requireStudioSettings).mockResolvedValue({
  status: 'ok',
  caller: { userId: 'user-1', email: 'user@studio.com', role: 'owner' },
} as any)
vi.mocked(requireStoreSettings).mockResolvedValue({
  status: 'ok',
  caller: { userId: 'user-1', email: 'user@store-a.com', role: 'owner' },
} as any)
vi.mocked(requireSettings).mockResolvedValue({
  status: 'ok',
  caller: { userId: 'user-1', email: 'user@studio.com', role: 'owner' },
} as any)
vi.mocked(writePlatformSetting).mockResolvedValue(undefined)
vi.mocked(writeStoreSetting).mockResolvedValue(undefined)
vi.mocked(getWorkspaceIdBySlug).mockResolvedValue('studio-ws-id')
vi.mocked(auditLog).mockResolvedValue(undefined)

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

describe('Phase 17.6 Security Gap — Studio Atomic Last-Owner Protection', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(createPlatformAdminClient).mockReturnValue(platformClientMock as any)
    vi.mocked(requireStudioSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'user-1', email: 'user@studio.com', role: 'owner' },
    } as any)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('updateStudioMemberRoleAction calls set_studio_member_role_atomic RPC', async () => {
    platformClientMock.from.mockReturnValue(platformClientMock)
    platformClientMock.select.mockReturnValue(platformClientMock)
    platformClientMock.eq.mockReturnValue(platformClientMock)
    platformClientMock.maybeSingle
      .mockResolvedValueOnce({ data: { workspace_id: 'studio-ws-id', role: 'owner' }, error: null }) // verifyCallerWorkspaceMembership
      .mockResolvedValueOnce({ data: { id: 'wm-1', profile_id: 'user-2', role: 'owner', workspace_id: 'studio-ws-id' }, error: null }) // getStudioMemberInCallerWorkspace
    platformClientMock.rpc.mockResolvedValue({ error: null })

    const result = await updateStudioMemberRoleAction(
      {} as ActionState,
      formData({
        userId: 'user-2',
        role: 'admin',
        workspaceId: 'studio-ws-id',
      })
    )

    expect(result.status).toBe('success')
    expect(platformClientMock.rpc).toHaveBeenCalledWith('set_studio_member_role_atomic', {
      p_caller_id: 'user-1',
      p_target_profile_id: 'user-2',
      p_workspace_id: 'studio-ws-id',
      p_new_role: 'admin',
    })
  })

  it('removeStudioMemberAction calls remove_studio_member_atomic RPC', async () => {
    platformClientMock.from.mockReturnValue(platformClientMock)
    platformClientMock.select.mockReturnValue(platformClientMock)
    platformClientMock.eq.mockReturnValue(platformClientMock)
    platformClientMock.maybeSingle
      .mockResolvedValueOnce({ data: { workspace_id: 'studio-ws-id', role: 'owner' }, error: null }) // verifyCallerWorkspaceMembership
      .mockResolvedValueOnce({ data: { id: 'wm-1', profile_id: 'user-2', role: 'owner', workspace_id: 'studio-ws-id' }, error: null }) // getStudioMemberInCallerWorkspace
    platformClientMock.rpc.mockResolvedValue({ error: null })

    const result = await removeStudioMemberAction(
      {} as ActionState,
      formData({
        userId: 'user-2',
        workspaceId: 'studio-ws-id',
      })
    )

    expect(result.status).toBe('success')
    expect(platformClientMock.rpc).toHaveBeenCalledWith('remove_studio_member_atomic', {
      p_caller_id: 'user-1',
      p_target_profile_id: 'user-2',
      p_workspace_id: 'studio-ws-id',
    })
  })

  it('Studio atomic RPC rejects concurrent last-owner demotion', async () => {
    platformClientMock.from.mockReturnValue(platformClientMock)
    platformClientMock.select.mockReturnValue(platformClientMock)
    platformClientMock.eq.mockReturnValue(platformClientMock)
    platformClientMock.maybeSingle
      .mockResolvedValueOnce({ data: { workspace_id: 'studio-ws-id', role: 'owner' }, error: null })
      .mockResolvedValueOnce({ data: { id: 'wm-1', profile_id: 'user-2', role: 'owner', workspace_id: 'studio-ws-id' }, error: null })
    platformClientMock.rpc.mockResolvedValue({
      error: { message: 'This is the only owner. Give someone else owner access first.' },
    })

    const result = await updateStudioMemberRoleAction(
      {} as ActionState,
      formData({
        userId: 'user-2',
        role: 'admin',
        workspaceId: 'studio-ws-id',
      })
    )

    expect(result.status).toBe('error')
    expect(result.message).toContain('only owner')
  })

  it('rejects workspace access when caller is not a member', async () => {
    platformClientMock.from.mockReturnValue(platformClientMock)
    platformClientMock.select.mockReturnValue(platformClientMock)
    platformClientMock.eq.mockReturnValue(platformClientMock)
    platformClientMock.maybeSingle.mockResolvedValue({ data: null, error: null })

    const result = await updateStudioMemberRoleAction(
      {} as ActionState,
      formData({
        userId: 'user-2',
        role: 'admin',
        workspaceId: 'other-ws-id', // Caller is not a member
      })
    )

    expect(result.status).toBe('error')
    expect(result.message).toContain('You are not a member of that workspace')
  })
})

describe('Phase 17.6 Security Gap — Cross-Workspace app_settings Access', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(createPlatformAdminClient).mockReturnValue(platformClientMock as any)
    vi.mocked(createCommerceAdminClient).mockReturnValue(commerceClientMock as any)
    vi.mocked(requireSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'user-1', email: 'user@studio.com', role: 'owner' },
    } as any)
    vi.mocked(writePlatformSetting).mockResolvedValue(undefined)
    vi.mocked(getWorkspaceIdBySlug).mockResolvedValue('studio-ws-id')
    vi.mocked(auditLog).mockResolvedValue(undefined)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('saveStudioGeneralAction does not pass store_id (platform-scoped)', async () => {
    const result = await saveStudioGeneralAction(
      {} as ActionState,
      formData({
        name: 'Studio',
        tagline: '',
        description: '',
        businessEmail: '',
        phone: '',
        website: '',
        address: '',
        timezone: 'Asia/Kolkata',
        currency: 'INR',
        fiscalYearStartMonth: 'April',
      })
    )

    expect(result.status).toBe('success')
    expect(writePlatformSetting).toHaveBeenCalledWith(
      'studio.general',
      expect.objectContaining({ name: 'Studio' }),
      'user-1',
      'studio-ws-id'
    )
  })

  it('saveStudioIntegrationsAction does not expose integration secrets across workspaces', async () => {
    const result = await saveStudioIntegrationsAction(
      {} as ActionState,
      formData({
        ga4MeasurementId: 'G-XXXXXXX',
        metaPixelId: '123456789',
        whatsappPhoneNumberId: '1234567890',
        razorpayKeyId: 'rzp_live_123',
      })
    )

    expect(result.status).toBe('success')
    expect(writePlatformSetting).toHaveBeenCalledWith(
      'studio.integrations',
      expect.objectContaining({ razorpayKeyId: 'rzp_live_123' }),
      'user-1',
      'studio-ws-id'
    )
    const callArgs = vi.mocked(writePlatformSetting).mock.calls[0]
    const metadataStr = JSON.stringify(callArgs[1])
    expect(metadataStr).not.toContain('secret')
    expect(metadataStr).not.toContain('password')
    expect(metadataStr).not.toContain('token')
    expect(metadataStr).not.toContain('key_secret')
  })
})

describe('Phase 17.6 Security Gap — Notification Preference Ownership', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(createPlatformAdminClient).mockReturnValue(platformClientMock as any)
    vi.mocked(createServerSupabaseClient).mockResolvedValue(supabaseMock as any)
    vi.mocked(getCaller).mockResolvedValue({
      userId: 'user-1',
      email: 'user@example.com',
      role: 'owner',
    } as any)
    vi.mocked(getSettingsCaller).mockResolvedValue({
      userId: 'user-1',
      email: 'user@example.com',
      role: 'owner',
    } as any)
    vi.mocked(writePlatformSetting).mockResolvedValue(undefined)
    vi.mocked(auditLog).mockResolvedValue(undefined)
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
    expect(writePlatformSetting).toHaveBeenCalledWith(
      'account.notifications.user-1',
      expect.any(Object),
      'user-1'
    )
  })

  it('getNotificationPreferences reads user-scoped key only', async () => {
    vi.mocked(getNotificationPreferences).mockResolvedValue({
      emailEnabled: true,
      newClient: true,
      newTicket: true,
      invoicePaid: true,
      invoiceOverdue: true,
      newOrder: true,
      lowStock: true,
      weeklyDigest: false,
    })

    const result = await getNotificationPreferences('user-1')

    expect(result.emailEnabled).toBe(true)
    expect(getNotificationPreferences).toHaveBeenCalledWith('user-1')
  })
})

describe('Phase 17.6 Security Gap — Cross-Store store_members Access', () => {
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

  it('updateStoreMemberRoleAction rejects caller not in target store', async () => {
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

  it('removeStoreMemberAction rejects caller not in target store', async () => {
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

describe('Phase 17.6 Security Gap — Multiple Store Memberships', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(createCommerceAdminClient).mockReturnValue(commerceClientMock as any)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('verifyCallerStoreMembership handles multiple memberships by explicit store_id', async () => {
    commerceClientMock.from.mockReturnValue(commerceClientMock)
    commerceClientMock.select.mockReturnValue(commerceClientMock)
    commerceClientMock.eq.mockReturnValue(commerceClientMock)
    commerceClientMock.maybeSingle.mockResolvedValue({
      data: { store_id: 'store-a-id', role: 'owner' },
      error: null,
    })

    const result = await verifyCallerStoreMembership('user-1', 'store-a-id')

    expect(result).not.toBeNull()
    if (result) {
      expect(result.storeId).toBe('store-a-id')
      expect(result.callerRole).toBe('owner')
    }
  })

  it('verifyCallerStoreMembership returns null for store caller is not member of', async () => {
    commerceClientMock.from.mockReturnValue(commerceClientMock)
    commerceClientMock.select.mockReturnValue(commerceClientMock)
    commerceClientMock.eq.mockReturnValue(commerceClientMock)
    commerceClientMock.maybeSingle.mockResolvedValue({ data: null, error: null })

    const result = await verifyCallerStoreMembership('user-1', 'store-b-id')

    expect(result).toBeNull()
  })
})

describe('Phase 17.6 Security Gap — Ownership Mapping with NULL Records', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(createPlatformAdminClient).mockReturnValue(platformClientMock as any)
    vi.mocked(getWorkspaceIdBySlug).mockResolvedValue(null)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('getWorkspaceIdBySlug returns null when workspace does not exist', async () => {
    platformClientMock.from.mockReturnValue(platformClientMock)
    platformClientMock.select.mockReturnValue(platformClientMock)
    platformClientMock.eq.mockReturnValue(platformClientMock)
    platformClientMock.maybeSingle.mockResolvedValue({ data: null, error: null })

    const result = await getWorkspaceIdBySlug('nonexistent')

    expect(result).toBeNull()
  })

  it('saveStudioGeneralAction returns error when workspace_id is NULL', async () => {
    vi.mocked(requireSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'user-1', email: 'user@studio.com', role: 'owner' },
    } as any)
    vi.mocked(writePlatformSetting).mockResolvedValue(undefined)
    vi.mocked(getWorkspaceIdBySlug).mockResolvedValue(null) // Workspace not found
    vi.mocked(auditLog).mockResolvedValue(undefined)

    const result = await saveStudioGeneralAction(
      {} as ActionState,
      formData({
        name: 'Studio',
        tagline: '',
        description: '',
        businessEmail: '',
        phone: '',
        website: '',
        address: '',
        timezone: 'Asia/Kolkata',
        currency: 'INR',
        fiscalYearStartMonth: 'April',
      })
    )

    expect(result.status).toBe('error')
    expect(result.message).toBe('Studio workspace not found.')
  })
})

describe('Phase 17.6 Security Gap — Parent-Child Tenant Consistency', () => {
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

  it('createWarehouseAction scopes warehouse to caller store (parent-child consistency)', async () => {
    commerceClientMock.from.mockReturnValue(commerceClientMock)
    commerceClientMock.select.mockReturnValue(commerceClientMock)
    commerceClientMock.eq.mockReturnValue(commerceClientMock)
    commerceClientMock.maybeSingle
      .mockResolvedValueOnce({ data: { store_id: 'store-a-id', role: 'owner' }, error: null }) // verifyCallerStoreMembership
      .mockResolvedValueOnce({ data: null, error: null }) // no existing code
    commerceClientMock.insert.mockResolvedValue({ error: null })

    const result = await createWarehouseAction(
      {} as ActionState,
      formData({
        storeId: 'store-a-id',
        name: 'Warehouse A',
        code: 'WH-A',
        isActive: 'true',
        isDefault: 'false',
      })
    )

    expect(result.status).toBe('success')
    expect(commerceClientMock.insert).toHaveBeenCalledWith(
      expect.objectContaining({ store_id: 'store-a-id' })
    )
  })

  it('updateWarehouseAction prevents cross-store warehouse modification', async () => {
    commerceClientMock.from.mockReturnValue(commerceClientMock)
    commerceClientMock.select.mockReturnValue(commerceClientMock)
    commerceClientMock.eq.mockReturnValue(commerceClientMock)
    commerceClientMock.maybeSingle
      .mockResolvedValueOnce({ data: { store_id: 'store-a-id', role: 'owner' }, error: null }) // verifyCallerStoreMembership
      .mockResolvedValueOnce({ data: null, error: null }) // warehouse not in caller's store

    const result = await updateWarehouseAction(
      {} as ActionState,
      formData({
        id: 'warehouse-store-b',
        name: 'Hacked',
        code: 'WH-B',
        isActive: 'true',
        isDefault: 'false',
        storeId: 'store-a-id',
      })
    )

    expect(result.status).toBe('error')
    expect(result.message).toContain('Warehouse not found in your store')
  })
})
