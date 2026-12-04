import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// ---------------------------------------------------------------------------
// Mocks for Phase 21 IDOR remediation tests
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

// Mock the authorize module so requireStoreSettings/requireStudioSettings are vi.fn()
vi.mock('@/lib/settings/authorize', () => ({
  requireStoreSettings: vi.fn(),
  requireStudioSettings: vi.fn(),
  requireSettings: vi.fn(),
  getCaller: vi.fn(),
  getSettingsCaller: vi.fn(),
  requireWorkspaceAccess: vi.fn(),
  requireSystemAdmin: vi.fn(),
  canEditSettings: vi.fn(),
}))

// Mock the data module so writePlatformSetting/writeStoreSetting/getWorkspaceIdBySlug are vi.fn()
vi.mock('@/lib/settings/data', () => ({
  writePlatformSetting: vi.fn(),
  writeStoreSetting: vi.fn(),
  getWorkspaceIdBySlug: vi.fn(),
}))

// Mock the members-actions module — keep real action functions, override verification helpers
vi.mock('@/lib/settings/members-actions', async (importOriginal) => {
  const actual = await importOriginal() as any
  return {
    ...actual,
    verifyCallerStoreMembership: vi.fn(),
    verifyCallerWorkspaceMembership: vi.fn(),
  }
})

// Mock permissions for blog actions
vi.mock('@/lib/permissions/server', () => ({
  requirePermission: vi.fn(),
  requireWorkspaceAccess: vi.fn(),
  getCaller: vi.fn(),
  getUserPermissions: vi.fn(),
  requirePermissionOrThrow: vi.fn(),
}))

// Mock audit log — use real implementation so tests can verify insert calls
vi.mock('@/lib/audit-log', async (importOriginal) => {
  const actual = await importOriginal() as Record<string, unknown>
  return { ...actual }
})

