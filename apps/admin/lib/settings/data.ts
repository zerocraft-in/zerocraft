import { createServerSupabaseClient } from '@zerocraft/auth-core'
import { createPlatformAdminClient } from '@zerocraft/database/platform'
import { createCommerceAdminClient } from '@zerocraft/database/commerce'
import { isMockMode } from '../mock/is-mock-mode'
import {
  MOCK_PLATFORM_SETTINGS,
  MOCK_STORE_SETTINGS,
  MOCK_USER,
  MOCK_WORKSPACE,
  MOCK_CLIENTS,
  MOCK_STORES,
  MOCK_PRODUCTS,
  MOCK_ORDERS,
  MOCK_STORE_CUSTOMERS,
  MOCK_WAREHOUSES,
  MOCK_STORE_MEMBERS,
} from '../mock/fixtures'

/**
 * Returns true when the app is running in local mock mode. In mock mode,
 * all data-access functions return deterministic fixtures without
 * contacting Supabase.
 */
function mockModeActive(): boolean {
  return isMockMode()
}
import {
  SETTINGS_KEYS,
  accountNotificationsKey,
  defaultNotificationPreferences,
  defaultStoreGeneral,
  defaultStoreIntegrations,
  defaultStoreInventory,
  defaultStorePayments,
  defaultStoreShipping,
  defaultStudioBranding,
  defaultStudioGeneral,
  defaultStudioIntegrations,
  type NotificationPreferences,
  type StoreGeneralSettings,
  type StoreIntegrationsSettings,
  type StoreInventorySettings,
  type StorePaymentsSettings,
  type StoreShippingSettings,
  type StudioBrandingSettings,
  type StudioGeneralSettings,
  type StudioIntegrationsSettings,
  type Warehouse,
} from './types'

/** Reads one settings group from the platform database. */
async function readPlatformSetting<T>(key: string, fallback: T, workspaceId?: string | null): Promise<T> {
  if (mockModeActive()) {
    const value = MOCK_PLATFORM_SETTINGS[key]
    if (value !== undefined) {
      return { ...fallback, ...(value as Partial<T>) } as T
    }
    return fallback
  }

  const supabase = await createServerSupabaseClient()
  let query = supabase.from('app_settings').select('value').eq('key', key)

  if (workspaceId) {
    query = query.eq('workspace_id', workspaceId)
  }

  const { data } = await query.maybeSingle()

  if (!data?.value) return fallback
  return { ...fallback, ...(data.value as Partial<T>) }
}

/** Writes one settings group to the platform database. */
export async function writePlatformSetting(key: string, value: unknown, userId?: string, workspaceId?: string | null) {
  if (mockModeActive()) {
    // Mock mode: accept the write but do not contact Supabase.
    return
  }

  const supabase = await createServerSupabaseClient()

  // Fail closed on cross-workspace overwrite (Phase 33 A2): app_settings is
  // keyed by `key` alone (PRIMARY KEY (key)); the composite
  // (workspace_id, key) design is an unapproved owner decision (P38-D16).
  // Until then, refuse to reassign a row that already belongs to a different
  // workspace instead of silently overwriting it through the `key` conflict
  // target. A row with NULL workspace_id (quarantined) may be claimed by the
  // first verified workspace write.
  if (workspaceId) {
    const { data: existing } = await supabase
      .from('app_settings')
      .select('workspace_id')
      .eq('key', key)
      .maybeSingle()

    if (existing?.workspace_id && existing.workspace_id !== workspaceId) {
      throw new Error(`Setting "${key}" already belongs to another workspace.`)
    }
  }

  // onConflict: 'key' matches the actual schema (PRIMARY KEY (key)) in both
  // documented environments and in the repository chain — the composite key
  // change is intentionally NOT assumed here (P38-D16 unresolved).
  const { error } = await supabase
    .from('app_settings')
    .upsert({ key, value, updated_by: userId ?? null, workspace_id: workspaceId ?? null }, { onConflict: 'key' })

  if (error) throw error
}

/** Reads one settings group from the commerce database.
 *
 * Tenant identity is explicit (Phase 33 A3): a store-scoped read requires a
 * verified storeId. When storeId is null the read fails closed and returns
 * the defaults — quarantined (NULL store_id) rows are never exposed through
 * an unscoped service-role query.
 */
async function readStoreSetting<T>(key: string, fallback: T, storeId?: string | null): Promise<T> {
  if (mockModeActive()) {
    const value = MOCK_STORE_SETTINGS[key]
    if (value !== undefined) {
      return { ...fallback, ...(value as Partial<T>) } as T
    }
    return fallback
  }

  if (!storeId) return fallback

  const commerce = createCommerceAdminClient()
  const { data } = await commerce
    .from('app_settings')
    .select('value')
    .eq('key', key)
    .eq('store_id', storeId)
    .maybeSingle()

  if (!data?.value) return fallback
  return { ...fallback, ...(data.value as Partial<T>) }
}

