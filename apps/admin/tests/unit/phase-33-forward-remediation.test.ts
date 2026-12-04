import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * Phase 33 — forward-only P1–P7 / C1–C8 remediation regression tests.
 *
 * STATIC tests over the migration and application source. No database is
 * contacted and nothing here proves PostgreSQL RLS enforcement at runtime;
 * runtime RLS/RPC verification remains an owner-gated Phase 37/39A activity.
 * These tests exist so that a Phase 33 correction cannot be silently
 * reverted.
 */

const INFRA = resolve(process.cwd(), '..', '..', 'infrastructure')

function platformMigration(name: string) {
  return readFileSync(
    resolve(INFRA, 'platform', 'supabase', 'migrations', name),
    'utf8'
  )
}

function commerceMigration(name: string) {
  return readFileSync(
    resolve(INFRA, 'commerce', 'supabase', 'migrations', name),
    'utf8'
  )
}

function stripLineComments(sql: string) {
  return sql
    .split(/\r?\n/)
    .map((line) => line.replace(/--.*$/, ''))
    .join('\n')
}

const PLATFORM_TENANT =
  '20261206000001_platform_rls_tenant_boundary_corrections.sql'
const COMMERCE_SCHEMA =
  '20261206000001_commerce_store_schema_additions.sql'
const COMMERCE_TENANT =
  '20261206000002_commerce_store_rls_tenant_boundary_corrections.sql'

const platformTenant = () => platformMigration(PLATFORM_TENANT)
const commerceTenant = () => commerceMigration(COMMERCE_TENANT)

// ---------------------------------------------------------------------------
// Forward migrations exist and are ordered after the Phase 31.1 chain
// ---------------------------------------------------------------------------

describe('Phase 33 — forward migration inventory', () => {
  it('creates both forward migrations after every prior migration', () => {
    expect(PLATFORM_TENANT > '20261205000001_platform_rpc_security_hardening.sql').toBe(true)
    expect(COMMERCE_TENANT > '20261205000002_commerce_rpc_security_hardening.sql').toBe(true)
    expect(COMMERCE_TENANT > COMMERCE_SCHEMA).toBe(true)
  })

  it('never grants member-table write privileges back to users', () => {
    for (const sql of [platformTenant(), commerceTenant()]) {
      const stripped = stripLineComments(sql)
      expect(stripped).not.toMatch(
        /grant\s+(insert|update|delete|all)[\s\S]*?on\s+(?:public\.)?(?:workspace_members|store_members)/i
      )
    }
  })
})

// ---------------------------------------------------------------------------
// P1 — profile leak removed with a correlated, recursion-free check
// ---------------------------------------------------------------------------

describe('Phase 33 — P1 profile leak', () => {
  it('scopes profile visibility to shared workspaces via a definer helper', () => {
    const sql = stripLineComments(platformTenant())

    expect(sql).toMatch(
      /create policy "Workspace members can view profiles"[\s\S]*?auth\.uid\(\) = id[\s\S]*?public\.shares_workspace_with\(profiles\.id\)/
    )
    // The old uncorrelated global-admin branch must be gone.
    expect(sql).not.toMatch(
      /create policy "Admins can view all profiles"/
    )
  })

  it('defines shares_workspace_with as a security definer helper', () => {
    const sql = stripLineComments(platformTenant())
    expect(sql).toMatch(
      /create or replace function public\.shares_workspace_with\(p_target_profile_id uuid\)[\s\S]*?security definer[\s\S]*?set search_path = ''/
    )
    expect(sql).toMatch(
      /grant execute on function public\.shares_workspace_with\(uuid\) to authenticated/
    )
  })
})

// ---------------------------------------------------------------------------
// P2 — studio-only writes replaced by row-correlated workspace boundary
// ---------------------------------------------------------------------------

describe('Phase 33 — P2 studio-only policies', () => {
  const tables: Array<[string, string]> = [
    ['clients', 'clients'],
    ['blog_posts', 'blog posts'],
    ['support_tickets', 'tickets'],
    ['project_templates', 'templates'],
    ['invoices', 'invoices'],
  ]

  it.each(tables)('scopes %s to the row workspace with equivalent USING/WITH CHECK', (table, policyName) => {
    const sql = stripLineComments(platformTenant())

    expect(sql).toMatch(
      new RegExp(`drop policy if exists "Studio members can manage ${policyName}"`)
    )
    expect(sql).toMatch(
      new RegExp(
        `create policy "Workspace members can manage ${policyName}"[\\s\\S]*?workspace_id is not null[\\s\\S]*?public\\.is_workspace_member\\(${table}\\.workspace_id\\)[\\s\\S]*?with check \\([\\s\\S]*?public\\.is_workspace_member\\(${table}\\.workspace_id\\)`
      )
    )
  })

  it('uses no limit 1 tenant selection anywhere in the corrections', () => {
    for (const sql of [platformTenant(), commerceTenant(), commerceMigration(COMMERCE_SCHEMA)]) {
      expect(stripLineComments(sql)).not.toMatch(/limit\s+1/i)
    }
  })
})