// Mock auth admin client
vi.mock('@/lib/auth/admin-client', () => ({
  createAuthAdminClient: vi.fn(),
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
import { createAuthAdminClient } from '@/lib/auth/admin-client'
import { getWorkspaceIdBySlug } from '@/lib/settings/data'
import {
  requireStoreSettings,
  requireStudioSettings,
  requireSettings,
} from '@/lib/settings/authorize'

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
}
vi.mocked(createServerSupabaseClient).mockResolvedValue(supabaseMock as any)

import {
  updateStoreMemberRoleAction,
  removeStoreMemberAction,
  inviteStoreMemberAction,
  updateStudioMemberRoleAction,
  removeStudioMemberAction,
  createWarehouseAction,
  updateWarehouseAction,
  setDefaultWarehouseAction,
  deleteWarehouseAction,
  verifyCallerStoreMembership,
  verifyCallerWorkspaceMembership,
} from '@/lib/settings/members-actions'
import {
  updateBlogAction,
  deleteBlogAction,
  toggleBlogStatusAction,
} from '@/lib/blog/actions'
import { auditLog } from '@/lib/audit-log'
import { ROLE_VALUES } from '@/lib/settings/options'
import type { ActionState } from '@/lib/settings/types'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formData(entries: Record<string, string>) {
  const fd = new FormData()
  for (const [k, v] of Object.entries(entries)) fd.set(k, v)
  return fd
}

function mockStudioCaller() {
  vi.mocked(requireSettings).mockResolvedValue({
    status: 'ok',
    caller: { userId: 'user-1', email: 'user@studio.com', role: 'owner' },
  } as any)
  vi.mocked(getWorkspaceIdBySlug).mockResolvedValue('studio-ws-id')
}

function mockStoreCaller() {
  vi.mocked(requireSettings).mockResolvedValue({
    status: 'ok',
    caller: { userId: 'user-1', email: 'user@store-a.com', role: 'owner' },
  } as any)
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('Phase 17.2 IDOR Remediation — Store Members', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(createPlatformAdminClient).mockReturnValue(platformClientMock as any)
    vi.mocked(createCommerceAdminClient).mockReturnValue(commerceClientMock as any)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('denies cross-store member role update — target not in caller store', async () => {
    vi.mocked(requireStoreSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'caller-user-a', email: 'caller@store-a.com', role: 'owner' },
    } as any)

    commerceClientMock.from.mockReturnValue(commerceClientMock)
    commerceClientMock.select.mockReturnValue(commerceClientMock)
    commerceClientMock.eq.mockReturnValue(commerceClientMock)
    commerceClientMock.maybeSingle.mockResolvedValueOnce({
      data: { store_id: 'store-a-id', role: 'owner' },
      error: null,
    })
    commerceClientMock.maybeSingle.mockResolvedValueOnce({ data: null, error: null })

    const result = await updateStoreMemberRoleAction(
      {} as ActionState,
      formData({ memberId: 'member-from-store-b', role: 'admin', storeId: 'store-a-id' })
    )

    expect(result.status).toBe('error')
    expect(result.message).toContain('Member not found in your store')
  })

  it('denies cross-store member removal — target not in caller store', async () => {
    vi.mocked(requireStoreSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'caller-user-a', email: 'caller@store-a.com', role: 'owner' },
    } as any)

    commerceClientMock.from.mockReturnValue(commerceClientMock)
    commerceClientMock.select.mockReturnValue(commerceClientMock)
    commerceClientMock.eq.mockReturnValue(commerceClientMock)
    commerceClientMock.maybeSingle.mockResolvedValueOnce({
      data: { store_id: 'store-a-id', role: 'owner' },
      error: null,
    })
    commerceClientMock.maybeSingle.mockResolvedValueOnce({ data: null, error: null })

    const result = await removeStoreMemberAction(
      {} as ActionState,
      formData({ memberId: 'member-from-store-b', storeId: 'store-a-id' })
    )

    expect(result.status).toBe('error')
    expect(result.message).toContain('Member not found in your store')
  })

  it('allows store member role update when target is in caller store', async () => {
    vi.mocked(requireStoreSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'caller-user-a', email: 'caller@store-a.com', role: 'owner' },
    } as any)

    commerceClientMock.from.mockReturnValue(commerceClientMock)
    commerceClientMock.select.mockReturnValue(commerceClientMock)
    commerceClientMock.eq.mockReturnValue(commerceClientMock)
    commerceClientMock.maybeSingle
      .mockResolvedValueOnce({ data: { store_id: 'store-a-id', role: 'owner' }, error: null })
      .mockResolvedValueOnce({
        data: { id: 'target-member', store_id: 'store-a-id', role: 'editor', auth_user_id: 'target-user' },
        error: null,
      })
    commerceClientMock.rpc.mockResolvedValue({ error: null })

    const result = await updateStoreMemberRoleAction(
      {} as ActionState,
      formData({ memberId: 'target-member', role: 'admin', storeId: 'store-a-id' })
    )

    expect(result.status).toBe('success')
    expect(commerceClientMock.eq).toHaveBeenCalledWith('id', 'target-member')
    expect(commerceClientMock.eq).toHaveBeenCalledWith('store_id', 'store-a-id')
  })

  it('prevents demoting the last owner of a store', async () => {
    vi.mocked(requireStoreSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'other-admin', email: 'admin@store-a.com', role: 'owner' },
    } as any)

    commerceClientMock.from.mockReturnValue(commerceClientMock)
    commerceClientMock.select.mockReturnValue(commerceClientMock)
    commerceClientMock.eq.mockReturnValue(commerceClientMock)
    commerceClientMock.maybeSingle
      .mockResolvedValueOnce({ data: { store_id: 'store-a-id', role: 'owner' }, error: null })
      .mockResolvedValueOnce({
        data: { id: 'last-owner', store_id: 'store-a-id', role: 'owner', auth_user_id: 'last-owner-user' },
        error: null,
      })
    commerceClientMock.select.mockReturnValueOnce({ ...commerceClientMock, count: 1 })
    commerceClientMock.rpc.mockResolvedValue({
      error: { message: 'This is the only owner. Give someone else owner access first.' },
    })

    const result = await updateStoreMemberRoleAction(
      {} as ActionState,
      formData({ memberId: 'last-owner', role: 'editor', storeId: 'store-a-id' })
    )

    expect(result.status).toBe('error')
    expect(result.message).toContain('only owner')
  })

  it('scopes store member invite to caller store — store_id in INSERT', async () => {
    vi.mocked(requireStoreSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'caller-user-a', email: 'caller@store-a.com', role: 'owner' },
    } as any)

    commerceClientMock.from.mockReturnValue(commerceClientMock)
    commerceClientMock.select.mockReturnValue(commerceClientMock)
    commerceClientMock.eq.mockReturnValue(commerceClientMock)
    commerceClientMock.maybeSingle
      .mockResolvedValueOnce({ data: { store_id: 'store-a-id', role: 'owner' }, error: null })
      .mockResolvedValueOnce({ data: null, error: null })
    platformClientMock.from.mockReturnValue(platformClientMock)
    platformClientMock.select.mockReturnValue(platformClientMock)
    platformClientMock.eq.mockReturnValue(platformClientMock)
    platformClientMock.maybeSingle.mockResolvedValue({ data: null, error: null })
    vi.mocked(createAuthAdminClient).mockReturnValue({
      auth: { admin: { createUser: vi.fn().mockResolvedValue({ data: { user: { id: 'new-user-id' } }, error: null }) } },
    } as any)
    commerceClientMock.insert.mockReturnValue(commerceClientMock)

    const result = await inviteStoreMemberAction(
      {} as ActionState,
      formData({ email: 'new@store-a.com', fullName: 'New Member', role: 'editor', storeId: 'store-a-id' })
    )

    expect(result.status).toBe('success')
    expect(commerceClientMock.insert).toHaveBeenCalledWith(
      expect.objectContaining({ store_id: 'store-a-id' })
    )
  })
})

