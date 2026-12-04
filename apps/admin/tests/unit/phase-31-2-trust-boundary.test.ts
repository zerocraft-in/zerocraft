import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * Phase 31.2 — atomic member RPC trust-boundary and Platform replay tests.
 *
 * Two layers:
 *  - static assertions over the migration source (no database is contacted);
 *  - mocked server-action tests that prove the acting identity comes from the
 *    verified session, never from form data, and that the RPC's own
 *    authorization is surfaced when it rejects a caller.
 *
 * These tests do not prove PostgreSQL RLS or function execution at runtime.
 */

// ---------------------------------------------------------------------------
// Mocks for the server-action half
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

vi.mock('@/lib/audit-log', () => ({
  auditLog: vi.fn().mockResolvedValue(undefined),
}))

function createMockClient() {
  const mock: Record<string, any> = {}
  for (const method of [
    'from',
    'select',
    'eq',
    'neq',
    'maybeSingle',
    'update',
    'insert',
    'upsert',
    'delete',
    'order',
    'limit',
    'range',
    'rpc',
  ]) {
    mock[method] = vi.fn(function (this: any) {
      return this
    })
  }
  return mock
}

const platformClientMock = createMockClient()
const commerceClientMock = createMockClient()

import { createPlatformAdminClient } from '@zerocraft/database/platform'
import { createCommerceAdminClient } from '@zerocraft/database/commerce'
import {
  requireStudioSettings,
  requireStoreSettings,
} from '@/lib/settings/authorize'
import { auditLog } from '@/lib/audit-log'
import {
  updateStudioMemberRoleAction,
  removeStudioMemberAction,
  updateStoreMemberRoleAction,
  removeStoreMemberAction,
} from '@/lib/settings/members-actions'
import { createAuthAdminClient } from '@/lib/auth/admin-client'
import type { ActionState } from '@/lib/settings/types'

vi.mocked(createPlatformAdminClient).mockReturnValue(platformClientMock as any)
vi.mocked(createCommerceAdminClient).mockReturnValue(commerceClientMock as any)
vi.mocked(createAuthAdminClient).mockReturnValue({
  auth: { admin: { deleteUser: vi.fn().mockResolvedValue({ error: null }) } },
} as any)
vi.mocked(auditLog).mockResolvedValue(undefined)

function formData(entries: Record<string, string>) {
  const fd = new FormData()
  for (const [k, v] of Object.entries(entries)) fd.set(k, v)
  return fd
}

const CALLER = {
  userId: 'caller-user-1',
  email: 'caller@example.com',
  role: 'owner',
}

function resetClients() {
  vi.clearAllMocks()
  for (const client of [platformClientMock, commerceClientMock]) {
    for (const method of [
      'from',
      'select',
      'eq',
      'neq',
      'update',
      'insert',
      'upsert',
      'delete',
      'order',
      'limit',
      'range',
    ]) {
      client[method].mockImplementation(function (this: any) {
        return this
      })
    }
  }
  vi.mocked(createPlatformAdminClient).mockReturnValue(platformClientMock as any)
  vi.mocked(createCommerceAdminClient).mockReturnValue(commerceClientMock as any)
  vi.mocked(createAuthAdminClient).mockReturnValue({
    auth: { admin: { deleteUser: vi.fn().mockResolvedValue({ error: null }) } },
  } as any)
  vi.mocked(auditLog).mockResolvedValue(undefined)
}

// ---------------------------------------------------------------------------
// Static helpers
// ---------------------------------------------------------------------------

const REPO_ROOT = resolve(process.cwd(), '..', '..')
const PLATFORM_DIR = resolve(
  REPO_ROOT,
  'infrastructure',
  'platform',
  'supabase',
  'migrations'
)
const COMMERCE_DIR = resolve(
  REPO_ROOT,
  'infrastructure',
  'commerce',
  'supabase',
  'migrations'
)

function migration(dir: string, name: string) {
  return readFileSync(resolve(dir, name), 'utf8')
}

function migrationNames(dir: string) {
  return readdirSync(dir)
    .filter((name) => name.endsWith('.sql'))
    .sort()
}

function stripLineComments(sql: string) {
  return sql
    .split(/\r?\n/)
    .map((line) => line.replace(/--.*$/, ''))
    .join('\n')
}

type PolicyEvent = {
  kind: 'create' | 'drop'
  name: string
  table: string
  hasIfExists: boolean
}

