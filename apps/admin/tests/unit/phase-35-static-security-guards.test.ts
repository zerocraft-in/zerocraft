import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * Phase 35 — static security regression guards.
 *
 * Closes the four coverage gaps identified by the Phase 34 independent
 * verification (helper ACLs, trigger search_path pinning, Platform workspaces
 * INSERT policy, Commerce stores policies) and documents the D1 tenant-move
 * trigger limitation as a P38-D15 dependency.
 *
 * STATIC tests over migration source only. No database is contacted and
 * nothing here proves PostgreSQL RLS, ACL, or trigger behavior at runtime.
 */

const INFRA = resolve(process.cwd(), '..', '..', 'infrastructure')

const PLATFORM_TENANT = resolve(
  INFRA,
  'platform',
  'supabase',
  'migrations',
  '20261206000001_platform_rls_tenant_boundary_corrections.sql'
)

const COMMERCE_SCHEMA = resolve(
  INFRA,
  'commerce',
  'supabase',
  'migrations',
  '20261206000001_commerce_store_schema_additions.sql'
)

const COMMERCE_TENANT = resolve(
  INFRA,
  'commerce',
  'supabase',
  'migrations',
  '20261206000002_commerce_store_rls_tenant_boundary_corrections.sql'
)

const COMMERCE_RLS = resolve(
  INFRA,
  'commerce',
  'supabase',
  'migrations',
  '20261201000002_commerce_rls_policies.sql'
)

const PLATFORM_RLS = resolve(
  INFRA,
  'platform',
  'supabase',
  'migrations',
  '20261201000002_platform_rls_policies.sql'
)

function read(path: string) {
  return readFileSync(path, 'utf8')
}

function stripLineComments(sql: string) {
  return sql
    .split(/\r?\n/)
    .map((line) => line.replace(/--.*$/, ''))
    .join('\n')
}

/** Extracts a `create or replace function <name> ... $$;` block. */
function functionBody(sql: string, name: string): string {
  const start = sql.indexOf(`create or replace function ${name}`)
  expect(start).toBeGreaterThanOrEqual(0)
  const end = sql.indexOf('$$;', start)
  expect(end).toBeGreaterThan(start)
  return sql.slice(start, end)
}

/** Extracts a `create policy "<name>" ... ;` block (terminated by `;`). */
function policyBlock(sql: string, name: string): string {
  const start = sql.indexOf(`create policy "${name}"`)
  expect(start).toBeGreaterThanOrEqual(0)
  const end = sql.indexOf(';', start)
  expect(end).toBeGreaterThan(start)
  return sql.slice(start, end)
}

// ---------------------------------------------------------------------------
// Guard 1 — helper function ACLs (5 policy helpers + 2 trigger functions)
// ---------------------------------------------------------------------------

describe('Phase 35 guard 1 — helper function revocations and grants', () => {
  const platformHelpers = ['shares_workspace_with', 'is_workspace_member', 'can_manage_workspace']
  const commerceHelpers = ['is_store_member', 'can_manage_store']

  it('revokes every policy helper from public and anon before granting', () => {
    const platform = stripLineComments(read(PLATFORM_TENANT))
    const commerce = stripLineComments(read(COMMERCE_TENANT))

    for (const helper of platformHelpers) {
      const revoke = platform.indexOf(
        `revoke all on function public.${helper}(uuid) from public, anon;`
      )
      const grantAuth = platform.indexOf(
        `grant execute on function public.${helper}(uuid) to authenticated;`
      )
      const grantService = platform.indexOf(
        `grant execute on function public.${helper}(uuid) to service_role;`
      )
      expect(revoke, `${helper} revoked from public, anon`).toBeGreaterThanOrEqual(0)
      expect(grantAuth, `${helper} granted to authenticated`).toBeGreaterThan(revoke)
      expect(grantService, `${helper} granted to service_role`).toBeGreaterThan(grantAuth)
    }

    for (const helper of commerceHelpers) {
      const revoke = commerce.indexOf(
        `revoke all on function public.${helper}(uuid) from public, anon;`
      )
      const grantAuth = commerce.indexOf(
        `grant execute on function public.${helper}(uuid) to authenticated;`
      )
      const grantService = commerce.indexOf(
        `grant execute on function public.${helper}(uuid) to service_role;`
      )
      expect(revoke, `${helper} revoked from public, anon`).toBeGreaterThanOrEqual(0)
      expect(grantAuth, `${helper} granted to authenticated`).toBeGreaterThan(revoke)
      expect(grantService, `${helper} granted to service_role`).toBeGreaterThan(grantAuth)
    }
  })

  it('never grants the helpers to anon or PUBLIC', () => {
    for (const sql of [read(PLATFORM_TENANT), read(COMMERCE_TENANT), read(COMMERCE_SCHEMA)]) {
      const stripped = stripLineComments(sql)
      expect(stripped).not.toMatch(
        /grant\s+execute\s+on\s+function\s+public\.(shares_workspace_with|is_workspace_member|can_manage_workspace|is_store_member|can_manage_store)\b[^;]*\bto\s+(anon|public)\b/i
      )
    }
  })

  it('defines both trigger functions as returns trigger with no EXECUTE grant', () => {
    // Trigger functions are not RPC-callable, so the absent grant is inert
    // (Phase 34 D2 — cosmetic ACL deviation, documented here so a future
    // migration that adds one cannot happen silently).
    for (const [file, fn] of [
      [read(PLATFORM_TENANT), 'public.enforce_workspace_last_owner'],
      [read(COMMERCE_TENANT), 'public.enforce_store_last_owner'],
    ] as const) {
      const body = functionBody(file, fn)
      expect(body).toMatch(/returns trigger/)
      expect(file).not.toMatch(
        new RegExp(`grant execute on function ${fn}\\b`)
      )
    }
  })
})