describe('Phase 17.2 IDOR Remediation — Warehouses', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(createPlatformAdminClient).mockReturnValue(platformClientMock as any)
    vi.mocked(createCommerceAdminClient).mockReturnValue(commerceClientMock as any)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('denies cross-store warehouse update — warehouse not in caller store', async () => {
    vi.mocked(requireStoreSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'caller-user-a', email: 'caller@store-a.com', role: 'owner' },
    } as any)

    commerceClientMock.from.mockReturnValue(commerceClientMock)
    commerceClientMock.select.mockReturnValue(commerceClientMock)
    commerceClientMock.eq.mockReturnValue(commerceClientMock)
    commerceClientMock.maybeSingle
      .mockResolvedValueOnce({ data: { store_id: 'store-a-id', role: 'owner' }, error: null })
      .mockResolvedValueOnce({ data: null, error: null })

    const result = await updateWarehouseAction(
      {} as ActionState,
      formData({ id: 'warehouse-from-store-b', name: 'Hacked', code: 'WH1', isActive: 'true', isDefault: 'false', storeId: 'store-a-id' })
    )

    expect(result.status).toBe('error')
    expect(result.message).toContain('Warehouse not found in your store')
  })

  it('scopes warehouse update to caller store — id AND store_id in WHERE', async () => {
    vi.mocked(requireStoreSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'caller-user-a', email: 'caller@store-a.com', role: 'owner' },
    } as any)

    commerceClientMock.from.mockReturnValue(commerceClientMock)
    commerceClientMock.select.mockReturnValue(commerceClientMock)
    commerceClientMock.eq.mockReturnValue(commerceClientMock)
    commerceClientMock.maybeSingle
      .mockResolvedValueOnce({ data: { store_id: 'store-a-id', role: 'owner' }, error: null })
      .mockResolvedValueOnce({ data: { id: 'wh-1' }, error: null })

    const result = await updateWarehouseAction(
      {} as ActionState,
      formData({ id: 'wh-1', name: 'Updated', code: 'WH1', isActive: 'true', isDefault: 'false', storeId: 'store-a-id' })
    )

    expect(result.status).toBe('success')
    expect(commerceClientMock.eq).toHaveBeenCalledWith('id', 'wh-1')
    expect(commerceClientMock.eq).toHaveBeenCalledWith('store_id', 'store-a-id')
  })

  it('scopes warehouse delete to caller store — id AND store_id in WHERE', async () => {
    vi.mocked(requireStoreSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'caller-user-a', email: 'caller@store-a.com', role: 'owner' },
    } as any)

    commerceClientMock.from.mockReturnValue(commerceClientMock)
    commerceClientMock.select.mockImplementation((...args: any[]) => {
      if (args[1]?.['count'] === 'exact') {
        const countMock = { ...commerceClientMock, count: 2 }
        countMock.eq = vi.fn(() => countMock)
        return countMock
      }
      return commerceClientMock
    })
    commerceClientMock.eq.mockReturnValue(commerceClientMock)
    commerceClientMock.maybeSingle
      .mockResolvedValueOnce({ data: { store_id: 'store-a-id', role: 'owner' }, error: null })
      .mockResolvedValueOnce({ data: { id: 'wh-1', is_default: false }, error: null })

    const result = await deleteWarehouseAction(
      {} as ActionState,
      formData({ id: 'wh-1', storeId: 'store-a-id' })
    )

    expect(result.status).toBe('success')
    expect(commerceClientMock.delete).toHaveBeenCalledTimes(1)
    expect(commerceClientMock.eq).toHaveBeenCalledWith('id', 'wh-1')
    expect(commerceClientMock.eq).toHaveBeenCalledWith('store_id', 'store-a-id')
  })

  it('denies cross-store default warehouse change', async () => {
    vi.mocked(requireStoreSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'caller-user-a', email: 'caller@store-a.com', role: 'owner' },
    } as any)

    commerceClientMock.from.mockReturnValue(commerceClientMock)
    commerceClientMock.select.mockReturnValue(commerceClientMock)
    commerceClientMock.eq.mockReturnValue(commerceClientMock)
    commerceClientMock.maybeSingle
      .mockResolvedValueOnce({ data: { store_id: 'store-a-id', role: 'owner' }, error: null })
      .mockResolvedValueOnce({ data: null, error: null })

    const result = await setDefaultWarehouseAction(
      {} as ActionState,
      formData({ id: 'warehouse-from-store-b', storeId: 'store-a-id' })
    )

    expect(result.status).toBe('error')
    expect(result.message).toContain('Warehouse not found in your store')
  })

  it('scopes create warehouse to caller store — store_id in INSERT', async () => {
    vi.mocked(requireStoreSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'caller-user-a', email: 'caller@store-a.com', role: 'owner' },
    } as any)

    commerceClientMock.from.mockReturnValue(commerceClientMock)
    commerceClientMock.select.mockReturnValue(commerceClientMock)
    commerceClientMock.eq.mockReturnValue(commerceClientMock)
    commerceClientMock.maybeSingle
      .mockResolvedValueOnce({ data: { store_id: 'store-a-id', role: 'owner' }, error: null })
      .mockResolvedValueOnce({ data: null, error: null })
    commerceClientMock.insert.mockReturnValue(commerceClientMock)

    const result = await createWarehouseAction(
      {} as ActionState,
      formData({ name: 'New Warehouse', code: 'WH2', isActive: 'true', isDefault: 'false', storeId: 'store-a-id' })
    )

    expect(result.status).toBe('success')
    expect(commerceClientMock.insert).toHaveBeenCalledWith(
      expect.objectContaining({ store_id: 'store-a-id' })
    )
  })
})

