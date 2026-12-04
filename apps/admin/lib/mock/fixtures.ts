/**
 * Deterministic mock fixtures for local development mode.
 *
 * All data is synthetic. No real customer records, production database
 * exports, credentials, tokens, or personal information are used here.
 * These fixtures are used ONLY when ZEROCRAFT_LOCAL_MOCK_MODE=true and
 * NODE_ENV=development.
 */

/** Mock platform user (owner of the mock workspace) */
export const MOCK_USER = {
  id: 'mock-user-001',
  email: 'mock-user@localhost.example.com',
  full_name: 'Mock User',
  avatar_url: undefined,
  role: 'owner' as const,
  created_at: '2026-01-01T00:00:00Z',
}

/** Mock workspace */
export const MOCK_WORKSPACE = {
  id: 'mock-workspace-001',
  name: 'Mock Workspace',
  slug: 'mock-workspace',
  created_at: '2026-01-01T00:00:00Z',
}

/** Mock platform clients */
export const MOCK_CLIENTS = [
  {
    id: 'mock-client-001',
    name: 'Acme Corporation',
    email: 'contact@acme.example.com',
    phone: '+1-555-0100',
    company: 'Acme Corporation',
    status: 'active' as const,
    created_at: '2026-01-15T00:00:00Z',
  },
  {
    id: 'mock-client-002',
    name: 'Globex Corp',
    email: 'billing@globex.example.com',
    phone: '+1-555-0200',
    company: 'Globex Industries',
    status: 'active' as const,
    created_at: '2026-02-10T00:00:00Z',
  },
  {
    id: 'mock-client-003',
    name: 'Stark Industries',
    email: 'office@stark.example.com',
    phone: '+1-555-0300',
    company: 'Stark Holdings',
    status: 'inactive' as const,
    created_at: '2026-03-01T00:00:00Z',
  },
] as const

/** Mock platform blog posts */
export const MOCK_BLOG_POSTS = [
  {
    id: 'mock-post-001',
    name: 'Welcome to Zerocraft',
    slug: 'welcome-to-zerocraft',
    excerpt: 'Getting started with Zerocraft Admin.',
    content: 'This is a mock blog post for local development.',
    status: 'published' as const,
    tech_stack: ['Next.js', 'PostgreSQL', 'Supabase'],
    features: ['auth', 'dashboard', 'templates'],
    author_id: 'mock-user-001',
    created_at: '2026-02-01T00:00:00Z',
  },
  {
    id: 'mock-post-002',
    name: 'Managing Your First Store',
    slug: 'managing-your-first-store',
    excerpt: 'A guide to setting up your ecommerce store.',
    content: 'This is a mock blog post for local development.',
    status: 'published' as const,
    tech_stack: ['Next.js', 'Stripe', 'PostgreSQL'],
    features: ['products', 'checkout', 'inventory'],
    author_id: 'mock-user-001',
    created_at: '2026-02-15T00:00:00Z',
  },
] as const

/** Mock platform project templates */
export const MOCK_PROJECT_TEMPLATES = [
  {
    id: 'mock-template-001',
    name: 'E-commerce Store',
    slug: 'ecommerce-store',
    description: 'Online store template with product catalog and checkout.',
    category: 'ecommerce',
    price_paise: 0,
    status: 'published' as const,
    tech_stack: ['Next.js', 'Stripe', 'PostgreSQL'],
    features: ['products', 'checkout', 'inventory', 'orders'],
    created_at: '2026-01-10T00:00:00Z',
  },
  {
    id: 'mock-template-002',
    name: 'Content Blog',
    slug: 'content-blog',
    description: 'Publishing platform with rich text editor and SEO.',
    category: 'cms',
    price_paise: 0,
    status: 'published' as const,
    tech_stack: ['Next.js', 'PostgreSQL'],
    features: ['posts', 'categories', 'tags', 'search'],
    created_at: '2026-01-12T00:00:00Z',
  },
  {
    id: 'mock-template-003',
    name: 'Service Business',
    slug: 'service-business',
    description: 'Service-based business with client management and invoicing.',
    category: 'services',
    price_paise: 49900,
    status: 'draft' as const,
    tech_stack: ['Next.js', 'PostgreSQL'],
    features: ['clients', 'invoices', 'templates'],
    created_at: '2026-01-20T00:00:00Z',
  },
] as const