function policyEvents(sql: string): PolicyEvent[] {
  const re =
    /(create|drop)\s+policy\s+(if\s+exists\s+)?"([^"]+)"\s+on\s+([a-zA-Z0-9_.]+)/gi
  const events: PolicyEvent[] = []
  let match: RegExpExecArray | null
  while ((match = re.exec(sql)) !== null) {
    events.push({
      kind: match[1].toLowerCase() as 'create' | 'drop',
      hasIfExists: Boolean(match[2]),
      name: match[3],
      table: match[4],
    })
  }
  return events
}

function policyReplayProblems(dir: string): string[] {
  const problems: string[] = []
  const live = new Map<string, string>()

  for (const file of migrationNames(dir)) {
    const sql = migration(dir, file)
    for (const event of policyEvents(sql)) {
      const key = `${event.table}::${event.name}`
      if (event.kind === 'create') {
        if (live.has(key)) {
          problems.push(
            `${file}: duplicate create "${event.name}" on ${event.table} (first in ${live.get(key)})`
          )
        } else {
          live.set(key, file)
        }
      } else if (live.has(key)) {
        live.delete(key)
      } else if (!event.hasIfExists) {
        problems.push(
          `${file}: drop without IF EXISTS for missing "${event.name}" on ${event.table}`
        )
      }
    }
  }

  return problems
}

function expectDropBeforeCreate(sql: string, policyName: string) {
  const drop = sql.indexOf(`drop policy if exists "${policyName}"`)
  const create = sql.indexOf(`create policy "${policyName}"`)
  expect(drop).toBeGreaterThanOrEqual(0)
  expect(create).toBeGreaterThan(drop)
}

function functionParams(sql: string) {
  const result: Record<string, string[]> = {}
  const re =
    /create or replace function\s+(public\.[a-z_]+)\s*\(([\s\S]*?)\)\s*returns/gi
  let match: RegExpExecArray | null
  while ((match = re.exec(sql)) !== null) {
    result[match[1]] = match[2]
      .split(',')
      .map((part) => part.trim().replace(/\s+/g, ' '))
      .filter(Boolean)
  }
  return result
}

const COMMERCE_FIRST_INSTALL =
  '20261203000003_atomic_last_owner_protection.sql'
const COMMERCE_HARDENING =
  '20261205000002_commerce_rpc_security_hardening.sql'
const PLATFORM_FIRST_INSTALL =
  '20261204000001_studio_atomic_last_owner_protection.sql'
const PLATFORM_HARDENING =
  '20261205000001_platform_rpc_security_hardening.sql'

// ---------------------------------------------------------------------------
// Behavioral: trusted actor identity
// ---------------------------------------------------------------------------

