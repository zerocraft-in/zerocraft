'use server'

/**
 * Server actions for the workspace settings pages.
 *
 * Every action re-checks the caller's role on the server — the client never
 * decides whether a write is allowed. Values are validated before they reach
 * the database.
 */

import { revalidatePath } from 'next/cache'
import { getSettingsCaller as getCaller, requireSettings } from './authorize'
import { auditLog } from '../audit-log'
import {
  collect,
  readBool,
  readEnum,
  readHexColor,
  readNumber,
  readString,
} from './validate'
import { writePlatformSetting, writeStoreSetting, getWorkspaceIdBySlug } from './data'
import { verifyCallerStoreMembership } from './members-actions'
import {
  PAYMENT_PROVIDERS,
  SETTINGS_KEYS,
  accountNotificationsKey,
  type NotificationPreferences,
  type StoreGeneralSettings,
  type StoreIntegrationsSettings,
  type StoreInventorySettings,
  type StorePaymentsSettings,
  type StoreShippingSettings,
  type StoreShippingMethod,
  type StudioBrandingSettings,
  type StudioGeneralSettings,
  type StudioIntegrationsSettings,
} from './types'
import { CURRENCIES, LOCALES, MONTHS, TIMEZONES } from './options'
import type { ActionState } from './types'

const CURRENCY_VALUES = CURRENCIES.map((option) => option.value)
const TIMEZONE_VALUES = TIMEZONES.map((option) => option.value)
const LOCALE_VALUES = LOCALES.map((option) => option.value)

function messageFrom(error: unknown, fallback: string) {
  if (error && typeof error === 'object' && 'message' in error) {
    const detail = String((error as { message: unknown }).message)
    if (detail) return detail
  }
  return fallback
}

function failure(fieldErrors: Record<string, string>) {
  return {
    status: 'error' as const,
    message: 'Please fix the highlighted fields.',
    fieldErrors,
  }
}

// ------------------------------------------------------------------ studio --

export async function saveStudioGeneralAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await requireSettings('studio')
  if (auth.status === 'error') return { status: 'error', message: auth.error }

  const result = collect<{
    name: string
    tagline: string
    description: string
    businessEmail: string
    phone: string
    website: string
    address: string
    timezone: string
    currency: string
    fiscalYearStartMonth: string
  }>({
    name: readString(formData, 'name', { label: 'Workspace name', required: true, max: 80 }),
    tagline: readString(formData, 'tagline', { label: 'Tagline', max: 120 }),
    description: readString(formData, 'description', { label: 'Description', max: 600 }),
    businessEmail: readString(formData, 'businessEmail', {
      label: 'Business email',
      email: true,
      max: 160,
    }),
    phone: readString(formData, 'phone', { label: 'Phone number', max: 40 }),
    website: readString(formData, 'website', { label: 'Website', url: true, max: 200 }),
    address: readString(formData, 'address', { label: 'Address', max: 240 }),
    timezone: readEnum(formData, 'timezone', TIMEZONE_VALUES, 'Timezone'),
    currency: readEnum(formData, 'currency', CURRENCY_VALUES, 'Currency'),
    fiscalYearStartMonth: readEnum(
      formData,
      'fiscalYearStartMonth',
      MONTHS,
      'Fiscal year start'
    ),
  })

  if (result.status === 'error') return failure(result.fieldErrors)

  // Resolve the studio workspace ID on the server — never trust client input.
  const studioWorkspaceId = await getWorkspaceIdBySlug('studio')
  if (!studioWorkspaceId) {
    return { status: 'error', message: 'Studio workspace not found.' }
  }

  try {
    await writePlatformSetting(
      SETTINGS_KEYS.studioGeneral,
      result.values,
      auth.caller.userId,
      studioWorkspaceId
    )
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not save the settings.') }
  }

  revalidatePath('/settings/studio/general')
  void auditLog({
    workspaceId: studioWorkspaceId,
    actorId: auth.caller.userId,
    actorEmail: auth.caller.email,
    action: 'studio.settings.update',
    targetType: 'studio.general',
    targetId: 'studio.general',
    metadata: { fields: Object.keys(result.values) },
  })
  return { status: 'success', message: 'Studio general settings saved.' }
}

