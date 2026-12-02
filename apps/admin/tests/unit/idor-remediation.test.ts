import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// ---------------------------------------------------------------------------
// Mocks so tests run without a live database or Next.js request context.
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
  getWorkspaceIdBySlug: vi.fn().mockResolvedValue('studio-workspace-id'),
}))

vi.mock('@/lib/settings/authorize', () => ({
  requireStoreSettings: vi.fn(),
  requireStudioSettings: vi.fn(),
}))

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
    // countStoreOwners -> count query returns 1 owner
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
    // select returns count mock when called with { count: 'exact', head: true }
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