describe('Phase 17.2 IDOR Remediation — Blog Posts', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(createPlatformAdminClient).mockReturnValue(platformClientMock as any)
    vi.mocked(createServerSupabaseClient).mockResolvedValue(supabaseMock as any)
    vi.mocked(requirePermission).mockResolvedValue({
      ok: true,
      caller: { userId: 'auth-user-1', email: 'user@example.com', studioRole: 'owner', storeRole: null },
      permissions: { studio: [], store: [] },
    } as any)
    vi.mocked(getWorkspaceIdBySlug).mockResolvedValue('studio-workspace-id')
    supabaseMock.auth.getUser.mockResolvedValue({
      data: { user: { id: 'auth-user-1', email: 'user@example.com' } },
      error: null,
    })
    supabaseMock.maybeSingle.mockResolvedValueOnce({
      data: { id: 'auth-user-1', email: 'user@example.com', role: 'owner' },
      error: null,
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('denies cross-workspace blog update — post not in studio workspace', async () => {
    const { updateBlogAction: uba } = await import('@/lib/blog/actions')

    platformClientMock.from.mockReturnValue(platformClientMock)
    platformClientMock.select.mockReturnValue(platformClientMock)
    platformClientMock.eq.mockReturnValue(platformClientMock)
    platformClientMock.maybeSingle.mockResolvedValue({ data: null, error: null })

    const fd = new FormData()
    fd.set('id', 'post-from-other-workspace')
    fd.set('title', 'Hacked')
    fd.set('slug', 'hacked')
    fd.set('content', '<p>content</p>')
    fd.set('status', 'draft')

    const result = await uba({} as any, fd)

    expect(result.status).toBe('error')
    expect(result.message).toContain('Post not found in the studio workspace')
  })

  it('scopes blog update to studio workspace — id AND workspace_id in WHERE', async () => {
    const { updateBlogAction: uba } = await import('@/lib/blog/actions')

    platformClientMock.from.mockReturnValue(platformClientMock)
    platformClientMock.select.mockReturnValue(platformClientMock)
    platformClientMock.eq.mockReturnValue(platformClientMock)
    platformClientMock.maybeSingle.mockResolvedValue({
      data: { published_at: null, workspace_id: 'studio-workspace-id' },
      error: null,
    })

    const fd = new FormData()
    fd.set('id', 'post-1')
    fd.set('title', 'Updated')
    fd.set('slug', 'updated-post')
    fd.set('content', '<p>content</p>')
    fd.set('status', 'draft')

    const result = await uba({} as any, fd)

    expect(result.status).toBe('success')
    expect(platformClientMock.eq).toHaveBeenCalledWith('id', 'post-1')
    expect(platformClientMock.eq).toHaveBeenCalledWith('workspace_id', 'studio-workspace-id')
  })

  it('denies cross-workspace blog delete', async () => {
    const { deleteBlogAction: dba } = await import('@/lib/blog/actions')

    platformClientMock.from.mockReturnValue(platformClientMock)
    platformClientMock.select.mockReturnValue(platformClientMock)
    platformClientMock.eq.mockReturnValue(platformClientMock)
    platformClientMock.maybeSingle.mockResolvedValue({ data: null, error: null })

    const fd = new FormData()
    fd.set('id', 'post-from-other-workspace')

    const result = await dba({} as any, fd)

    expect(result.status).toBe('error')
    expect(result.message).toContain('Post not found in the studio workspace')
  })

  it('denies cross-workspace blog status toggle', async () => {
    const { toggleBlogStatusAction: tbsa } = await import('@/lib/blog/actions')

    platformClientMock.from.mockReturnValue(platformClientMock)
    platformClientMock.select.mockReturnValue(platformClientMock)
    platformClientMock.eq.mockReturnValue(platformClientMock)
    platformClientMock.maybeSingle.mockResolvedValue({ data: null, error: null })

    const result = await tbsa('post-from-other-workspace', 'published')

    expect(result.status).toBe('error')
    expect(result.message).toContain('Post not found in the studio workspace')
  })

  it('scopes blog toggle to studio workspace — id AND workspace_id in WHERE', async () => {
    const { toggleBlogStatusAction: tbsa } = await import('@/lib/blog/actions')

    platformClientMock.from.mockReturnValue(platformClientMock)
    platformClientMock.select.mockReturnValue(platformClientMock)
    platformClientMock.eq.mockReturnValue(platformClientMock)
    platformClientMock.maybeSingle.mockResolvedValue({
      data: { workspace_id: 'studio-workspace-id', published_at: null },
      error: null,
    })

    const result = await tbsa('post-1', 'published')

    expect(result.status).toBe('success')
    expect(platformClientMock.eq).toHaveBeenCalledWith('id', 'post-1')
    expect(platformClientMock.eq).toHaveBeenCalledWith('workspace_id', 'studio-workspace-id')
  })
})

describe('Phase 17.2 IDOR Remediation — Audit Log Security', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('auditLog passes actorId from validated server context', async () => {
    const supabaseInsertMock = vi.fn().mockResolvedValue({ error: null })
    const testSupabaseMock = {
      from: vi.fn(() => ({ insert: supabaseInsertMock })),
    }
    vi.mocked(createServerSupabaseClient).mockResolvedValue(testSupabaseMock as any)

    await auditLog({
      workspaceId: 'validated-workspace-id',
      actorId: 'validated-actor-id',
      actorEmail: 'validated@example.com',
      action: 'test.action',
      targetType: 'test',
      targetId: 'target-1',
    })

    expect(supabaseInsertMock).toHaveBeenCalledWith(
      expect.objectContaining({
        workspace_id: 'validated-workspace-id',
        actor_id: 'validated-actor-id',
        actor_email: 'validated@example.com',
        action: 'test.action',
      })
    )
  })

  it('auditLog metadata does not contain secrets', async () => {
    const supabaseInsertMock = vi.fn().mockResolvedValue({ error: null })
    const testSupabaseMock = {
      from: vi.fn(() => ({ insert: supabaseInsertMock })),
    }
    vi.mocked(createServerSupabaseClient).mockResolvedValue(testSupabaseMock as any)

    await auditLog({
      workspaceId: null,
      actorId: 'user-1',
      actorEmail: 'user@example.com',
      action: 'store.settings.update',
      targetType: 'store.integrations',
      targetId: 'store.integrations',
      metadata: { fields: ['razorpayKeyId', 'stripePublishableKey'] },
    })

    const call = supabaseInsertMock.mock.calls[0][0]
    const metadataStr = JSON.stringify(call.metadata)
    expect(metadataStr).not.toContain('secret')
    expect(metadataStr).not.toContain('password')
    expect(metadataStr).not.toContain('token')
    expect(metadataStr).not.toContain('key_secret')
  })
})