export async function saveStudioBrandingAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await requireSettings('studio')
  if (auth.status === 'error') return { status: 'error', message: auth.error }

  const result = collect<{
    wordmark: string
    logoUrl: string
    primaryColor: string
    accentColor: string
  }>({
    wordmark: readString(formData, 'wordmark', {
      label: 'Wordmark',
      required: true,
      max: 40,
    }),
    logoUrl: readString(formData, 'logoUrl', { label: 'Logo URL', url: true, max: 400 }),
    primaryColor: readHexColor(formData, 'primaryColor', 'Primary colour'),
    accentColor: readHexColor(formData, 'accentColor', 'Accent colour'),
  })

  if (result.status === 'error') return failure(result.fieldErrors)

  // Resolve the studio workspace ID on the server — never trust client input.
  const studioWorkspaceId = await getWorkspaceIdBySlug('studio')
  if (!studioWorkspaceId) {
    return { status: 'error', message: 'Studio workspace not found.' }
  }

  try {
    await writePlatformSetting(
      SETTINGS_KEYS.studioBranding,
      result.values,
      auth.caller.userId,
      studioWorkspaceId
    )
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not save the branding.') }
  }

  revalidatePath('/settings/studio/branding')
  void auditLog({
    workspaceId: studioWorkspaceId,
    actorId: auth.caller.userId,
    actorEmail: auth.caller.email,
    action: 'studio.settings.update',
    targetType: 'studio.branding',
    targetId: 'studio.branding',
    metadata: { fields: Object.keys(result.values) },
  })
  return { status: 'success', message: 'Branding saved.' }
}

export async function saveStudioIntegrationsAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await requireSettings('studio')
  if (auth.status === 'error') return { status: 'error', message: auth.error }

  const result = collect<{
    ga4MeasurementId: string
    metaPixelId: string
    whatsappPhoneNumberId: string
    razorpayKeyId: string
  }>({
    ga4MeasurementId: readString(formData, 'ga4MeasurementId', {
      label: 'GA4 measurement ID',
      max: 32,
    }),
    metaPixelId: readString(formData, 'metaPixelId', { label: 'Meta pixel ID', max: 32 }),
    whatsappPhoneNumberId: readString(formData, 'whatsappPhoneNumberId', {
      label: 'WhatsApp phone number ID',
      max: 32,
    }),
    razorpayKeyId: readString(formData, 'razorpayKeyId', { label: 'Razorpay key ID', max: 64 }),
  })

  if (result.status === 'error') return failure(result.fieldErrors)

  // Resolve the studio workspace ID on the server — never trust client input.
  const studioWorkspaceId = await getWorkspaceIdBySlug('studio')
  if (!studioWorkspaceId) {
    return { status: 'error', message: 'Studio workspace not found.' }
  }

  try {
    await writePlatformSetting(
      SETTINGS_KEYS.studioIntegrations,
      result.values,
      auth.caller.userId,
      studioWorkspaceId
    )
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not save the integrations.') }
  }

  revalidatePath('/settings/studio/integrations')
  void auditLog({
    workspaceId: studioWorkspaceId,
    actorId: auth.caller.userId,
    actorEmail: auth.caller.email,
    action: 'studio.settings.update',
    targetType: 'studio.integrations',
    targetId: 'studio.integrations',
    metadata: { fields: Object.keys(result.values) },
  })
  return { status: 'success', message: 'Integrations saved.' }
}

// ------------------------------------------------------------------- store --