// ---------------------------------------------------------------------------
// Guard 2 — trigger functions pin search_path safely
// ---------------------------------------------------------------------------

describe('Phase 35 guard 2 — trigger function search_path pinning', () => {
  it('pins search_path = "" with security definer on both last-owner triggers', () => {
    const platform = read(PLATFORM_TENANT)
    const commerce = read(COMMERCE_TENANT)

    for (const [sql, fn] of [
      [platform, 'public.enforce_workspace_last_owner'],
      [commerce, 'public.enforce_store_last_owner'],
    ] as const) {
      const body = functionBody(stripLineComments(sql), fn)
      expect(body, `${fn} is security definer`).toMatch(/security definer/)
      expect(body, `${fn} pins search_path`).toMatch(/set search_path = ''/)
    }
  })

  it('keeps every trigger body schema-qualified (no bare table references)', () => {
    const bodies = [
      functionBody(stripLineComments(read(PLATFORM_TENANT)), 'public.enforce_workspace_last_owner'),
      functionBody(stripLineComments(read(COMMERCE_TENANT)), 'public.enforce_store_last_owner'),
    ]
    for (const body of bodies) {
      // auth.users / public.* / auth.uid() are always qualified; hashtext and
      // pg_advisory_xact_lock resolve via the implicit pg_catalog.
      expect(body).not.toMatch(/(?<!\.)\bfrom\s+(?!auth\.|public\.|pg_catalog\.)(\w+)/)
      expect(body).toMatch(/auth\.users/)
    }
  })
})

// ---------------------------------------------------------------------------
// Guard 3 — Platform workspaces INSERT policy boundaries
// ---------------------------------------------------------------------------

