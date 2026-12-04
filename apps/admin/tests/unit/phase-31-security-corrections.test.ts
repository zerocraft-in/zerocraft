import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * Phase 31/31.1 security-invariant regression tests.
 *
 * These are STATIC tests over the SQL migration source. They do not connect to
 * a database and do not prove PostgreSQL RLS enforcement at runtime. They exist
 * so that a confirmed fix cannot be silently removed. Historical defects are
 * documented alongside the forward corrective migrations that supersede them.
 */

const MIGRATIONS = resolve(process.cwd(), '..', '..', 'infrastructure')

const COMMERCE_MIGRATIONS = resolve(
  MIGRATIONS,
  'commerce',
  'supabase',
  'migrations'
)

function platformMigration(name: string) {
  return readFileSync(
    resolve(MIGRATIONS, 'platform', 'supabase', 'migrations', name),
    'utf8'
  )
}

function commerceMigration(name: string) {
  return readFileSync(resolve(COMMERCE_MIGRATIONS, name), 'utf8')
}

function commerceMigrationNames() {
  return readdirSync(COMMERCE_MIGRATIONS)
    .filter((name) => name.endsWith('.sql'))
    .sort()
}

function section(sql: string, startMarker: string, endMarker?: string) {
  const start = sql.indexOf(startMarker)
  if (start === -1) return ''
  if (!endMarker) return sql.slice(start)
  const end = sql.indexOf(endMarker, start + startMarker.length)
  return sql.slice(start, end === -1 ? sql.length : end)
}