/** Writes one settings group to the commerce database with audit trail.
 *
 * WARNING: Uses the commerce service-role client which bypasses RLS.
 * Callers MUST verify session, store membership, and permissions
 * before calling this function. All callers in settings/actions.ts call
 * requireSettings('store') before invoking this function.
 *
 * @param storeId - The store that owns this settings row. Required for
 *   store-scoped writes. When null, the row is written without store
 *   scoping (legacy behavior, not recommended).
 *
 * When local mock mode is active, accepts the write but does not contact
 * Supabase.
 */
export async function writeStoreSetting(
  key: string,
  value: unknown,
  userId?: string,
  storeId?: string | null
) {
  if (mockModeActive()) {
    // Mock mode: accept the write but do not contact Supabase.
    return
  }

  const commerce = createCommerceAdminClient()

  // Fail closed on cross-store overwrite (Phase 33 A2): app_settings is
  // keyed by `key` alone (PRIMARY KEY (key)); the composite (store_id, key)
  // design is an unapproved owner decision (P38-D16). Until then, refuse to
  // reassign a row that already belongs to a different store instead of
  // silently overwriting it through the `key` conflict target. A row with
  // NULL store_id (quarantined) may be claimed by the first verified store
  // write.
  if (storeId) {
    const { data: existing } = await commerce
      .from('app_settings')
      .select('store_id')
      .eq('key', key)
      .maybeSingle()

    if (existing?.store_id && existing.store_id !== storeId) {
      throw new Error(`Setting "${key}" already belongs to another store.`)
    }
  }

  // onConflict: 'key' matches the actual schema (PRIMARY KEY (key)) in both
  // documented environments and in the repository chain — the composite key
  // change is intentionally NOT assumed here (P38-D16 unresolved).
  const { error } = await commerce
    .from('app_settings')
    .upsert(
      { key, value, updated_by: userId ?? null, store_id: storeId ?? null },
      { onConflict: 'key' }
    )

  if (error) throw error
}

// ------------------------------------------------------------------ studio --

export async function getStudioGeneral() {
  return readPlatformSetting<StudioGeneralSettings>(
    SETTINGS_KEYS.studioGeneral,
    defaultStudioGeneral
  )
}

export async function getStudioBranding() {
  return readPlatformSetting<StudioBrandingSettings>(
    SETTINGS_KEYS.studioBranding,
    defaultStudioBranding
  )
}

export async function getStudioIntegrations() {
  return readPlatformSetting<StudioIntegrationsSettings>(
    SETTINGS_KEYS.studioIntegrations,
    defaultStudioIntegrations
  )
}

/** The full studio team, straight from the profiles table.
 *
 * Requires the caller to have `studio.settings.read` permission. Returns all
 * profiles because studio membership is global (every profile belongs to the
 * studio workspace); per-workspace scoping is enforced by workspace_members.
 *
 * Supports pagination via limit and offset.
 *
 * When local mock mode is active, returns mock profiles without contacting
 * Supabase.
 */
export async function getStudioMembers(options?: { limit?: number; offset?: number }) {
  if (mockModeActive()) {
    let results = [MOCK_USER]
    if (options?.limit) results = results.slice(0, options.limit)
    if (options?.offset) results = results.slice(options.offset, options.offset + (options.limit || 50))
    return results
  }

  const platform = createPlatformAdminClient()
  let query = platform
    .from('profiles')
    .select('id, email, full_name, role, created_at')
    .order('created_at', { ascending: true })

  if (options?.limit) query = query.limit(options.limit)
  if (options?.offset) query = query.range(options.offset, options.offset + (options.limit || 50) - 1)

  const { data, error } = await query

  if (error) throw error
  return data ?? []
}

/** The signed-in user's own profile row. */
export async function getCurrentProfile(userId: string) {
  if (mockModeActive()) {
    return userId === MOCK_USER.id ? { ...MOCK_USER } : null
  }

  const platform = createPlatformAdminClient()
  const { data, error } = await platform
    .from('profiles')
    .select('id, email, full_name, avatar_url, role, created_at')
    .eq('id', userId)
    .maybeSingle()

  if (error) throw error
  return data ?? null
}

// ------------------------------------------------------------ notifications --

export async function getNotificationPreferences(userId: string) {
  if (mockModeActive()) {
    return defaultNotificationPreferences
  }

  return readPlatformSetting<NotificationPreferences>(
    accountNotificationsKey(userId),
    defaultNotificationPreferences
  )
}

// ------------------------------------------------------------------- store --

export async function getStoreGeneral(storeId?: string | null) {
  return readStoreSetting<StoreGeneralSettings>(
    SETTINGS_KEYS.storeGeneral,
    defaultStoreGeneral,
    storeId
  )
}

export async function getStoreInventory(storeId?: string | null) {
  return readStoreSetting<StoreInventorySettings>(
    SETTINGS_KEYS.storeInventory,
    defaultStoreInventory,
    storeId
  )
}