export async function saveStoreGeneralAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await requireSettings('store')
  if (auth.status === 'error') return { status: 'error', message: auth.error }

  const storeId = readString(formData, 'storeId', { label: 'Store', required: true, max: 64 })
  if (storeId.status === 'error') return { status: 'error', message: storeId.error }

  // Verify the caller is a member of the target store.
  const callerStore = await verifyCallerStoreMembership(auth.caller.userId, storeId.value)
  if (!callerStore) {
    return { status: 'error', message: 'You are not a member of that store.' }
  }

  const result = collect<{
    name: string
    description: string
    supportEmail: string
    supportPhone: string
    address: string
    currency: string
    timezone: string
    locale: string
    region: string
  }>({
    name: readString(formData, 'name', { label: 'Store name', required: true, max: 80 }),
    description: readString(formData, 'description', { label: 'Description', max: 600 }),
    supportEmail: readString(formData, 'supportEmail', {
      label: 'Support email',
      email: true,
      max: 160,
    }),
    supportPhone: readString(formData, 'supportPhone', { label: 'Support phone', max: 40 }),
    address: readString(formData, 'address', { label: 'Address', max: 240 }),
    currency: readEnum(formData, 'currency', CURRENCY_VALUES, 'Currency'),
    timezone: readEnum(formData, 'timezone', TIMEZONE_VALUES, 'Timezone'),
    locale: readEnum(formData, 'locale', LOCALE_VALUES, 'Locale'),
    region: readString(formData, 'region', { label: 'Region', max: 60 }),
  })

  if (result.status === 'error') return failure(result.fieldErrors)

  try {
    await writeStoreSetting(
      SETTINGS_KEYS.storeGeneral,
      result.values,
      auth.caller.userId,
      storeId.value
    )
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not save the settings.') }
  }

  revalidatePath('/settings/store/general')
  const storeWorkspaceId = await getWorkspaceIdBySlug('store')
  void auditLog({
    workspaceId: storeWorkspaceId,
    actorId: auth.caller.userId,
    actorEmail: auth.caller.email,
    action: 'store.settings.update',
    targetType: 'store.general',
    targetId: 'store.general',
    metadata: { fields: Object.keys(result.values), storeId: storeId.value },
  })
  return { status: 'success', message: 'Store general settings saved.' }
}

export async function saveStoreInventoryAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await requireSettings('store')
  if (auth.status === 'error') return { status: 'error', message: auth.error }

  const storeId = readString(formData, 'storeId', { label: 'Store', required: true, max: 64 })
  if (storeId.status === 'error') return { status: 'error', message: storeId.error }

  // Verify the caller is a member of the target store.
  const callerStore = await verifyCallerStoreMembership(auth.caller.userId, storeId.value)
  if (!callerStore) {
    return { status: 'error', message: 'You are not a member of that store.' }
  }

  const threshold = readNumber(formData, 'lowStockThreshold', {
    label: 'Low stock threshold',
    min: 0,
    max: 100000,
    integer: true,
  })

  if (threshold.status === 'error') return failure({ lowStockThreshold: threshold.error })

  const values: StoreInventorySettings = {
    trackInventory: readBool(formData, 'trackInventory'),
    lowStockThreshold: threshold.value,
    allowBackorders: readBool(formData, 'allowBackorders'),
    hideSoldOut: readBool(formData, 'hideSoldOut'),
  }

  try {
    await writeStoreSetting(
      SETTINGS_KEYS.storeInventory,
      values,
      auth.caller.userId,
      storeId.value
    )
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not save the settings.') }
  }

  revalidatePath('/settings/store/inventory')
  const storeWorkspaceId = await getWorkspaceIdBySlug('store')
  void auditLog({
    workspaceId: storeWorkspaceId,
    actorId: auth.caller.userId,
    actorEmail: auth.caller.email,
    action: 'store.settings.update',
    targetType: 'store.inventory',
    targetId: 'store.inventory',
    metadata: { ...values, storeId: storeId.value },
  })
  return { status: 'success', message: 'Inventory settings saved.' }
}

