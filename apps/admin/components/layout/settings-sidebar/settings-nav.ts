import type { Icon } from '@phosphor-icons/react'
import {
  Bell,
  CreditCard,
  Monitor,
  Package,
  Palette,
  Plugs,
  ShieldCheck,
  SquaresFour,
  Storefront,
  Truck,
  UserCircle,
  UsersThree,
  Warehouse,
} from '@phosphor-icons/react'

/**
 * Settings navigation.
 *
 * Client-only module — it references Phosphor's context-aware icon components,
 * so it must never be imported from a Server Component.
 */
export type SettingsNavItem = {
  label: string
  href: string
  icon: Icon
}

/** Account settings — always available, whatever workspace is active. */
export const generalSettingsNav: SettingsNavItem[] = [
  { label: 'Account', href: '/settings', icon: UserCircle },
  { label: 'Sessions', href: '/settings/sessions', icon: Monitor },
  { label: 'Security', href: '/settings/security', icon: ShieldCheck },
  { label: 'Notifications', href: '/settings/notifications', icon: Bell },
]

export const studioSettingsNav: SettingsNavItem[] = [
  { label: 'General', href: '/settings/studio/general', icon: SquaresFour },
  { label: 'Members & Permissions', href: '/settings/studio/members', icon: UsersThree },
  { label: 'Branding', href: '/settings/studio/branding', icon: Palette },
  { label: 'Integrations', href: '/settings/studio/integrations', icon: Plugs },
]

export const storeSettingsNav: SettingsNavItem[] = [
  { label: 'General', href: '/settings/store/general', icon: Storefront },
  { label: 'Members & Permissions', href: '/settings/store/members', icon: UsersThree },
  { label: 'Warehouses', href: '/settings/store/warehouses', icon: Warehouse },
  { label: 'Inventory', href: '/settings/store/inventory', icon: Package },
  { label: 'Payments', href: '/settings/store/payments', icon: CreditCard },
  { label: 'Shipping', href: '/settings/store/shipping', icon: Truck },
  { label: 'Integrations', href: '/settings/store/integrations', icon: Plugs },
]

export function isSettingsNavActive(pathname: string, href: string) {
  if (href === '/settings') return pathname === '/settings'
  return pathname === href || pathname.startsWith(`${href}/`)
}
