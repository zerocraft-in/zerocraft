import { createClient } from '@supabase/supabase-js'

// Client-side (browser) — uses anon key
export function createCommerceClient() {
  return createClient(
    process.env.COMMERCE_SUPABASE_URL!,
    process.env.COMMERCE_SUPABASE_ANON_KEY!
  )
}

// Server-side only — uses service role key (NEVER expose to client)
export function createCommerceAdminClient() {
  return createClient(
    process.env.COMMERCE_SUPABASE_URL!,
    process.env.COMMERCE_SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

// Generated database types — regenerate with `npx supabase gen types typescript --linked`
export * from '../generated/database.commerce'
export * from './catalog'
