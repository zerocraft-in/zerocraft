/**
 * Settings data shapes and their defaults.
 *
 * Every setting group is stored as a single JSONB value under a key in
 * `public.app_settings`. Defaults live here so a missing key behaves like an
 * unconfigured workspace rather than an error.
 */

export type ActionState = {
  status: 'idle' | 'success' | 'error'
  message?: string
  fieldErrors?: Record<string, string>
  /** Extra string data a client component needs after the action ran. */
  payload?: Record<string, string>
}

export const idleState: ActionState = { status: 'idle' }

// ------------------------------------------------------------------ studio --

export type StudioGeneralSettings = {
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
}

export const defaultStudioGeneral: StudioGeneralSettings = {
  name: 'Zerocraft Studio',
  tagline: 'Design and engineering studio',
  description: '',
  businessEmail: '',
  phone: '',
  website: '',
  address: '',
  timezone: 'Asia/Kolkata',
  currency: 'INR',
  fiscalYearStartMonth: 'April',
}

export type StudioBrandingSettings = {
  wordmark: string
  logoUrl: string
  primaryColor: string
  accentColor: string
}

export const defaultStudioBranding: StudioBrandingSettings = {
  wordmark: 'ZEROCRAFT',
  logoUrl: '',
  primaryColor: '#5B4BE0',
  accentColor: '#E2542C',
}

/**
 * Only non-secret identifiers live here. API secrets and tokens are read from
 * environment variables and are never written to the database.
 */
export type StudioIntegrationsSettings = {
  ga4MeasurementId: string
  metaPixelId: string
  whatsappPhoneNumberId: string
  razorpayKeyId: string
}

export const defaultStudioIntegrations: StudioIntegrationsSettings = {
  ga4MeasurementId: '',
  metaPixelId: '',
  whatsappPhoneNumberId: '',
  razorpayKeyId: '',
}

// ------------------------------------------------------------------- store --

export type StoreGeneralSettings = {
  name: string
  description: string
  supportEmail: string
  supportPhone: string
  address: string
  currency: string
  timezone: string
  locale: string
  region: string
}

export const defaultStoreGeneral: StoreGeneralSettings = {
  name: 'Zerocraft Store',
  description: '',
  supportEmail: '',
  supportPhone: '',
  address: '',
  currency: 'INR',
  timezone: 'Asia/Kolkata',
  locale: 'en-IN',
  region: 'India',
}

export type StoreInventorySettings = {
  trackInventory: boolean
  lowStockThreshold: number
  allowBackorders: boolean
  hideSoldOut: boolean
}

export const defaultStoreInventory: StoreInventorySettings = {
  trackInventory: true,
  lowStockThreshold: 5,
  allowBackorders: false,
  hideSoldOut: true,
}

export const PAYMENT_PROVIDERS = ['razorpay', 'stripe', 'cod', 'cash'] as const
export type PaymentProvider = (typeof PAYMENT_PROVIDERS)[number]

export type StorePaymentMethod = {
  id: PaymentProvider
  label: string
  enabled: boolean
  instructions: string
}

export type StorePaymentsSettings = {
  methods: StorePaymentMethod[]
}

export const defaultStorePayments: StorePaymentsSettings = {
  methods: [
    { id: 'razorpay', label: 'Razorpay', enabled: false, instructions: '' },
    { id: 'stripe', label: 'Stripe', enabled: false, instructions: '' },
    { id: 'cod', label: 'Cash on delivery', enabled: true, instructions: 'Pay the courier on delivery.' },
    { id: 'cash', label: 'Cash on pickup', enabled: false, instructions: '' },
  ],
}

export type StoreShippingMethod = {
  id: string
  name: string
  description: string
  ratePaise: number
  estimatedDays: number
  codAvailable: boolean
  enabled: boolean
}

export type StoreShippingSettings = {
  methods: StoreShippingMethod[]
}

export const defaultStoreShipping: StoreShippingSettings = {
  methods: [
    {
      id: 'standard',
      name: 'Standard',
      description: 'Delivered by India Post / courier partner.',
      ratePaise: 9900,
      estimatedDays: 6,
      codAvailable: true,
      enabled: true,
    },
  ],
}

export type StoreIntegrationsSettings = {
  razorpayKeyId: string
  stripePublishableKey: string
  whatsappPhoneNumberId: string
}

export const defaultStoreIntegrations: StoreIntegrationsSettings = {
  razorpayKeyId: '',
  stripePublishableKey: '',
  whatsappPhoneNumberId: '',
}

// ---------------------------------------------------------- notifications --

export type NotificationPreferences = {
  emailEnabled: boolean
  newClient: boolean
  newTicket: boolean
  invoicePaid: boolean
  invoiceOverdue: boolean
  newOrder: boolean
  lowStock: boolean
  weeklyDigest: boolean
}

export const defaultNotificationPreferences: NotificationPreferences = {
  emailEnabled: true,
  newClient: true,
  newTicket: true,
  invoicePaid: true,
  invoiceOverdue: true,
  newOrder: true,
  lowStock: true,
  weeklyDigest: false,
}

// -------------------------------------------------------------------- keys --

export const SETTINGS_KEYS = {
  studioGeneral: 'studio.general',
  studioBranding: 'studio.branding',
  studioIntegrations: 'studio.integrations',
  storeGeneral: 'store.general',
  storeInventory: 'store.inventory',
  storePayments: 'store.payments',
  storeShipping: 'store.shipping',
  storeIntegrations: 'store.integrations',
} as const

/**
 * Notification preferences belong to one person, so the key carries the
 * user's id. The database policy only lets a user touch their own row.
 */
export const accountNotificationsKey = (userId: string) => `account.notifications.${userId}`

// -------------------------------------------------------------- warehouse --

export type Warehouse = {
  id: string
  name: string
  code: string
  is_default: boolean
  is_active: boolean
  address: {
    line1?: string
    line2?: string
    city?: string
    state?: string
    postalCode?: string
    country?: string
  }
  created_at?: string
}