export async function saveStorePaymentsAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await requireSettings('store')
  if (auth.status === 'error') return { status: 'error', message: auth.error }

  const storeId = readString(formData, 'storeId', { label: 'Store', required: true, max: 64 })
  if (storeId.status === 'error') return { status: 'error', message: storeId.error }

  // Verify the caller is a member of the target store.
  const callerStore = await verifyCallerStoreMembership(auth.caller.userId, storeId.value)
  if (!callerStore) {
    return { status: 'error', message: 'You are not a member of that store.' }
  }

  const fieldErrors: Record<string, string> = {}
  const methods: StorePaymentsSettings['methods'] = []

  for (const provider of PAYMENT_PROVIDERS) {
    const instructions = readString(formData, `instructions_${provider}`, {
      label: 'Instructions',
      max: 240,
    })

    if (instructions.status === 'error') {
      fieldErrors[`instructions_${provider}`] = instructions.error
      continue
    }

    methods.push({
      id: provider,
      label: provider === 'cod' ? 'Cash on delivery' : provider === 'cash' ? 'Cash on pickup' : provider === 'razorpay' ? 'Razorpay' : 'Stripe',
      enabled: readBool(formData, `enabled_${provider}`),
      instructions: instructions.value,
    })
  }

  if (Object.keys(fieldErrors).length > 0) return failure(fieldErrors)

  const enabled = methods.filter((method) => method.enabled)
  if (enabled.length === 0) {
    return {
      status: 'error',
      message: 'Enable at least one payment method — the store cannot take orders otherwise.',
    }
  }

  try {
    await writeStoreSetting(
      SETTINGS_KEYS.storePayments,
      { methods } satisfies StorePaymentsSettings,
      auth.caller.userId,
      storeId.value
    )
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not save the payment methods.') }
  }

  revalidatePath('/settings/store/payments')
  const storeWorkspaceId = await getWorkspaceIdBySlug('store')
  void auditLog({
    workspaceId: storeWorkspaceId,
    actorId: auth.caller.userId,
    actorEmail: auth.caller.email,
    action: 'store.settings.update',
    targetType: 'store.payments',
    targetId: 'store.payments',
    metadata: { methods: methods.map(m => ({ id: m.id, enabled: m.enabled })), storeId: storeId.value },
  })
  return { status: 'success', message: 'Payment methods saved.' }
}

export async function saveStoreShippingAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await requireSettings('store')
  if (auth.status === 'error') return { status: 'error', message: auth.error }

  const storeId = readString(formData, 'storeId', { label: 'Store', required: true, max: 64 })
  if (storeId.status === 'error') return { status: 'error', message: storeId.error }

  // Verify the caller is a member of the target store.
  const callerStore = await verifyCallerStoreMembership(auth.caller.userId, storeId.value)
  if (!callerStore) {
    return { status: 'error', message: 'You are not a member of that store.' }
  }

  let payload: unknown
  try {
    const raw = formData.get('methods')
    payload = typeof raw === 'string' ? JSON.parse(raw) : []
  } catch {
    return { status: 'error', message: 'Could not read the shipping methods.' }
  }

  if (!Array.isArray(payload)) {
    return { status: 'error', message: 'Could not read the shipping methods.' }
  }

  const fieldErrors: Record<string, string> = {}
  const methods: StoreShippingMethod[] = []
  const seen = new Set<string>()

  for (const [index, entry] of payload.entries()) {
    if (!entry || typeof entry !== 'object') continue
    const raw = entry as Record<string, unknown>

    const id = String(raw.id ?? '').trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-')
    if (!id) {
      fieldErrors[`methods.${index}.id`] = 'Each method needs an identifier.'
      continue
    }
    if (seen.has(id)) {
      fieldErrors[`methods.${index}.id`] = 'Identifiers must be unique.'
      continue
    }
    seen.add(id)

    const name = String(raw.name ?? '').trim()
    if (!name) {
      fieldErrors[`methods.${index}.name`] = 'Give the method a name.'
      continue
    }
    if (name.length > 60) {
      fieldErrors[`methods.${index}.name`] = 'Names must be 60 characters or fewer.'
      continue
    }

    const rate = Number(raw.ratePaise)
    if (!Number.isFinite(rate) || rate < 0 || rate > 100_000_000) {
      fieldErrors[`methods.${index}.ratePaise`] = 'Enter a rate in paise (for example 9900).'
      continue
    }

    const days = Number(raw.estimatedDays)
    if (!Number.isInteger(days) || days < 0 || days > 365) {
      fieldErrors[`methods.${index}.estimatedDays`] = 'Estimate must be between 0 and 365 days.'
      continue
    }

    methods.push({
      id,
      name,
      description: String(raw.description ?? '').trim().slice(0, 240),
      ratePaise: Math.round(rate),
      estimatedDays: days,
      codAvailable: Boolean(raw.codAvailable),
      enabled: Boolean(raw.enabled),
    })
  }

  if (Object.keys(fieldErrors).length > 0) return failure(fieldErrors)

  if (methods.length === 0) {
    return { status: 'error', message: 'Add at least one shipping method.' }
  }

  if (!methods.some((method) => method.enabled)) {
    return {
      status: 'error',
      message: 'Enable at least one shipping method — orders cannot be fulfilled otherwise.',
    }
  }

  try {
    await writeStoreSetting(
      SETTINGS_KEYS.storeShipping,
      { methods } satisfies StoreShippingSettings,
      auth.caller.userId,
      storeId.value
    )
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not save the shipping methods.') }
  }

  revalidatePath('/settings/store/shipping')
  const storeWorkspaceId = await getWorkspaceIdBySlug('store')
  void auditLog({
    workspaceId: storeWorkspaceId,
    actorId: auth.caller.userId,
    actorEmail: auth.caller.email,
    action: 'store.settings.update',
    targetType: 'store.shipping',
    targetId: 'store.shipping',
    metadata: { methods: methods.map(m => ({ id: m.id, enabled: m.enabled, ratePaise: m.ratePaise })), storeId: storeId.value },
  })
  return { status: 'success', message: 'Shipping methods saved.' }
}