/** Mock platform support tickets */
export const MOCK_SUPPORT_TICKETS = [
  {
    id: 'mock-ticket-001',
    client_id: 'mock-client-001',
    subject: 'Logo upload issue',
    description: 'Unable to upload company logo in branding settings.',
    priority: 'medium' as const,
    status: 'open' as const,
    assigned_to: 'mock-user-001',
    created_at: '2026-03-10T00:00:00Z',
  },
  {
    id: 'mock-ticket-002',
    client_id: 'mock-client-002',
    subject: 'Invoice PDF not generating',
    description: 'PDF export fails for invoices over 50 line items.',
    priority: 'high' as const,
    status: 'in_progress' as const,
    assigned_to: null,
    created_at: '2026-03-12T00:00:00Z',
  },
] as const

/** Mock commerce products */
export const MOCK_PRODUCTS = [
  {
    id: 'mock-product-001',
    name: 'Starter Plan',
    slug: 'starter-plan',
    description: 'For small teams getting started.',
    price_paise: 99900,
    compare_at_price_paise: null,
    sku: 'STR-001',
    category: 'saas',
    images: [],
    tags: ['saas', 'starter'],
    status: 'active' as const,
    stock_quantity: 100,
    low_stock_threshold: 10,
    created_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'mock-product-002',
    name: 'Professional Plan',
    slug: 'professional-plan',
    description: 'For growing teams with advanced needs.',
    price_paise: 249900,
    compare_at_price_paise: 299900,
    sku: 'PRO-001',
    category: 'saas',
    images: [],
    tags: ['saas', 'professional'],
    status: 'active' as const,
    stock_quantity: 50,
    low_stock_threshold: 5,
    created_at: '2026-01-01T00:00:00Z',
  },
] as const

/** Mock commerce orders */
export const MOCK_ORDERS = [
  {
    id: 'mock-order-001',
    order_number: 'ORD-2026-001',
    customer_email: 'customer@example.com',
    customer_name: 'Jane Customer',
    status: 'delivered' as const,
    payment_status: 'paid' as const,
    subtotal_paise: 99900,
    discount_paise: 0,
    shipping_paise: 0,
    total_paise: 99900,
    shipping_address: {},
    payment_provider: 'stripe' as const,
    payment_id: 'pi_mock_001',
    created_at: '2026-03-15T00:00:00Z',
  },
]

/** Mock commerce store customers */
export const MOCK_STORE_CUSTOMERS = [
  {
    id: 'mock-customer-001',
    name: 'Jane Customer',
    email: 'customer@example.com',
    phone: '+1-555-0200',
    store_id: 'mock-store-001',
    created_at: '2026-02-01T00:00:00Z',
  },
] as const

/** Mock commerce warehouses */
export const MOCK_WAREHOUSES = [
  {
    id: 'mock-warehouse-001',
    name: 'Main Warehouse',
    address: '123 Mock Street',
    city: 'Mock City',
    country: 'Mock Country',
    is_default: true,
    store_id: 'mock-store-001',
    created_at: '2026-01-01T00:00:00Z',
  },
] as const

/** Mock commerce store members */
export const MOCK_STORE_MEMBERS = [
  {
    id: 'mock-member-001',
    store_id: 'mock-store-001',
    user_id: 'mock-user-001',
    role: 'owner',
    created_at: '2026-01-01T00:00:00Z',
  },
] as const

/** Mock commerce stores */
export const MOCK_STORES = [
  {
    id: 'mock-store-001',
    name: 'Mock Store',
    slug: 'mock-store',
    owner_id: 'mock-user-001',
    created_at: '2026-01-01T00:00:00Z',
  },
] as const

/** Mock platform app_settings key-value pairs */
export const MOCK_PLATFORM_SETTINGS: Record<string, unknown> = {
  studio_general: {
    site_name: 'Mock Studio',
    site_description: 'Local development environment',
    timezone: 'UTC',
  },
  studio_branding: {
    primary_color: '#3b82f6',
    logo_url: null,
  },
  studio_integrations: {
    email_provider: 'mock',
  },
}

/** Mock commerce app_settings key-value pairs */
export const MOCK_STORE_SETTINGS: Record<string, unknown> = {
  store_general: {
    store_name: 'Mock Store',
    store_description: 'Local development store',
    currency: 'INR',
  },
  store_inventory: {
    low_stock_threshold: 10,
    track_inventory: true,
  },
}