describe('Phase 17.2 IDOR Remediation — Studio Members', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(createPlatformAdminClient).mockReturnValue(platformClientMock as any)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('denies studio member role update when target is not a studio member', async () => {
    vi.mocked(requireStudioSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'caller-user-a', email: 'caller@studio.com', role: 'owner' },
    } as any)

    platformClientMock.from.mockReturnValue(platformClientMock)
    platformClientMock.select.mockReturnValue(platformClientMock)
    platformClientMock.eq.mockReturnValue(platformClientMock)
    platformClientMock.maybeSingle.mockResolvedValue({
      data: { id: 'studio-workspace-id' },
      error: null,
    })
    platformClientMock.maybeSingle.mockResolvedValueOnce({ data: null, error: null })

    const result = await updateStudioMemberRoleAction(
      {} as ActionState,
      formData({ userId: 'non-studio-user', role: 'admin', workspaceId: 'studio-ws-id' })
    )

    expect(result.status).toBe('error')
    expect(result.message).toContain('not a member of that workspace')
  })

  it('allows studio member role update when target is a studio member', async () => {
    vi.mocked(requireStudioSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'caller-user-a', email: 'caller@studio.com', role: 'owner' },
    } as any)

    platformClientMock.from.mockReturnValue(platformClientMock)
    platformClientMock.select.mockReturnValue(platformClientMock)
    platformClientMock.eq.mockReturnValue(platformClientMock)
    platformClientMock.maybeSingle
      .mockResolvedValueOnce({ data: { workspace_id: 'studio-ws-id', role: 'owner' }, error: null }) // verifyCallerWorkspaceMembership
      .mockResolvedValueOnce({ data: { id: 'wm-1', profile_id: 'studio-user', role: 'admin', workspace_id: 'studio-ws-id' }, error: null }) // getStudioMemberInCallerWorkspace
    platformClientMock.rpc.mockResolvedValue({ error: null })

    const result = await updateStudioMemberRoleAction(
      {} as ActionState,
      formData({ userId: 'studio-user', role: 'admin', workspaceId: 'studio-ws-id' })
    )

    expect(result.status).toBe('success')
  })
})