export async function saveStoreIntegrationsAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await requireSettings('store')
  if (auth.status === 'error') return { status: 'error', message: auth.error }

  const storeId = readString(formData, 'storeId', { label: 'Store', required: true, max: 64 })
  if (storeId.status === 'error') return { status: 'error', message: storeId.error }

  // Verify the caller is a member of the target store.
  const callerStore = await verifyCallerStoreMembership(auth.caller.userId, storeId.value)
  if (!callerStore) {
    return { status: 'error', message: 'You are not a member of that store.' }
  }

  const result = collect<{
    razorpayKeyId: string
    stripePublishableKey: string
    whatsappPhoneNumberId: string
  }>({
    razorpayKeyId: readString(formData, 'razorpayKeyId', { label: 'Razorpay key ID', max: 64 }),
    stripePublishableKey: readString(formData, 'stripePublishableKey', {
      label: 'Stripe publishable key',
      max: 120,
    }),
    whatsappPhoneNumberId: readString(formData, 'whatsappPhoneNumberId', {
      label: 'WhatsApp phone number ID',
      max: 32,
    }),
  })

  if (result.status === 'error') return failure(result.fieldErrors)

  try {
    await writeStoreSetting(
      SETTINGS_KEYS.storeIntegrations,
      result.values,
      auth.caller.userId,
      storeId.value
    )
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not save the integrations.') }
  }

  revalidatePath('/settings/store/integrations')
  const storeWorkspaceId = await getWorkspaceIdBySlug('store')
  void auditLog({
    workspaceId: storeWorkspaceId,
    actorId: auth.caller.userId,
    actorEmail: auth.caller.email,
    action: 'store.settings.update',
    targetType: 'store.integrations',
    targetId: 'store.integrations',
    metadata: { fields: Object.keys(result.values), storeId: storeId.value },
  })
  return { status: 'success', message: 'Integrations saved.' }
}

// ---------------------------------------------------------- notifications --

export async function saveNotificationPreferencesAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  // Notification preferences are personal — every signed-in user can edit
  // their own, no admin rights needed.
  const caller = await getCaller()
  if (!caller) {
    return { status: 'error', message: 'Your session has expired. Sign in again to continue.' }
  }

  const values: NotificationPreferences = {
    emailEnabled: readBool(formData, 'emailEnabled'),
    newClient: readBool(formData, 'newClient'),
    newTicket: readBool(formData, 'newTicket'),
    invoicePaid: readBool(formData, 'invoicePaid'),
    invoiceOverdue: readBool(formData, 'invoiceOverdue'),
    newOrder: readBool(formData, 'newOrder'),
    lowStock: readBool(formData, 'lowStock'),
    weeklyDigest: readBool(formData, 'weeklyDigest'),
  }

  try {
    await writePlatformSetting(accountNotificationsKey(caller.userId), values, caller.userId)
  } catch (error) {
    return { status: 'error', message: messageFrom(error, 'Could not save your preferences.') }
  }

  revalidatePath('/settings/notifications')
  void auditLog({
    workspaceId: null,
    actorId: caller.userId,
    actorEmail: caller.email,
    action: 'account.notifications.update',
    targetType: 'account.notifications',
    targetId: caller.userId,
    metadata: values,
  })
  return { status: 'success', message: 'Notification preferences saved.' }
}
