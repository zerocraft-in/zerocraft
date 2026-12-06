import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { test, expect } from '@playwright/test'

const enabled = process.env.LOCAL_BACKEND_E2E === 'true'
const platformUrl = process.env.LOCAL_PLATFORM_URL ?? 'http://127.0.0.1:54321'
const commerceUrl = process.env.LOCAL_COMMERCE_URL ?? 'http://127.0.0.1:54331'
const anonKey = process.env.LOCAL_SUPABASE_ANON_KEY ?? ''
const serviceRoleKey = process.env.LOCAL_SUPABASE_SERVICE_ROLE_KEY ?? ''

function configured() {
  return Boolean(enabled && anonKey && serviceRoleKey)
}

function adminClient(url: string): SupabaseClient {
  return createClient(url, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } })
}

function userClient(url: string) {
  return createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false } })
}

test.describe('local backend tenant isolation', () => {
  test.skip(!configured(), 'LOCAL_BACKEND_E2E=true plus local Supabase keys are required')

  test('authenticated users are isolated and public catalog is store-scoped', async () => {
    const platform = adminClient(platformUrl)
    const commerce = adminClient(commerceUrl)
    const suffix = Date.now().toString()
    const password = 'LocalE2E-Strong-Password-123!'
    const emailA = `local-e2e-a-${suffix}@example.test`
    const emailB = `local-e2e-b-${suffix}@example.test`
    const workspaceA = crypto.randomUUID()
    const workspaceB = crypto.randomUUID()
    const storeA = crypto.randomUUID()
    const storeB = crypto.randomUUID()
    const productA = crypto.randomUUID()
    const productB = crypto.randomUUID()
    let platformUserA = ''
    let platformUserB = ''
    let commerceUserA = ''
    let commerceUserB = ''

    try {
      const a = await platform.auth.admin.createUser({ email: emailA, password, email_confirm: true })
      const b = await platform.auth.admin.createUser({ email: emailB, password, email_confirm: true })
      const commerceUserResultA = await commerce.auth.admin.createUser({ email: emailA, password, email_confirm: true })
      const commerceUserResultB = await commerce.auth.admin.createUser({ email: emailB, password, email_confirm: true })
      expect(a.error).toBeNull()
      expect(b.error).toBeNull()
      expect(commerceUserResultA.error).toBeNull()
      expect(commerceUserResultB.error).toBeNull()
      platformUserA = a.data.user?.id ?? ''
      platformUserB = b.data.user?.id ?? ''
      commerceUserA = commerceUserResultA.data.user?.id ?? ''
      commerceUserB = commerceUserResultB.data.user?.id ?? ''
      expect(platformUserA).not.toBe('')
      expect(platformUserB).not.toBe('')
      expect(commerceUserA).not.toBe('')
      expect(commerceUserB).not.toBe('')

      expect((await platform.from('workspaces').insert([
        { id: workspaceA, slug: `local-e2e-a-${suffix}`, name: 'Local E2E A', kind: 'custom', owner_id: platformUserA },
        { id: workspaceB, slug: `local-e2e-b-${suffix}`, name: 'Local E2E B', kind: 'custom', owner_id: platformUserB },
      ])).error).toBeNull()
      expect((await platform.from('workspace_members').insert([
        { workspace_id: workspaceA, profile_id: platformUserA, role: 'owner' },
        { workspace_id: workspaceB, profile_id: platformUserB, role: 'owner' },
      ])).error).toBeNull()

      expect((await commerce.from('stores').insert([
        { id: storeA, slug: `local-e2e-store-a-${suffix}`, name: 'Local E2E Store A', owner_id: commerceUserA },
        { id: storeB, slug: `local-e2e-store-b-${suffix}`, name: 'Local E2E Store B', owner_id: commerceUserB },
      ])).error).toBeNull()
      expect((await commerce.from('store_members').insert([
        { auth_user_id: commerceUserA, email: emailA, role: 'owner', store_id: storeA },
        { auth_user_id: commerceUserB, email: emailB, role: 'owner', store_id: storeB },
      ])).error).toBeNull()
      expect((await commerce.from('products').insert([
        { id: productA, name: 'Local Product A', slug: `local-product-a-${suffix}`, price_paise: 100, status: 'active', store_id: storeA },
        { id: productB, name: 'Local Product B', slug: `local-product-b-${suffix}`, price_paise: 200, status: 'active', store_id: storeB },
      ])).error).toBeNull()

      const platformA = userClient(platformUrl)
      const platformB = userClient(platformUrl)
      const commerceA = userClient(commerceUrl)
      const commerceB = userClient(commerceUrl)
      expect((await platformA.auth.signInWithPassword({ email: emailA, password })).error).toBeNull()
      expect((await platformB.auth.signInWithPassword({ email: emailB, password })).error).toBeNull()
      expect((await commerceA.auth.signInWithPassword({ email: emailA, password })).error).toBeNull()
      expect((await commerceB.auth.signInWithPassword({ email: emailB, password })).error).toBeNull()

      const [workspacesA, workspacesB] = await Promise.all([
        platformA.from('workspaces').select('id'),
        platformB.from('workspaces').select('id'),
      ])
      expect(workspacesA.data?.map((row: { id: string }) => row.id)).toEqual(expect.arrayContaining([workspaceA]))
      expect(workspacesA.data?.map((row: { id: string }) => row.id)).not.toContain(workspaceB)
      expect(workspacesB.data?.map((row: { id: string }) => row.id)).toEqual(expect.arrayContaining([workspaceB]))
      expect(workspacesB.data?.map((row: { id: string }) => row.id)).not.toContain(workspaceA)

      const [productsA, productsB] = await Promise.all([
        commerceA.from('products').select('id'),
        commerceB.from('products').select('id'),
      ])
      expect(productsA.data?.map((row: { id: string }) => row.id)).toEqual([productA])
      expect(productsB.data?.map((row: { id: string }) => row.id)).toEqual([productB])

      const publicA = await userClient(commerceUrl).rpc('list_public_products', { p_store_id: storeA })
      const publicB = await userClient(commerceUrl).rpc('list_public_products', { p_store_id: storeB })
      expect(publicA.data?.map((row: { id: string }) => row.id)).toEqual([productA])
      expect(publicB.data?.map((row: { id: string }) => row.id)).toEqual([productB])
    } finally {
      await commerce.from('products').delete().in('id', [productA, productB])
      await commerce.from('store_members').delete().in('store_id', [storeA, storeB])
      await commerce.from('stores').delete().in('id', [storeA, storeB])
      await platform.from('workspace_members').delete().in('workspace_id', [workspaceA, workspaceB])
      await platform.from('workspaces').delete().in('id', [workspaceA, workspaceB])
      if (platformUserA) await platform.auth.admin.deleteUser(platformUserA)
      if (platformUserB) await platform.auth.admin.deleteUser(platformUserB)
      if (commerceUserA) await commerce.auth.admin.deleteUser(commerceUserA)
      if (commerceUserB) await commerce.auth.admin.deleteUser(commerceUserB)
    }
  })
})
