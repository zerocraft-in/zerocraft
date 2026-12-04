import { createClient } from '@supabase/supabase-js'
import { test, expect } from '@playwright/test'

const platform = {
  url: process.env.RLS_PLATFORM_URL,
  anonKey: process.env.RLS_PLATFORM_ANON_KEY,
  userA: process.env.RLS_USER_A_EMAIL,
  passwordA: process.env.RLS_USER_A_PASSWORD,
  userB: process.env.RLS_USER_B_EMAIL,
  passwordB: process.env.RLS_USER_B_PASSWORD,
  workspaceA: process.env.RLS_WORKSPACE_A_ID,
  workspaceB: process.env.RLS_WORKSPACE_B_ID,
}

const commerce = {
  url: process.env.RLS_COMMERCE_URL,
  anonKey: process.env.RLS_COMMERCE_ANON_KEY,
  userA: process.env.RLS_USER_A_EMAIL,
  passwordA: process.env.RLS_USER_A_PASSWORD,
  userB: process.env.RLS_USER_B_EMAIL,
  passwordB: process.env.RLS_USER_B_PASSWORD,
  storeA: process.env.RLS_STORE_A_ID,
  storeB: process.env.RLS_STORE_B_ID,
}

const configured = (values: object) => Object.values(values).every(Boolean)

async function visibleIds(input: typeof platform, email: string, password: string) {
  const client = createClient(input.url!, input.anonKey!, { auth: { persistSession: false } })
  const { error: signInError } = await client.auth.signInWithPassword({ email, password })
  expect(signInError).toBeNull()
  const { data, error } = await client.from('workspaces').select('id')
  expect(error).toBeNull()
  return (data ?? []).map((row) => row.id)
}

async function visibleStoreIds(email: string, password: string) {
  const client = createClient(commerce.url!, commerce.anonKey!, { auth: { persistSession: false } })
  const { error: signInError } = await client.auth.signInWithPassword({ email, password })
  expect(signInError).toBeNull()
  const { data, error } = await client.from('stores').select('id')
  expect(error).toBeNull()
  return (data ?? []).map((row) => row.id)
}

test.describe('staging tenant isolation', () => {
  test.skip(!configured(platform), 'RLS platform staging secrets are not configured')
  test('each platform identity sees only its assigned workspace', async () => {
    const [a, b] = await Promise.all([
      visibleIds(platform, platform.userA!, platform.passwordA!),
      visibleIds(platform, platform.userB!, platform.passwordB!),
    ])
    expect(a).toContain(platform.workspaceA)
    expect(a).not.toContain(platform.workspaceB)
    expect(b).toContain(platform.workspaceB)
    expect(b).not.toContain(platform.workspaceA)
  })

  test.skip(!configured(commerce), 'RLS commerce staging secrets are not configured')
  test('each commerce identity sees only its assigned store', async () => {
    const [a, b] = await Promise.all([
      visibleStoreIds(commerce.userA!, commerce.passwordA!),
      visibleStoreIds(commerce.userB!, commerce.passwordB!),
    ])
    expect(a).toContain(commerce.storeA)
    expect(a).not.toContain(commerce.storeB)
    expect(b).toContain(commerce.storeB)
    expect(b).not.toContain(commerce.storeA)
  })
})