describe('Phase 31.2 — trusted actor identity (server actions)', () => {
  beforeEach(() => {
    resetClients()
    vi.mocked(requireStudioSettings).mockResolvedValue({
      status: 'ok',
      caller: CALLER,
    } as any)
    vi.mocked(requireStoreSettings).mockResolvedValue({
      status: 'ok',
      caller: CALLER,
    } as any)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('studio role update ignores forged caller ids in form data', async () => {
    platformClientMock.maybeSingle
      .mockResolvedValueOnce({
        data: { workspace_id: 'ws-1', role: 'owner' },
        error: null,
      })
      .mockResolvedValueOnce({
        data: {
          id: 'wm-2',
          profile_id: 'target-user-2',
          role: 'editor',
          workspace_id: 'ws-1',
        },
        error: null,
      })
    platformClientMock.rpc.mockResolvedValue({ error: null })

    const result = await updateStudioMemberRoleAction(
      {} as ActionState,
      formData({
        p_caller_id: 'attacker-user',
        callerId: 'attacker-user',
        actorId: 'attacker-user',
        userId: 'target-user-2',
        role: 'admin',
        workspaceId: 'ws-1',
      })
    )

    expect(result.status).toBe('success')
    expect(platformClientMock.rpc).toHaveBeenCalledWith(
      'set_studio_member_role_atomic',
      expect.objectContaining({ p_caller_id: CALLER.userId })
    )
    expect(platformClientMock.rpc).not.toHaveBeenCalledWith(
      'set_studio_member_role_atomic',
      expect.objectContaining({ p_caller_id: 'attacker-user' })
    )
    expect(auditLog).toHaveBeenCalledWith(
      expect.objectContaining({ actorId: CALLER.userId })
    )
  })

  it('studio member removal ignores forged caller ids in form data', async () => {
    platformClientMock.maybeSingle
      .mockResolvedValueOnce({
        data: { workspace_id: 'ws-1', role: 'owner' },
        error: null,
      })
      .mockResolvedValueOnce({
        data: {
          id: 'wm-2',
          profile_id: 'target-user-2',
          role: 'editor',
          workspace_id: 'ws-1',
        },
        error: null,
      })
    platformClientMock.rpc.mockResolvedValue({ error: null })

    const result = await removeStudioMemberAction(
      {} as ActionState,
      formData({
        p_caller_id: 'attacker-user',
        callerId: 'attacker-user',
        userId: 'target-user-2',
        workspaceId: 'ws-1',
      })
    )

    expect(result.status).toBe('success')
    expect(platformClientMock.rpc).toHaveBeenCalledWith(
      'remove_studio_member_atomic',
      expect.objectContaining({ p_caller_id: CALLER.userId })
    )
    expect(platformClientMock.rpc).not.toHaveBeenCalledWith(
      'remove_studio_member_atomic',
      expect.objectContaining({ p_caller_id: 'attacker-user' })
    )
  })

  it('store role update ignores forged caller ids in form data', async () => {
    commerceClientMock.maybeSingle
      .mockResolvedValueOnce({
        data: { store_id: 'store-1', role: 'owner' },
        error: null,
      })
      .mockResolvedValueOnce({
        data: {
          id: 'member-2',
          store_id: 'store-1',
          role: 'editor',
          auth_user_id: 'target-user-2',
        },
        error: null,
      })
    commerceClientMock.rpc.mockResolvedValue({ error: null })

    const result = await updateStoreMemberRoleAction(
      {} as ActionState,
      formData({
        p_caller_id: 'attacker-user',
        callerId: 'attacker-user',
        actorId: 'attacker-user',
        memberId: 'member-2',
        role: 'admin',
        storeId: 'store-1',
      })
    )

    expect(result.status).toBe('success')
    expect(commerceClientMock.rpc).toHaveBeenCalledWith(
      'set_store_member_role_atomic',
      expect.objectContaining({ p_caller_id: CALLER.userId })
    )
    expect(commerceClientMock.rpc).not.toHaveBeenCalledWith(
      'set_store_member_role_atomic',
      expect.objectContaining({ p_caller_id: 'attacker-user' })
    )
    expect(auditLog).toHaveBeenCalledWith(
      expect.objectContaining({ actorId: CALLER.userId })
    )
  })

  it('store member removal ignores forged caller ids in form data', async () => {
    commerceClientMock.maybeSingle
      .mockResolvedValueOnce({
        data: { store_id: 'store-1', role: 'owner' },
        error: null,
      })
      .mockResolvedValueOnce({
        data: {
          id: 'member-2',
          store_id: 'store-1',
          role: 'editor',
          auth_user_id: 'target-user-2',
        },
        error: null,
      })
    commerceClientMock.rpc.mockResolvedValue({ error: null })

    const result = await removeStoreMemberAction(
      {} as ActionState,
      formData({
        p_caller_id: 'attacker-user',
        callerId: 'attacker-user',
        memberId: 'member-2',
        storeId: 'store-1',
      })
    )

    expect(result.status).toBe('success')
    expect(commerceClientMock.rpc).toHaveBeenCalledWith(
      'remove_store_member_atomic',
      expect.objectContaining({ p_caller_id: CALLER.userId })
    )
    expect(commerceClientMock.rpc).not.toHaveBeenCalledWith(
      'remove_store_member_atomic',
      expect.objectContaining({ p_caller_id: 'attacker-user' })
    )
  })
})

// ---------------------------------------------------------------------------
// Behavioral: unauthenticated / unauthorized / legitimate owner
// ---------------------------------------------------------------------------

describe('Phase 31.2 — server action authorization gates', () => {
  beforeEach(() => {
    resetClients()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('unauthenticated studio caller never reaches the RPC', async () => {
    vi.mocked(requireStudioSettings).mockResolvedValue({
      status: 'error',
      error: 'Your session has expired. Sign in again.',
    } as any)

    const result = await updateStudioMemberRoleAction(
      {} as ActionState,
      formData({
        userId: 'target-user-2',
        role: 'admin',
        workspaceId: 'ws-1',
      })
    )

    expect(result.status).toBe('error')
    expect(platformClientMock.rpc).not.toHaveBeenCalled()
  })

  it('unauthenticated store caller never reaches the RPC', async () => {
    vi.mocked(requireStoreSettings).mockResolvedValue({
      status: 'error',
      error: 'Your session has expired. Sign in again.',
    } as any)

    const result = await updateStoreMemberRoleAction(
      {} as ActionState,
      formData({
        memberId: 'member-2',
        role: 'admin',
        storeId: 'store-1',
      })
    )

    expect(result.status).toBe('error')
    expect(commerceClientMock.rpc).not.toHaveBeenCalled()
  })

  it('a caller without settings.write permission never reaches the RPC', async () => {
    vi.mocked(requireStudioSettings).mockResolvedValue({
      status: 'error',
      error: 'You do not have permission to studio.settings.write in the studio workspace.',
    } as any)

    const result = await updateStudioMemberRoleAction(
      {} as ActionState,
      formData({
        userId: 'target-user-2',
        role: 'owner',
        workspaceId: 'ws-1',
      })
    )

    expect(result.status).toBe('error')
    expect(platformClientMock.rpc).not.toHaveBeenCalled()
  })

  it('the RPC authorization error is surfaced and no success audit is written', async () => {
    vi.mocked(requireStudioSettings).mockResolvedValue({
      status: 'ok',
      caller: CALLER,
    } as any)
    platformClientMock.maybeSingle
      .mockResolvedValueOnce({
        data: { workspace_id: 'ws-1', role: 'owner' },
        error: null,
      })
      .mockResolvedValueOnce({
        data: {
          id: 'wm-2',
          profile_id: 'target-user-2',
          role: 'owner',
          workspace_id: 'ws-1',
        },
        error: null,
      })
    platformClientMock.rpc.mockResolvedValue({
      error: {
        message:
          'Caller is not authorized to manage members in this workspace.',
      },
    })

    const result = await updateStudioMemberRoleAction(
      {} as ActionState,
      formData({
        userId: 'target-user-2',
        role: 'admin',
        workspaceId: 'ws-1',
      })
    )

    expect(result.status).toBe('error')
    expect(result.message).toContain('not authorized')
    expect(auditLog).not.toHaveBeenCalled()
  })

  it('a legitimate studio owner operation succeeds and is audited', async () => {
    vi.mocked(requireStudioSettings).mockResolvedValue({
      status: 'ok',
      caller: CALLER,
    } as any)
    platformClientMock.maybeSingle
      .mockResolvedValueOnce({
        data: { workspace_id: 'ws-1', role: 'owner' },
        error: null,
      })
      .mockResolvedValueOnce({
        data: {
          id: 'wm-2',
          profile_id: 'target-user-2',
          role: 'editor',
          workspace_id: 'ws-1',
        },
        error: null,
      })
    platformClientMock.rpc.mockResolvedValue({ error: null })

    const result = await updateStudioMemberRoleAction(
      {} as ActionState,
      formData({
        userId: 'target-user-2',
        role: 'admin',
        workspaceId: 'ws-1',
      })
    )

    expect(result.status).toBe('success')
    expect(platformClientMock.rpc).toHaveBeenCalledTimes(1)
    expect(auditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: CALLER.userId,
        action: 'studio.member.role.update',
        targetId: 'target-user-2',
      })
    )
  })

  it('a legitimate store owner operation succeeds and is audited', async () => {
    vi.mocked(requireStoreSettings).mockResolvedValue({
      status: 'ok',
      caller: CALLER,
    } as any)
    commerceClientMock.maybeSingle
      .mockResolvedValueOnce({
        data: { store_id: 'store-1', role: 'owner' },
        error: null,
      })
      .mockResolvedValueOnce({
        data: {
          id: 'member-2',
          store_id: 'store-1',
          role: 'editor',
          auth_user_id: 'target-user-2',
        },
        error: null,
      })
    commerceClientMock.rpc.mockResolvedValue({ error: null })

    const result = await updateStoreMemberRoleAction(
      {} as ActionState,
      formData({
        memberId: 'member-2',
        role: 'admin',
        storeId: 'store-1',
      })
    )

    expect(result.status).toBe('success')
    expect(commerceClientMock.rpc).toHaveBeenCalledTimes(1)
    expect(auditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: CALLER.userId,
        action: 'store.member.role.update',
        targetId: 'member-2',
      })
    )
  })
})