function stripLineComments(sql: string) {
  return sql
    .split(/\r?\n/)
    .map((line) => line.replace(/--.*$/, ''))
    .join('\n')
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

const COMMERCE_RECONCILIATION =
  '20261205000001_commerce_security_policy_reconciliation.sql'
const COMMERCE_RPC_HARDENING =
  '20261205000002_commerce_rpc_security_hardening.sql'
const PLATFORM_RPC_HARDENING =
  '20261205000001_platform_rpc_security_hardening.sql'

// A bare membership check authorizes a member of any store for every store's
// settings. The policy must correlate membership to the row's store_id.
const anyStoreMembership =
  /exists\s*\(\s*select 1 from public\.store_members sm\s*where sm\.auth_user_id = auth\.uid\(\)\s*\)/

// ---------------------------------------------------------------------------
// SEC-31-02 — Commerce app_settings and migration replay ordering
// ---------------------------------------------------------------------------

describe('SEC-31-02 — Commerce app_settings cross-store policy', () => {
  it('does not reference app_settings.store_id before the column exists', () => {
    const sql = commerceMigration(
      '20261201000002_commerce_rls_policies.sql'
    )

    // 20261203000001 adds app_settings.store_id. This earlier migration must
    // only remove the legacy any-store policy; it must not create the scoped
    // policies yet.
    expect(stripLineComments(sql)).not.toMatch(/app_settings\.store_id/)
    expect(sql).not.toMatch(
      /create policy "Store members can read store app settings"/
    )
    expect(sql).not.toMatch(
      /create policy "Store owners\/admins can manage store app settings"/
    )
    expect(sql).toMatch(
      /drop policy if exists "Store members can manage app settings"/
    )
  })

  it('adds app_settings.store_id before any policy references it', () => {
    const names = commerceMigrationNames()
    const addIndex = names.indexOf(
      '20261203000001_add_store_id_to_commerce_app_settings.sql'
    )
    const firstReferenceIndex = names.findIndex((name) =>
      stripLineComments(commerceMigration(name)).includes(
        'app_settings.store_id'
      )
    )

    expect(addIndex).toBeGreaterThanOrEqual(0)
    expect(firstReferenceIndex).toBeGreaterThan(addIndex)
  })

  it('removes legacy app_settings policies and scopes reads to the row store', () => {
    const sql = commerceMigration(COMMERCE_RECONCILIATION)
    const app = section(sql, '-- app_settings', '-- store_members')

    expect(app).toMatch(
      /drop policy if exists "Store members can manage app settings"/
    )
    expect(app).toMatch(
      /drop policy if exists "Store members can read store app settings"/
    )
    expect(app).toMatch(
      /drop policy if exists "Store owners\/admins can manage store app settings"/
    )
    expect(app).toMatch(/on public\.app_settings for select/)
    expect(app).toMatch(/on public\.app_settings for all/)
    expect(app).toMatch(
      /using\s*\([\s\S]*?sm\.store_id\s*=\s*app_settings\.store_id/
    )
    expect(app).toMatch(
      /with check\s*\([\s\S]*?sm\.store_id\s*=\s*app_settings\.store_id/
    )
    expect(app).toMatch(/store_id is not null/)
    expect(app).not.toMatch(anyStoreMembership)
    expect(app).not.toMatch(/limit\s+1/i)
  })

  it('re-creates app_settings policies idempotently without duplicate names', () => {
    const sql = commerceMigration(COMMERCE_RECONCILIATION)

    expectDropBeforeCreate(sql, 'Store members can read store app settings')
    expectDropBeforeCreate(
      sql,
      'Store owners/admins can manage store app settings'
    )

    const original = commerceMigration(
      '20261201000002_commerce_rls_policies.sql'
    )
    expect(original).not.toMatch(
      /create policy "Store members can read store app settings"/
    )
    expect(original).not.toMatch(
      /create policy "Store owners\/admins can manage store app settings"/
    )
  })

  it('keeps NULL store_id rows inaccessible to authenticated users', () => {
    const sql = commerceMigration(COMMERCE_RECONCILIATION)
    const app = section(sql, '-- app_settings', '-- store_members')

    // Both the SELECT policy and the FOR ALL write policy must reject NULL.
    const nullGuards = app.match(/store_id is not null/g) ?? []
    expect(nullGuards.length).toBeGreaterThanOrEqual(3)
  })
})

// ---------------------------------------------------------------------------
// SEC-31-02b — Legacy Commerce policies and row-correlated scoping
// ---------------------------------------------------------------------------

describe('SEC-31-02b — Legacy Commerce policy cleanup', () => {
  const sql = commerceMigration(COMMERCE_RECONCILIATION)

  it('drops the legacy any-store store_members policy', () => {
    expect(sql).toMatch(
      /drop policy if exists "Store members can manage store members"/
    )
  })

  it('drops and replaces the legacy inventory and payment policies', () => {
    expect(sql).toMatch(
      /drop policy if exists "Store members can manage inventory movements"/
    )
    expect(sql).toMatch(
      /drop policy if exists "Store members can manage payments"/
    )
  })

  it('scopes inventory_movements to the row store_id without LIMIT 1', () => {
    const block = section(sql, '-- inventory_movements', '-- payments')

    expect(block).toMatch(/on public\.inventory_movements for all/)
    expect(block).toMatch(
      /using\s*\([\s\S]*?sm\.store_id\s*=\s*inventory_movements\.store_id/
    )
    expect(block).toMatch(
      /with check\s*\([\s\S]*?sm\.store_id\s*=\s*inventory_movements\.store_id/
    )
    expect(block).toMatch(/store_id is not null/)
    expect(block).not.toMatch(/limit\s+1/i)
  })

  it('scopes payments to the row store_id without LIMIT 1', () => {
    const block = section(sql, '-- payments')

    expect(block).toMatch(/on public\.payments for all/)
    expect(block).toMatch(
      /using\s*\([\s\S]*?sm\.store_id\s*=\s*payments\.store_id/
    )
    expect(block).toMatch(
      /with check\s*\([\s\S]*?sm\.store_id\s*=\s*payments\.store_id/
    )
    expect(block).toMatch(/store_id is not null/)
    expect(block).not.toMatch(/limit\s+1/i)
  })

  it('leaves the row-scoped store_members policies from 20261204000003 intact', () => {
    const scoped = commerceMigration(
      '20261204000003_store_members_rls_limit1_removal.sql'
    )

    expect(scoped).toMatch(
      /create policy "Store members can view store members"/
    )
    expect(scoped).toMatch(
      /create policy "Store owners\/admins can manage store members"/
    )
    expect(scoped).toMatch(/sm\.store_id\s*=\s*store_members\.store_id/)
    expect(stripLineComments(scoped)).not.toMatch(/limit\s+1/i)
  })
})

// ---------------------------------------------------------------------------
// SEC-31-03 — Platform app_settings key resolution
// ---------------------------------------------------------------------------

describe('SEC-31-03 — Platform app_settings key resolution', () => {
  it('the corrective migration uses split_part on the key prefix', () => {
    const sql = platformMigration(
      '20261204000002_platform_app_settings_rls_correction.sql'
    )
    expect(sql).toMatch(
      /split_part\s*\(\s*app_settings\.key\s*,\s*'\.'\s*,\s*1\s*\)/
    )
  })

  it('the workspace_id migration assigns no ownership (Phase 33 P5 correction)', () => {
    const sql = stripLineComments(platformMigration(
      '20261202000001_app_settings_workspace_id.sql'
    ))
    // Phase 33 (P5): the backfill was removed — workspace ownership of
    // settings rows requires an approved per-row mapping, never a migration
    // bulk update. Rows stay NULL/quarantined.
    expect(sql).not.toMatch(/update\s+public\.app_settings/i)
    expect(sql).not.toMatch(/w\.slug\s*=\s*key::text/)
  })
})

// ---------------------------------------------------------------------------
// SEC-31-01 — Atomic member RPC execution security
// ---------------------------------------------------------------------------

describe('SEC-31-01 — Atomic member RPCs must not be callable by users', () => {
  const platformHistorical = platformMigration(
    '20261204000001_studio_atomic_last_owner_protection.sql'
  )
  const commerceHistorical = commerceMigration(
    '20261203000003_atomic_last_owner_protection.sql'
  )
  const platformHardened = platformMigration(PLATFORM_RPC_HARDENING)
  const commerceHardened = commerceMigration(COMMERCE_RPC_HARDENING)

  it('the first-install platform migration is already hardened (no user execution)', () => {
    // Phase 31.2: the migration is demonstrably unapplied, so the first
    // installed version must not expose the forged-caller defect.
    expect(platformHistorical).not.toMatch(
      /grant\s+execute[\s\S]*?to\s+(authenticated|anon|public)/i
    )
    expect(platformHistorical).toMatch(
      /revoke all on function[\s\S]*?from\s+public,\s*anon,\s*authenticated/i
    )
    expect(platformHistorical).toMatch(
      /grant execute on function[\s\S]*?to\s+service_role/i
    )
    expect(platformHistorical).toMatch(
      /v_uid\s+uuid\s*:=\s*auth\.uid\(\)/
    )
  })

  it('the first-install commerce migration is already hardened (no user execution)', () => {
    // Phase 31.2: same rule for the Commerce RPC migration.
    expect(commerceHistorical).not.toMatch(
      /grant\s+execute[\s\S]*?to\s+(authenticated|anon|public)/i
    )
    expect(commerceHistorical).toMatch(
      /revoke all on function[\s\S]*?from\s+public,\s*anon,\s*authenticated/i
    )
    expect(commerceHistorical).toMatch(
      /grant execute on function[\s\S]*?to\s+service_role/i
    )
    expect(commerceHistorical).toMatch(
      /v_uid\s+uuid\s*:=\s*auth\.uid\(\)/
    )
  })

  it('the hardened platform migration revokes user execution and grants service_role only', () => {
    expect(platformHardened).toMatch(
      /revoke all on function[\s\S]*?from\s+public,\s*anon,\s*authenticated/i
    )
    expect(platformHardened).toMatch(
      /grant execute on function[\s\S]*?to\s+service_role/i
    )
    expect(platformHardened).not.toMatch(
      /grant\s+execute[\s\S]*?to\s+(authenticated|anon|public)/i
    )
  })

  it('the hardened commerce migration revokes user execution and grants service_role only', () => {
    expect(commerceHardened).toMatch(
      /revoke all on function[\s\S]*?from\s+public,\s*anon,\s*authenticated/i
    )
    expect(commerceHardened).toMatch(
      /grant execute on function[\s\S]*?to\s+service_role/i
    )
    expect(commerceHardened).not.toMatch(
      /grant\s+execute[\s\S]*?to\s+(authenticated|anon|public)/i
    )
  })

  it('both hardened migrations are SECURITY DEFINER with an empty search_path', () => {
    for (const sql of [platformHardened, commerceHardened]) {
      expect(sql).toMatch(/security definer/)
      expect(sql).toMatch(/set search_path = ''/)
    }
  })

  it('both hardened migrations bind the caller to auth.uid()', () => {
    for (const sql of [platformHardened, commerceHardened]) {
      expect(sql).toMatch(/v_uid\s+uuid\s*:=\s*auth\.uid\(\)/)
      expect(sql).toMatch(/p_caller_id\s+is\s+distinct\s+from\s+v_uid/i)
      expect(sql).toMatch(/auth\.role\(\)\s*=\s*'service_role'/)
      expect(sql).toMatch(/v_actor_id/)
    }

    expect(platformHardened).toMatch(/sm\.profile_id\s*=\s*v_actor_id/)
    expect(commerceHardened).toMatch(/sm\.auth_user_id\s*=\s*v_actor_id/)
  })

  it('both hardened migrations preserve advisory locking and last-owner protection', () => {
    for (const sql of [platformHardened, commerceHardened]) {
      expect(sql).toMatch(/pg_advisory_xact_lock/)
      expect(sql).toMatch(/v_owner_count/)
      expect(sql).toMatch(/This is the only owner/)
    }
  })

  it('the historical commerce removal function declares v_target_role (fresh replay)', () => {
    const block = section(
      commerceHistorical,
      'create or replace function public.remove_store_member_atomic',
      'revoke all on function public.remove_store_member_atomic'
    )

    // The function selected into v_target_role without declaring it. PL/pgSQL
    // resolves INTO targets at CREATE FUNCTION time, so an undeclared target
    // aborts a fresh replay before the forward hardening migration can run.
    expect(block).toMatch(/v_target_role\s+text;/)
    expect(block).toMatch(/into\s+v_target_auth_user_id,\s*v_target_role/)
  })

  it('hardened migrations replace the historical signatures instead of adding overloads', () => {
    for (const [hardened, historical] of [
      [platformHardened, platformHistorical],
      [commerceHardened, commerceHistorical],
    ]) {
      const before = functionParams(historical)
      const after = functionParams(hardened)

      expect(Object.keys(after).sort()).toEqual(Object.keys(before).sort())
      for (const name of Object.keys(before)) {
        expect(after[name]).toEqual(before[name])
      }
    }
  })
})

// ---------------------------------------------------------------------------
// Existing documented gaps
// ---------------------------------------------------------------------------

describe('SEC-31-07 — order_items tenant column gap', () => {
  it('order_items has no store_id column in the base migration (documented gap)', () => {
    const sql = commerceMigration('20261127000002_orders.sql')
    const orderItemsBlock = sql.match(
      /create table if not exists public\.order_items[\s\S]*?\);/
    )
    expect(orderItemsBlock).not.toBeNull()
    expect(orderItemsBlock![0]).not.toMatch(/store_id/)
  })
})

describe('SEC-31-10 — app_settings key is globally unique', () => {
  it('platform app_settings.key is the primary key', () => {
    const sql = platformMigration('20261128000007_app_settings.sql')
    expect(sql).toMatch(/key\s+text\s+primary key/)
  })

  it('commerce app_settings.key is the primary key', () => {
    const sql = commerceMigration('20261128000004_store_settings.sql')
    expect(sql).toMatch(/key\s+text\s+primary key/)
  })
})