export async function getStorePayments(storeId?: string | null) {
  const settings = await readStoreSetting<StorePaymentsSettings>(
    SETTINGS_KEYS.storePayments,
    defaultStorePayments,
    storeId
  )

  // Keep the shape stable even if a stored payload predates a method.
  const known = new Map(settings.methods.map((method) => [method.id, method]))
  return {
    ...settings,
    methods: defaultStorePayments.methods.map(
      (fallback) => known.get(fallback.id) ?? fallback
    ),
  }
}

export async function getStoreShipping(storeId?: string | null) {
  return readStoreSetting<StoreShippingSettings>(
    SETTINGS_KEYS.storeShipping,
    defaultStoreShipping,
    storeId
  )
}

export async function getStoreIntegrations(storeId?: string | null) {
  return readStoreSetting<StoreIntegrationsSettings>(
    SETTINGS_KEYS.storeIntegrations,
    defaultStoreIntegrations,
    storeId
  )
}

export async function getWarehouses(
  storeId?: string | null,
  options?: { limit?: number; offset?: number }
): Promise<Warehouse[]> {
  if (mockModeActive()) {
    let results = [...MOCK_WAREHOUSES]
    if (storeId) results = results.filter((w) => w.store_id === storeId)
    if (options?.limit) results = results.slice(0, options.limit)
    if (options?.offset) results = results.slice(options.offset, options.offset + (options.limit || 50) - 1)
    return results as unknown as Warehouse[]
  }

  // Fail closed without explicit tenant identity (Phase 33 A3): an unscoped
  // service-role read would return every store's rows.
  if (!storeId) return []

  const commerce = createCommerceAdminClient()
  let query = commerce
    .from('warehouses')
    .select('*')
    .order('is_default', { ascending: false })
    .order('name', { ascending: true })

  if (storeId) {
    query = query.eq('store_id', storeId)
  }

  if (options?.limit) query = query.limit(options.limit)
  if (options?.offset) query = query.range(options.offset, options.offset + (options.limit || 50) - 1)

  const { data, error } = await query

  if (error) throw error
  return (data ?? []) as Warehouse[]
}

export async function getStoreMembers(
  storeId?: string | null,
  options?: { limit?: number; offset?: number }
) {
  if (mockModeActive()) {
    let results = [...MOCK_STORE_MEMBERS]
    if (storeId) results = results.filter((m) => m.store_id === storeId)
    if (options?.limit) results = results.slice(0, options.limit)
    if (options?.offset) results = results.slice(options.offset, options.offset + (options.limit || 50) - 1)
    return results
  }

  // Fail closed without explicit tenant identity (Phase 33 A3): an unscoped
  // service-role read would return every store's members.
  if (!storeId) return []

  const commerce = createCommerceAdminClient()
  let query = commerce
    .from('store_members')
    .select('*')
    .order('created_at', { ascending: true })

  if (storeId) {
    query = query.eq('store_id', storeId)
  }

  if (options?.limit) query = query.limit(options.limit)
  if (options?.offset) query = query.range(options.offset, options.offset + (options.limit || 50) - 1)

  const { data, error } = await query

  if (error) throw error
  return data ?? []
}

/** Store products that are at or below their low-stock threshold. */
export async function getLowStockProducts(
  threshold: number,
  storeId?: string | null,
  options?: { limit?: number; offset?: number }
) {
  if (mockModeActive()) {
    let results = [...MOCK_PRODUCTS].filter((p) => p.stock_quantity <= threshold)
    if (storeId) results = results.filter(() => true) // mock products don't have store_id
    if (options?.limit) results = results.slice(0, options.limit)
    if (options?.offset) results = results.slice(options.offset, options.offset + (options.limit || 50) - 1)
    return results
  }

  // Fail closed without explicit tenant identity (Phase 33 A3): an unscoped
  // service-role read would return every store's products.
  if (!storeId) return []

  const commerce = createCommerceAdminClient()
  let query = commerce
    .from('products')
    .select('id, name, sku, stock_quantity, low_stock_threshold, status')
    .eq('status', 'active')
    .lte('stock_quantity', threshold)
    .order('stock_quantity', { ascending: true })

  if (storeId) {
    query = query.eq('store_id', storeId)
  }

  if (options?.limit) query = query.limit(options.limit)
  if (options?.offset) query = query.range(options.offset, options.offset + (options.limit || 50) - 1)

  const { data, error } = await query

  if (error) throw error
  return data ?? []
}

/** Looks up a workspace ID by its slug. Used for audit logging. */
export async function getWorkspaceIdBySlug(slug: string): Promise<string | null> {
  if (mockModeActive()) {
    return slug === MOCK_WORKSPACE.slug ? MOCK_WORKSPACE.id : null
  }

  const platform = createPlatformAdminClient()
  const { data, error } = await platform
    .from('workspaces')
    .select('id')
    .eq('slug', slug)
    .maybeSingle()

  if (error) return null
  return data?.id ?? null
}
