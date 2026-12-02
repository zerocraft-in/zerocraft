'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { Icon } from '@phosphor-icons/react'
import { isSettingsNavActive } from '../layout/settings-sidebar/settings-nav'

/**
 * One entry in the settings navigation.
 *
 * The active item is filled with the active workspace's accent, so the
 * settings nav still tells you which workspace you are configuring.
 */
export function SettingsNavItem({
  href,
  label,
  icon: IconComponent,
  accentClass,
}: {
  href: string
  label: string
  icon: Icon
  accentClass: string
}) {
  const pathname = usePathname()
  const active = isSettingsNavActive(pathname, href)

  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={`zc-settings-nav-item ${active ? 'zc-settings-nav-item--active' : 'zc-settings-nav-item--inactive'}`}
    >
      <IconComponent size={16} weight={active ? 'fill' : 'regular'} aria-hidden="true" />
      {label}
    </Link>
  )
}