// ---------------------------------------------------------------------------
// Static: no client-controlled caller id
// ---------------------------------------------------------------------------

describe('Phase 31.2 — caller id is never client-controlled', () => {
  const source = readFileSync(
    resolve(process.cwd(), 'lib', 'settings', 'members-actions.ts'),
    'utf8'
  )

  it('every RPC call binds p_caller_id to the verified session caller', () => {
    const matches = source.match(/p_caller_id:\s*auth\.caller\.userId/g) ?? []
    expect(matches).toHaveLength(4)
    expect(source).not.toMatch(/p_caller_id:\s*(readString|formData|values)/)
  })

  it('every RPC call is preceded by a server-side settings guard', () => {
    const rpcCalls = [
      'set_studio_member_role_atomic',
      'remove_studio_member_atomic',
      'set_store_member_role_atomic',
      'remove_store_member_atomic',
    ]
    for (const rpc of rpcCalls) {
      const rpcIndex = source.indexOf(`.rpc('${rpc}'`)
      expect(rpcIndex).toBeGreaterThanOrEqual(0)
      const prefix = source.slice(0, rpcIndex)
      const lastStudio = prefix.lastIndexOf('requireStudioSettings()')
      const lastStore = prefix.lastIndexOf('requireStoreSettings()')
      expect(Math.max(lastStudio, lastStore)).toBeGreaterThanOrEqual(0)
    }
  })
})