describe('Phase 17.2 IDOR Remediation — Authorization helpers', () => {
  it('ROLE_VALUES contains expected legacy roles', () => {
    expect(ROLE_VALUES).toContain('owner')
    expect(ROLE_VALUES).toContain('admin')
    expect(ROLE_VALUES).toContain('editor')
    expect(ROLE_VALUES).toContain('viewer')
  })

  it('store settings write requires owner role', async () => {
    const { hasPermission } = await import('@/config/permissions')
    expect(hasPermission('staff', 'store.settings.write')).toBe(false)
    expect(hasPermission('manager', 'store.settings.write')).toBe(false)
    expect(hasPermission('owner', 'store.settings.write')).toBe(true)
  })

  it('studio settings write requires owner role', async () => {
    const { hasPermission } = await import('@/config/permissions')
    expect(hasPermission('staff', 'studio.settings.write')).toBe(false)
    expect(hasPermission('manager', 'studio.settings.write')).toBe(false)
    expect(hasPermission('owner', 'studio.settings.write')).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// Phase 18.0 — New IDOR prevention tests (added on top of restored coverage)
// ---------------------------------------------------------------------------

import {
  saveStudioGeneralAction,
  saveStudioBrandingAction,
  saveStudioIntegrationsAction,
  saveStoreGeneralAction,
  saveStoreIntegrationsAction,
} from '@/lib/settings/actions'
import { writePlatformSetting, writeStoreSetting } from '@/lib/settings/data'
import { requirePermission } from '@/lib/permissions/server'

describe('Phase 18.0 IDOR Prevention — Studio Settings Authorization', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(createPlatformAdminClient).mockReturnValue(platformClientMock as any)
    mockStudioCaller()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('saveStudioGeneralAction resolves studio workspace ID and passes it to writePlatformSetting', async () => {
    const result = await saveStudioGeneralAction(
      {} as ActionState,
      formData({
        name: 'My Studio',
        tagline: 'A studio',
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
      expect.objectContaining({ name: 'My Studio' }),
      'user-1',
      'studio-ws-id'
    )
  })

  it('saveStudioGeneralAction rejects when studio workspace not found', async () => {
    vi.mocked(getWorkspaceIdBySlug).mockResolvedValue(null)

    const result = await saveStudioGeneralAction(
      {} as ActionState,
      formData({
        name: 'My Studio',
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

  it('saveStudioBrandingAction passes studio workspace ID', async () => {
    const result = await saveStudioBrandingAction(
      {} as ActionState,
      formData({
        wordmark: 'ZC',
        logoUrl: '',
        primaryColor: '#5B4BE0',
        accentColor: '#E2542C',
      })
    )

    expect(result.status).toBe('success')
    expect(writePlatformSetting).toHaveBeenCalledWith(
      'studio.branding',
      expect.objectContaining({ wordmark: 'ZC' }),
      'user-1',
      'studio-ws-id'
    )
  })

  it('saveStudioIntegrationsAction passes studio workspace ID', async () => {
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
  })
})

describe('Phase 18.0 IDOR Prevention — Store Settings Authorization', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(createCommerceAdminClient).mockReturnValue(commerceClientMock as any)
    mockStoreCaller()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('saveStoreGeneralAction rejects caller not in target store', async () => {
    vi.mocked(verifyCallerStoreMembership).mockResolvedValue(null)

    const result = await saveStoreGeneralAction(
      {} as ActionState,
      formData({
        storeId: 'store-b-id',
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
    expect(result.message).toBe('You are not a member of that store.')
  })

  it('saveStoreIntegrationsAction passes caller store ID to writeStoreSetting', async () => {
    vi.mocked(verifyCallerStoreMembership).mockResolvedValue({
      storeId: 'store-a-id',
      callerRole: 'owner',
    } as any)
    vi.mocked(getWorkspaceIdBySlug).mockResolvedValue('store-ws-id')

    const result = await saveStoreIntegrationsAction(
      {} as ActionState,
      formData({
        storeId: 'store-a-id',
        razorpayKeyId: 'rzp_live_123',
        stripePublishableKey: 'pk_live_123',
        whatsappPhoneNumberId: '1234567890',
      })
    )

    expect(result.status).toBe('success')
    expect(writeStoreSetting).toHaveBeenCalledWith(
      'store.integrations',
      expect.objectContaining({ razorpayKeyId: 'rzp_live_123' }),
      'user-1',
      'store-a-id'
    )
  })
})

describe('Phase 18.0 IDOR Prevention — Studio Member Role Update via RPC', () => {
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

  it('updateStudioMemberRoleAction calls set_studio_member_role_atomic RPC with validated params', async () => {
    vi.mocked(verifyCallerWorkspaceMembership).mockResolvedValue({
      workspaceId: 'studio-ws-id',
      callerRole: 'owner',
    } as any)

    platformClientMock.from.mockReturnValue(platformClientMock)
    platformClientMock.select.mockReturnValue(platformClientMock)
    platformClientMock.eq.mockReturnValue(platformClientMock)
    platformClientMock.maybeSingle
      .mockResolvedValueOnce({ data: { workspace_id: 'studio-ws-id', role: 'owner' }, error: null })
      .mockResolvedValueOnce({ data: { id: 'wm-1', profile_id: 'user-2', role: 'owner', workspace_id: 'studio-ws-id' }, error: null })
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

  it('updateStudioMemberRoleAction rejects when caller not in target workspace', async () => {
    vi.mocked(verifyCallerWorkspaceMembership).mockResolvedValue(null)

    platformClientMock.from.mockReturnValue(platformClientMock)
    platformClientMock.select.mockReturnValue(platformClientMock)
    platformClientMock.eq.mockReturnValue(platformClientMock)
    platformClientMock.maybeSingle.mockResolvedValue({ data: null, error: null })

    const result = await updateStudioMemberRoleAction(
      {} as ActionState,
      formData({
        userId: 'user-2',
        role: 'admin',
        workspaceId: 'studio-ws-id',
      })
    )

    expect(result.status).toBe('error')
    expect(result.message).toBe('You are not a member of that workspace.')
  })
})

describe('Phase 18.0 IDOR Prevention — Remove Studio Member via RPC', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(createPlatformAdminClient).mockReturnValue(platformClientMock as any)
    vi.mocked(requireStudioSettings).mockResolvedValue({
      status: 'ok',
      caller: { userId: 'user-1', email: 'user@studio.com', role: 'owner' },
    } as any)
    vi.mocked(createAuthAdminClient).mockReturnValue({
      auth: { admin: { deleteUser: vi.fn().mockResolvedValue({ error: null }) } },
    } as any)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('removeStudioMemberAction calls remove_studio_member_atomic RPC', async () => {
    vi.mocked(verifyCallerWorkspaceMembership).mockResolvedValue({
      workspaceId: 'studio-ws-id',
      callerRole: 'owner',
    } as any)

    platformClientMock.from.mockReturnValue(platformClientMock)
    platformClientMock.select.mockReturnValue(platformClientMock)
    platformClientMock.eq.mockReturnValue(platformClientMock)
    platformClientMock.maybeSingle
      .mockResolvedValueOnce({ data: { workspace_id: 'studio-ws-id', role: 'owner' }, error: null })
      .mockResolvedValueOnce({ data: { id: 'wm-1', profile_id: 'user-2', role: 'owner', workspace_id: 'studio-ws-id' }, error: null })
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
})

describe('Phase 18.0 IDOR Prevention — Blog Posts', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(createPlatformAdminClient).mockReturnValue(platformClientMock as any)
    vi.mocked(requirePermission).mockResolvedValue({
      ok: true,
      caller: { userId: 'auth-user-1', email: 'user@studio.com', studioRole: 'owner', storeRole: null },
      permissions: { studio: [], store: [] },
    } as any)
    vi.mocked(getWorkspaceIdBySlug).mockResolvedValue('studio-ws-id')
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('updateBlogAction scopes update to studio workspace — id AND workspace_id in WHERE', async () => {
    const updateMock = {
      eq: vi.fn(function (this: any) { return this }),
    }
    platformClientMock.from.mockReturnValue(platformClientMock)
    platformClientMock.select.mockReturnValue(platformClientMock)
    platformClientMock.eq.mockReturnValue(platformClientMock)
    platformClientMock.maybeSingle
      .mockResolvedValueOnce({ data: { published_at: null, workspace_id: 'studio-ws-id' }, error: null })
    platformClientMock.update.mockReturnValue(updateMock)
    updateMock.eq.mockReturnValue(updateMock)

    const fd = new FormData()
    fd.set('id', 'post-1')
    fd.set('title', 'Updated')
    fd.set('slug', 'updated-post')
    fd.set('content', '<p>content</p>')
    fd.set('status', 'draft')

    const result = await updateBlogAction(
      {} as ActionState,
      fd
    )

    expect(result.status).toBe('success')
    expect(updateMock.eq).toHaveBeenCalledWith('id', 'post-1')
    expect(updateMock.eq).toHaveBeenCalledWith('workspace_id', 'studio-ws-id')
  })
})
