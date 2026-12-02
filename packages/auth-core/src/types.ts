export type UserRole = 'owner' | 'admin' | 'editor' | 'viewer'

export interface ZerocraftUser {
  id: string
  email: string
  full_name?: string
  avatar_url?: string
  role: UserRole
  created_at: string
}

export interface Session {
  user: ZerocraftUser
  access_token: string
}