// ---------------------------------------------------------------------------
// Static: secure first-install RPCs and idempotent hardening
// ---------------------------------------------------------------------------

describe('Phase 31.2 — first-install RPC migrations are secure', () => {
  const cases = [
    {
      label: 'commerce',
      sql: migration(COMMERCE_DIR, COMMERCE_FIRST_INSTALL),
      actorColumn: /sm\.auth_user_id\s*=\s*v_actor_id/,
      targetColumn: /sm\.id\s*=\s*p_target_id/,
    },
    {
      label: 'platform',
      sql: migration(PLATFORM_DIR, PLATFORM_FIRST_INSTALL),
      actorColumn: /sm\.profile_id\s*=\s*v_actor_id/,
      targetColumn: /sm\.profile_id\s*=\s*p_target_profile_id/,
    },
  ]

  for (const testCase of cases) {
    it(`${testCase.label} first install revokes user execution and grants service_role only`, () => {
      expect(testCase.sql).toMatch(
        /revoke all on function[\s\S]*?from\s+public,\s*anon,\s*authenticated/i
      )
      expect(testCase.sql).toMatch(
        /grant execute on function[\s\S]*?to\s+service_role/i
      )
      expect(testCase.sql).not.toMatch(
        /grant\s+execute[\s\S]*?to\s+(authenticated|anon|public)/i
      )
    })

    it(`${testCase.label} first install binds the actor to auth.uid()`, () => {
      expect(testCase.sql).toMatch(/v_uid\s+uuid\s*:=\s*auth\.uid\(\)/)
      expect(testCase.sql).toMatch(
        /p_caller_id\s+is\s+distinct\s+from\s+v_uid/i
      )
      expect(testCase.sql).toMatch(/auth\.role\(\)\s*=\s*'service_role'/)
      expect(testCase.sql).toMatch(/v_actor_id/)
      expect(testCase.sql).toMatch(testCase.actorColumn)
      expect(testCase.sql).toMatch(testCase.targetColumn)
    })

    it(`${testCase.label} first install validates role, target and last owner atomically`, () => {
      expect(testCase.sql).toMatch(
        /p_new_role\s+not\s+in\s*\(\s*'owner',\s*'admin',\s*'editor',\s*'viewer'\s*\)/
      )
      expect(testCase.sql).toMatch(/Caller is not a member/)
      expect(testCase.sql).toMatch(/not authorized to manage members/)
      expect(testCase.sql).toMatch(/Target member not found/)
      expect(testCase.sql).toMatch(/pg_advisory_xact_lock/)
      expect(testCase.sql).toMatch(/v_owner_count/)
      expect(testCase.sql).toMatch(/This is the only owner/)
      expect(testCase.sql).toMatch(/security definer/)
      expect(testCase.sql).toMatch(/set search_path = ''/)
    })
  }

  it('later hardening migrations are repeatable and keep the same signatures', () => {
    const pairs = [
      [
        migration(COMMERCE_DIR, COMMERCE_FIRST_INSTALL),
        migration(COMMERCE_DIR, COMMERCE_HARDENING),
      ],
      [
        migration(PLATFORM_DIR, PLATFORM_FIRST_INSTALL),
        migration(PLATFORM_DIR, PLATFORM_HARDENING),
      ],
    ]

    for (const [firstInstall, hardening] of pairs) {
      expect(hardening).toMatch(/create or replace function/)
      expect(hardening).toMatch(
        /revoke all on function[\s\S]*?from\s+public,\s*anon,\s*authenticated/i
      )
      expect(hardening).toMatch(
        /grant execute on function[\s\S]*?to\s+service_role/i
      )

      const before = functionParams(firstInstall)
      const after = functionParams(hardening)
      expect(Object.keys(after).sort()).toEqual(Object.keys(before).sort())
      for (const name of Object.keys(before)) {
        expect(after[name]).toEqual(before[name])
      }
    }
  })
})