describe('Phase 35 guard 3 — Platform workspaces policies', () => {
  it('replaces the global-role management policy with scoped update/delete', () => {
    const sql = stripLineComments(read(PLATFORM_TENANT))
    expect(sql).toMatch(
      /drop policy if exists "Admins can manage workspaces" on public\.workspaces/
    )

    const updateBlock = policyBlock(sql, 'Workspace owners and admins can manage their workspace')
    expect(updateBlock).toMatch(/for update/)
    expect(updateBlock).toMatch(/using \(public\.can_manage_workspace\(workspaces\.id\)\)/)
    expect(updateBlock).toMatch(/with check \(public\.can_manage_workspace\(workspaces\.id\)\)/)

    const deleteBlock = policyBlock(sql, 'Workspace owners and admins can delete their workspace')
    expect(deleteBlock).toMatch(/for delete/)
    expect(deleteBlock).toMatch(/using \(public\.can_manage_workspace\(workspaces\.id\)\)/)
  })

  it('restricts workspace creation to global owner/admin with WITH CHECK only', () => {
    const sql = stripLineComments(read(PLATFORM_TENANT))
    const insertBlock = policyBlock(sql, 'Global admins can create workspaces')

    expect(insertBlock).toMatch(/for insert/)
    expect(insertBlock).toMatch(
      /with check \(public\.current_user_role\(\) in \('owner', 'admin'\)\)/
    )
    // INSERT policies carry WITH CHECK only — an INSERT USING clause would be
    // dead weight and must not appear.
    expect(insertBlock).not.toMatch(/using\s*\(/)
  })

  it('leaves workspace reads member-scoped (no any-authenticated select survives)', () => {
    // The final active select policy comes from 20261201000002: the legacy
    // any-authenticated "Team can view workspaces" must be dropped there and
    // never recreated.
    const rls = stripLineComments(read(PLATFORM_RLS))
    expect(rls).toMatch(/drop policy if exists "Team can view workspaces" on public\.workspaces/)

    const selectBlock = policyBlock(rls, 'Members can view their workspaces')
    expect(selectBlock).toMatch(/wm\.profile_id = auth\.uid\(\)/)

    const tenant = stripLineComments(read(PLATFORM_TENANT))
    // The Phase 33 migration must not widen workspace reads back.
    expect(tenant).not.toMatch(
      /create policy[\s\S]*?on public\.workspaces for select[\s\S]*?auth\.role\(\) = 'authenticated'[\s\S]*?;/
    )
  })
})

// ---------------------------------------------------------------------------
// Guard 4 — Commerce stores policies
// ---------------------------------------------------------------------------

describe('Phase 35 guard 4 — Commerce stores policies', () => {
  it('drops the legacy store policy names before creating the scoped ones', () => {
    const sql = stripLineComments(read(COMMERCE_RLS))
    const dropView = sql.indexOf('drop policy if exists "Store members can view stores"')
    const dropManageScoped = sql.indexOf('drop policy if exists "Store admins can manage stores"')
    const createView = sql.indexOf('create policy "Store members can view their store"')
    const createManage = sql.indexOf('create policy "Store admins can manage stores"')

    expect(dropView).toBeGreaterThanOrEqual(0)
    expect(dropManageScoped).toBeGreaterThan(dropView)
    expect(createView).toBeGreaterThan(dropManageScoped)
    expect(createManage).toBeGreaterThan(createView)
    // The pre-Phase-31.2 name "Admins can manage stores" must not reappear.
    expect(sql).not.toMatch(/drop policy if exists "Admins can manage stores"/)
    expect(sql).not.toMatch(/create policy "Admins can manage stores"/)
  })

  it('scopes store reads to membership in the exact store', () => {
    const sql = stripLineComments(read(COMMERCE_RLS))
    const selectBlock = policyBlock(sql, 'Store members can view their store')

    expect(selectBlock).toMatch(/auth\.role\(\) = 'authenticated'/)
    expect(selectBlock).toMatch(/sm\.store_id = stores\.id/)
    expect(selectBlock).toMatch(/sm\.auth_user_id = auth\.uid\(\)/)
    // Caller-filtered: the inner membership query can only see the caller's
    // own rows, so no cross-store read is possible even if membership rows
    // widen later.
    expect(selectBlock).not.toMatch(/limit\s+1/i)
  })

  it('scopes store writes to owner/admin of the row store with equivalent USING/WITH CHECK', () => {
    const sql = stripLineComments(read(COMMERCE_RLS))
    const manageBlock = policyBlock(sql, 'Store admins can manage stores')

    expect(manageBlock).toMatch(/for all/)
    const usingCount = (manageBlock.match(/exists \(/g) ?? []).length
    expect(usingCount).toBe(2) // using + with check, same shape
    expect(manageBlock).toMatch(/sm\.store_id = stores\.id/)
    expect(manageBlock).toMatch(/sm\.role in \('owner', 'admin'\)/)
    expect(manageBlock).not.toMatch(/limit\s+1/i)
  })

  it('keeps the stores policies active (no later migration drops them)', () => {
    const { readdirSync } = require('node:fs') as typeof import('node:fs')
    const dir = resolve(INFRA, 'commerce', 'supabase', 'migrations')
    const laterDrops: string[] = []
    for (const name of readdirSync(dir).filter((n: string) => n.endsWith('.sql')).sort()) {
      const sql = readFileSync(resolve(dir, name), 'utf8')
      const isOwnPreDrop =
        name === '20261201000002_commerce_rls_policies.sql'
      for (const policy of ['Store members can view their store', 'Store admins can manage stores']) {
        if (sql.includes(`drop policy if exists "${policy}"`) && !isOwnPreDrop) {
          laterDrops.push(`${name}: ${policy}`)
        }
      }
    }
    expect(laterDrops).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// D1 — tenant-move trigger limitation (documented, not fixed)
// ---------------------------------------------------------------------------

describe('Phase 35 D1 — last-owner triggers do not intercept tenant moves', () => {
  it('documents that the triggers fire only on role changes and deletes', () => {
    // The trigger creation statements are intentionally narrow:
    //   before update of role or delete on <table>
    // An UPDATE that moves an owner row to a different tenant (changing
    // workspace_id / store_id while role stays 'owner') therefore does NOT
    // fire the trigger. This is unreachable today — member-table writes are
    // revoked from anon/authenticated and no application code moves
    // membership rows — but it MUST be closed when the multi-store /
    // custom-workspace model (P38-D15) is implemented.
    //
    // P38-D15 IS NOT APPROVED (0 of 24 decisions approved); no tenant-move
    // policy is implemented here and none may be without that decision.
    for (const [file, table] of [
      [read(PLATFORM_TENANT), 'public.workspace_members'],
      [read(COMMERCE_TENANT), 'public.store_members'],
    ] as const) {
      const stripped = stripLineComments(file)
      const trigger = stripped.match(
        new RegExp(`create trigger enforce_\\w+\\s+before ([^;]+) on ${table.replace('.', '\\.')}`)
      )?.[1]
      expect(trigger).toBeDefined()
      // Narrow fire condition: role-only updates + deletes.
      expect(trigger).toMatch(/update of role or delete/)
      // Document the gap: a plain `before update on` (any-column) trigger is
      // NOT present — that is exactly the tenant-move blind spot.
      expect(trigger).not.toMatch(/^update on/)
    }
  })

  it('keeps member-table write revocations in place while the gap is open', () => {
    // The compensating control for the D1 blind spot.
    expect(stripLineComments(read(PLATFORM_TENANT))).toMatch(
      /revoke insert, update, delete on public\.workspace_members from anon, authenticated/
    )
    expect(stripLineComments(read(COMMERCE_TENANT))).toMatch(
      /revoke insert, update, delete on public\.store_members from anon, authenticated/
    )
  })
})
