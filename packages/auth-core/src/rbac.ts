import type { UserRole } from './types'

const roleHierarchy: Record<UserRole, number> = {
  owner: 4,
  admin: 3,
  editor: 2,
  viewer: 1,
}

export function hasPermission(userRole: UserRole, requiredRole: UserRole): boolean {
  return roleHierarchy[userRole] >= roleHierarchy[requiredRole]
}

export function canEdit(role: UserRole) { return hasPermission(role, 'editor') }
export function canAdmin(role: UserRole) { return hasPermission(role, 'admin') }
export function isOwner(role: UserRole) { return role === 'owner' }