// ---------------------------------------------------------------------------
// P3 — global-role workspace/member management replaced by scoped checks
// ---------------------------------------------------------------------------

describe('Phase 33 — P3 global-role management', () => {
  it('drops the global workspace management policy and scopes updates', () => {
    const sql = stripLineComments(platformTenant())

    expect(sql).toMatch(/drop policy if exists "Admins can manage workspaces" on public\.workspaces/)
    expect(sql).toMatch(
      /create policy "Workspace owners and admins can manage their workspace"[\s\S]*?public\.can_manage_workspace\(workspaces\.id\)/
    )
  })

  it('scopes workspace membership management to the row workspace', () => {
    const sql = stripLineComments(platformTenant())

    expect(sql).toMatch(/drop policy if exists "Admins can manage membership" on public\.workspace_members/)
    expect(sql).toMatch(
      /create policy "Workspace owners and admins can manage membership"[\s\S]*?public\.can_manage_workspace\(workspace_members\.workspace_id\)[\s\S]*?with check \(public\.can_manage_workspace\(workspace_members\.workspace_id\)\)/
    )
  })

  it('defines can_manage_workspace as a security definer helper', () => {
    const sql = stripLineComments(platformTenant())
    expect(sql).toMatch(
      /create or replace function public\.can_manage_workspace\(p_workspace_id uuid\)[\s\S]*?security definer[\s\S]*?set search_path = ''/
    )
  })
})

// ---------------------------------------------------------------------------
// P4 — direct member DML revoked + last-owner trigger (Platform)
// ---------------------------------------------------------------------------

