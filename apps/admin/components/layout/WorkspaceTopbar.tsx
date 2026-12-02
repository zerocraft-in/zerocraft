'use client'

import { usePathname } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { ThemeToggle } from '../theme/ThemeToggle'
import { CommandPalette } from './CommandPalette'
import { workspaceLabels, type WorkspaceKey } from './global-sidebar/accent'
import { findActiveNavItem, workspaceNav } from './global-sidebar/nav'

const EASE = [0.22, 1, 0.36, 1] as const

/**
 * The top bar: breadcrumb on the left, theme toggle on the right.
 * Hairline bottom border only — no search, notifications or account chrome
 * (the avatar menu lives in the rail).
 */
export function WorkspaceTopbar({ workspace }: { workspace: WorkspaceKey }) {
  const pathname = usePathname()

  // Hide the topbar on blog pages (/blog/* and /studio/blog/*).
  if (
    pathname === '/blog' ||
    pathname.startsWith('/blog/') ||
    pathname.startsWith('/studio/blog/')
  ) {
    return null
  }

  const inSettings = pathname === '/settings' || pathname.startsWith('/settings/')
  const activeItem = findActiveNavItem(pathname, workspaceNav[workspace] ?? [])
  const currentLabel = inSettings ? 'Settings' : (activeItem?.label ?? 'Overview')

  return (
    <header className="zc-topbar">
      <nav aria-label="Breadcrumb" className="zc-crumbs">
        <span className="zc-crumbs__muted">{workspaceLabels[workspace]}</span>
        <span className="zc-crumbs__separator" aria-hidden="true">/</span>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={currentLabel}
            className="zc-crumbs__current"
            aria-current="page"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.14, ease: EASE }}
          >
            {currentLabel}
          </motion.span>
        </AnimatePresence>
      </nav>

      <div className="zc-topbar__actions">
        <ThemeToggle />
      </div>

      <CommandPalette workspace={workspace} open={false} onOpenChange={() => {}} />
    </header>
  )
}