// ---------------------------------------------------------------------------
// Static: Platform policy replay and ordering
// ---------------------------------------------------------------------------

describe('Phase 31.2 — Platform policy replay is idempotent', () => {
  it('the full Platform chain has no duplicate creates or failing drops', () => {
    expect(policyReplayProblems(PLATFORM_DIR)).toEqual([])
  })

  it('notification preference policies are dropped before every re-create', () => {
    const first = migration(
      PLATFORM_DIR,
      '20261128000010_settings_policies.sql'
    )
    const rls = migration(
      PLATFORM_DIR,
      '20261201000002_platform_rls_policies.sql'
    )
    const correction = migration(
      PLATFORM_DIR,
      '20261204000002_platform_app_settings_rls_correction.sql'
    )

    // Baseline creation (applied migration).
    expect(first).toMatch(
      /create policy "Users add their own notification preferences"/
    )
    expect(first).toMatch(
      /create policy "Users update their own notification preferences"/
    )

    // Both pending migrations re-create the same names, so both must drop.
    for (const sql of [rls, correction]) {
      expectDropBeforeCreate(sql, 'Users add their own notification preferences')
      expectDropBeforeCreate(
        sql,
        'Users update their own notification preferences'
      )
    }

    expectDropBeforeCreate(
      correction,
      'Users can read their own notification preferences'
    )
  })

  it('the correction migration drops every policy name it creates', () => {
    const sql = migration(
      PLATFORM_DIR,
      '20261204000002_platform_app_settings_rls_correction.sql'
    )
    for (const name of [
      'Workspace members can read workspace app settings',
      'Workspace admins can manage workspace app settings',
      'Users can read their own notification preferences',
      'Users add their own notification preferences',
      'Users update their own notification preferences',
    ]) {
      expectDropBeforeCreate(sql, name)
    }
  })

  it('the earlier RLS migration drops legacy and replacement policy names', () => {
    const sql = migration(
      PLATFORM_DIR,
      '20261201000002_platform_rls_policies.sql'
    )
    for (const name of [
      'Admins can manage workspace app settings',
      'Team can read workspace app settings',
      'Workspace members can view audit logs',
      'Workspace members can view media',
      'Workspace members can add media',
      'Workspace members can update their own media',
      'Workspace members can delete their own media',
      'Authenticated users can insert their own audit logs',
    ]) {
      expect(sql).toMatch(
        new RegExp(`drop policy if exists "${name}" on public\\.`)
      )
    }
  })
})

describe('Phase 31.2 — Platform fresh ordering', () => {
  const names = migrationNames(PLATFORM_DIR)

  it('adds app_settings.workspace_id before the policy that references it', () => {
    const addIndex = names.indexOf(
      '20261201000001_add_workspace_id_to_tables.sql'
    )
    const policyIndex = names.indexOf(
      '20261201000002_platform_rls_policies.sql'
    )
    expect(addIndex).toBeGreaterThanOrEqual(0)
    expect(policyIndex).toBeGreaterThan(addIndex)

    const addSql = migration(
      PLATFORM_DIR,
      '20261201000001_add_workspace_id_to_tables.sql'
    )
    expect(addSql).toMatch(
      /alter table public\.app_settings[\s\S]*?add column if not exists workspace_id/
    )
  })

  it('does not reference a Platform table that no migration creates', () => {
    for (const file of names) {
      const sql = stripLineComments(migration(PLATFORM_DIR, file))
      expect(sql).not.toMatch(/public\.stores\b/)
    }
  })

  it('performs no settings backfill (Phase 33 P5 correction)', () => {
    const sql = stripLineComments(migration(
      PLATFORM_DIR,
      '20261202000001_app_settings_workspace_id.sql'
    ))
    // Phase 33 (P5): the blanket studio/store backfill was an unapproved
    // ownership assignment. The migration must be schema-only; rows stay
    // quarantined with NULL workspace_id until an approved mapping exists.
    expect(sql).not.toMatch(/update\s+public\.app_settings/i)
    expect(sql).toMatch(/add column if not exists workspace_id/)
  })
})