describe('Phase 33 — P4 workspace_members write bypass', () => {
  it('revokes direct writes from anon and authenticated', () => {
    const sql = stripLineComments(platformTenant())
    expect(sql).toMatch(
      /revoke insert, update, delete on public\.workspace_members from anon, authenticated/
    )
  })

  it('adds a last-owner trigger with an advisory lock and auth-user guard', () => {
    const sql = stripLineComments(platformTenant())

    expect(sql).toMatch(
      /create trigger enforce_workspace_last_owner\s+before update of role or delete on public\.workspace_members/
    )
    expect(sql).toMatch(
      /pg_advisory_xact_lock\(hashtext\('workspace_members:' \|\| (OLD\.)?workspace_id/
    )
    // Cascaded deletes from auth user deletion must pass through, so the
    // trigger checks that the owner's auth user still exists.
    expect(sql).toMatch(
      /select exists \(\s*select 1 from auth\.users u where u\.id = OLD\.profile_id/
    )
  })
})

// ---------------------------------------------------------------------------
// P5 — the unapproved app_settings backfill is gone
// ---------------------------------------------------------------------------

describe('Phase 33 — P5 unapproved backfill removed', () => {
  it('leaves 20261202000001 schema-only with no data mutation', () => {
    const sql = stripLineComments(
      platformMigration('20261202000001_app_settings_workspace_id.sql')
    )
    expect(sql).not.toMatch(/update\s+public\.app_settings/i)
    expect(sql).toMatch(/add column if not exists workspace_id/)
  })

  it('performs no data writes in any new forward migration', () => {
    for (const sql of [platformTenant(), commerceTenant(), commerceMigration(COMMERCE_SCHEMA)]) {
      expect(stripLineComments(sql)).not.toMatch(/^\s*update\s+public\./im)
      expect(stripLineComments(sql)).not.toMatch(/^\s*insert\s+into\s+public\./im)
    }
  })
})

// ---------------------------------------------------------------------------
// P6 / C6 — the app_settings primary key is intentionally untouched
// ---------------------------------------------------------------------------

describe('Phase 33 — P6/C6 primary key preserved', () => {
  it('changes no app_settings primary key or unique constraint', () => {
    for (const sql of [platformTenant(), commerceTenant(), commerceMigration(COMMERCE_SCHEMA)]) {
      expect(sql).not.toMatch(
        /drop constraint\s+(if exists\s+)?\w*pkey/i
      )
      expect(sql).not.toMatch(/primary key \((workspace_id|store_id),\s*key\)/i)
    }
  })
})

// ---------------------------------------------------------------------------
// C1 — LIMIT 1 ownership selection replaced by row-correlated checks
// ---------------------------------------------------------------------------

describe('Phase 33 — C1 arbitrary tenant selection', () => {
  const tables: Array<[string, string]> = [
    ['products', 'products'],
    ['orders', 'orders'],
    ['store_customers', 'customers'],
    ['warehouses', 'warehouses'],
  ]

  it.each(tables)('correlates %s membership to the row store with equivalent USING/WITH CHECK', (table, policyName) => {
    const sql = stripLineComments(commerceTenant())

    expect(sql).toMatch(
      new RegExp(
        `create policy "Store members can manage ${policyName}"[\\s\\S]*?store_id is not null[\\s\\S]*?public\\.is_store_member\\(${table}\\.store_id\\)[\\s\\S]*?with check \\([\\s\\S]*?public\\.is_store_member\\(${table}\\.store_id\\)`
      )
    )
  })

  it('derives the order_items boundary from the parent order', () => {
    const sql = stripLineComments(commerceTenant())
    expect(sql).toMatch(
      /create policy "Store members can manage order items"[\s\S]*?from public\.orders o[\s\S]*?o\.id = order_items\.order_id[\s\S]*?public\.is_store_member\(o\.store_id\)/
    )
  })
})

// ---------------------------------------------------------------------------
// C2 — order_items.store_id added additively, no backfill
// ---------------------------------------------------------------------------

describe('Phase 33 — C2 order_items store column', () => {
  it('adds a nullable, unpopulated store_id with an index', () => {
    const sql = stripLineComments(commerceMigration(COMMERCE_SCHEMA))
    expect(sql).toMatch(
      /alter table public\.order_items\s+add column if not exists store_id uuid/
    )
    expect(sql).toMatch(/create index if not exists order_items_store_id_idx/)
  })
})

// ---------------------------------------------------------------------------
// C3/C4/C8 — admin self-promotion and last-owner bypass closed
// ---------------------------------------------------------------------------

describe('Phase 33 — C3/C4/C8 store member write bypass', () => {
  it('revokes direct writes from anon and authenticated', () => {
    const sql = stripLineComments(commerceTenant())
    expect(sql).toMatch(
      /revoke insert, update, delete on public\.store_members from anon, authenticated/
    )
  })

  it('requires owner/admin membership in the row store for member writes', () => {
    const sql = stripLineComments(commerceTenant())
    expect(sql).toMatch(
      /create policy "Store owners\/admins can manage store members"[\s\S]*?public\.can_manage_store\(store_members\.store_id\)[\s\S]*?with check \([\s\S]*?public\.can_manage_store\(store_members\.store_id\)/
    )
    // The vacuous self-update branch that allowed self-promotion must not
    // reappear.
    expect(sql).not.toMatch(/auth\.uid\(\) = store_members\.auth_user_id/)
  })

  it('adds a last-owner trigger with an advisory lock and auth-user guard', () => {
    const sql = stripLineComments(commerceTenant())

    expect(sql).toMatch(
      /create trigger enforce_store_last_owner\s+before update of role or delete on public\.store_members/
    )
    expect(sql).toMatch(
      /pg_advisory_xact_lock\(hashtext\('store_member:' \|\| (OLD\.)?store_id/
    )
    expect(sql).toMatch(
      /select exists \(\s*select 1 from auth\.users u where u\.id = OLD\.auth_user_id/
    )
  })

  it('defines is_store_member / can_manage_store as security definer helpers', () => {
    const sql = stripLineComments(commerceTenant())
    expect(sql).toMatch(
      /create or replace function public\.is_store_member\(p_store_id uuid\)[\s\S]*?security definer[\s\S]*?set search_path = ''/
    )
    expect(sql).toMatch(
      /create or replace function public\.can_manage_store\(p_store_id uuid\)[\s\S]*?security definer[\s\S]*?set search_path = ''/
    )
    expect(sql).toMatch(
      /grant execute on function public\.is_store_member\(uuid\) to authenticated/
    )
  })
})

// ---------------------------------------------------------------------------
// C9 — self-referential RLS recursion (42P17) removed
// ---------------------------------------------------------------------------

describe('Phase 33 — C9 policy recursion', () => {
  it('uses no direct store_members self-reference inside its own policies', () => {
    const section = commerceTenant().split('store_members: recursion-free')[1]
    expect(section).toBeDefined()
    const stripped = stripLineComments(section)
    expect(stripped).not.toMatch(
      /create policy[\s\S]*?select 1 from public\.store_members sm[\s\S]*?where sm\.store_id = store_members\.store_id/
    )
  })

  it('breaks the platform profiles ↔ workspace_members policy cycle', () => {
    const sql = stripLineComments(platformTenant())

    // The profiles policy must not query workspace_members directly; the
    // workspace_members policy must not query profiles directly. Both go
    // through security definer helpers.
    const profilesBlock = sql.match(
      /create policy "Workspace members can view profiles"[\s\S]*?\);/
    )?.[0]
    expect(profilesBlock).toBeDefined()
    expect(profilesBlock).toMatch(/public\.shares_workspace_with\(profiles\.id\)/)
    expect(profilesBlock).not.toMatch(/from public\.workspace_members/)

    const membersBlock = sql.match(
      /create policy "Members can view membership in their workspaces"[\s\S]*?\);/
    )?.[0]
    expect(membersBlock).toBeDefined()
    expect(membersBlock).toMatch(/public\.shares_workspace_with\(workspace_members\.profile_id\)/)
    expect(membersBlock).not.toMatch(/from public\.profiles/)
  })
})

// ---------------------------------------------------------------------------
// A1 — Commerce settings write path
// ---------------------------------------------------------------------------

describe('Phase 33 — A1 Commerce updated_by', () => {
  it('adds the updated_by column as a plain uuid (no cross-database FK)', () => {
    const sql = stripLineComments(commerceMigration(COMMERCE_SCHEMA))
    expect(sql).toMatch(/alter table public\.app_settings\s+add column if not exists updated_by uuid/)
    expect(sql).not.toMatch(/updated_by uuid[\s\S]*?references/i)
  })
})

// ---------------------------------------------------------------------------
// A2 — conflict target verified against the actual schema
// ---------------------------------------------------------------------------

describe('Phase 33 — A2 conflict target', () => {
  it('keeps onConflict key (matches PRIMARY KEY (key)) and adds fail-closed guards', () => {
    const source = readFileSync(
      resolve(process.cwd(), 'lib', 'settings', 'data.ts'),
      'utf8'
    )
    const code = source
      .split(/\r?\n/)
      .map((line) => line.replace(/\/\/.*$/, ''))
      .join('\n')

    const keyConflicts = code.match(/onConflict: 'key'/g) ?? []
    expect(keyConflicts.length).toBe(2)
    expect(source).not.toMatch(/onConflict: 'store_id,key'/)
    expect(source).not.toMatch(/onConflict: 'workspace_id,key'/)

    // Cross-tenant overwrite guard, both projects.
    expect(source).toMatch(/Setting "\$\{key\}" already belongs to another store\./)
    expect(source).toMatch(/Setting "\$\{key\}" already belongs to another workspace\./)
  })
})

// ---------------------------------------------------------------------------
// A3 — unscoped store reads fail closed
// ---------------------------------------------------------------------------

describe('Phase 33 — A3 tenant-scoped reads', () => {
  const data = () =>
    readFileSync(resolve(process.cwd(), 'lib', 'settings', 'data.ts'), 'utf8')

  it('fails closed on store reads without a storeId', () => {
    const source = data()
    const section = source.split('async function readStoreSetting')[1]
    expect(section).toBeDefined()
    expect(section).toMatch(/if \(!storeId\) return fallback/)
  })

  it('fails closed on warehouse, member and low-stock reads without a storeId', () => {
    const source = data()
    expect(source.match(/if \(!storeId\) return \[\]/g)?.length).toBe(3)
  })

  it('scopes the store settings pages to the resolved store', () => {
    const pages = [
      'general',
      'inventory',
      'payments',
      'shipping',
      'integrations',
      'members',
      'warehouses',
    ]
    for (const page of pages) {
      const src = readFileSync(
        resolve(
          process.cwd(),
          'app',
          'settings',
          'store',
          page,
          'page.tsx'
        ),
        'utf8'
      )
      expect(src).toMatch(/getCallerStore/)
      expect(src).toMatch(/storeId/)
    }
  })
})

// ---------------------------------------------------------------------------
// A4 — explicit, fail-closed caller store resolution
// ---------------------------------------------------------------------------

describe('Phase 33 — A4 getCallerStore', () => {
  const server = () =>
    readFileSync(resolve(process.cwd(), 'lib', 'permissions', 'server.ts'), 'utf8')

  it('exports a cached store resolver that fails closed', () => {
    const src = server()
    expect(src).toMatch(/export const getCallerStore = cache\(async/)
    expect(src).toMatch(/if \(memberError \|\| !member\?\.store_id\) return null/)
    // Ambiguous membership resolves to "no store", never to a pick.
    expect(src).toMatch(/\.maybeSingle\(\)/)
  })
})
