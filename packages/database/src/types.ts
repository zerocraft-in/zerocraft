export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

// Platform DB Types
export interface Profile {
  id: string
  email: string
  full_name?: string
  avatar_url?: string
  role: 'owner' | 'admin' | 'editor' | 'viewer'
  created_at: string
  updated_at: string
}

export interface Client {
  id: string
  name: string
  email?: string
  phone?: string
  company?: string
  status: 'active' | 'inactive' | 'lead'
  created_at: string
}

export interface BlogPost {
  id: string
  title: string
  slug: string
  excerpt?: string
  content?: string
  cover_image_url?: string
  status: 'draft' | 'published' | 'archived'
  published_at?: string
  author_id?: string
  tags: string[]
  created_at: string
}

export interface SupportTicket {
  id: string
  client_id?: string
  subject: string
  description?: string
  priority: 'low' | 'medium' | 'high' | 'urgent'
  status: 'open' | 'in_progress' | 'resolved' | 'closed'
  assigned_to?: string
  created_at: string
}

export interface ProjectTemplate {
  id: string
  name: string
  slug: string
  description?: string
  category: string
  price_paise: number
  status: 'draft' | 'published' | 'archived'
  tech_stack: string[]
  features: string[]
  created_at: string
}

// Commerce DB Types
export interface Product {
  id: string
  name: string
  slug: string
  description?: string
  price_paise: number
  compare_at_price_paise?: number
  sku?: string
  category?: string
  images: string[]
  tags: string[]
  status: 'draft' | 'active' | 'archived'
  stock_quantity: number
  created_at: string
}

export interface Order {
  id: string
  order_number: string
  customer_email: string
  customer_name: string
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded'
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded'
  subtotal_paise: number
  discount_paise: number
  shipping_paise: number
  total_paise: number
  shipping_address: Json
  payment_provider?: 'razorpay' | 'stripe' | 'cod' | 'cash'
  payment_id?: string
  created_at: string
}
