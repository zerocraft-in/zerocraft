import { createServerSupabaseClient } from '@zerocraft/auth-core'
import { createPlatformAdminClient } from '@zerocraft/database/platform'
import { createCommerceAdminClient } from '@zerocraft/database/commerce'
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
async function readPlatformSetting<T>(key: string, fallback: T): Promise<T> {
  const supabase = await createServerSupabaseClient()
  const { data } = await supabase
    .from('app_settings')
    .select('value')
    .eq('key', key)
    .maybeSingle()

  if (!data?.value) return fallback
  return { ...fallback, ...(data.value as Partial<T>) }
}

/** Writes one settings group to the platform database. */
export async function writePlatformSetting(key: string, value: unknown, userId?: string) {
  const supabase = await createServerSupabaseClient()
  const { error } = await supabase
    .from('app_settings')
    .upsert({ key, value, updated_by: userId ?? null }, { onConflict: 'key' })

  if (error) throw error
}

/** Reads one settings group from the commerce database.
 *
 * @param storeId - When provided, only rows belonging to this store are
 *   considered. When null, any row matching the key is returned (legacy
 *   behavior, not recommended for store-scoped reads).
 */
async function readStoreSetting<T>(key: string, fallback: T, storeId?: string | null): Promise<T> {
  const commerce = createCommerceAdminClient()
  let query = commerce.from('app_settings').select('value').eq('key', key)

  if (storeId) {
    query = query.eq('store_id', storeId)
  }

  const { data } = await query.maybeSingle()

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
 */
export async function writeStoreSetting(
  key: string,
  value: unknown,
  userId?: string,
  storeId?: string | null
) {
  const commerce = createCommerceAdminClient()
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
 */
export async function getStudioMembers(options?: { limit?: number; offset?: number }) {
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
  const platform = createPlatformAdminClient()
  const { data, error } = await platform
    .from('workspaces')
    .select('id')
    .eq('slug', slug)
    .maybeSingle()

  if (error) return null
  return data?.id ?? null
}
