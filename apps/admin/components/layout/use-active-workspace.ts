'use client'
import { useState } from 'react'
import { usePathname } from 'next/navigation'
import type { WorkspaceKey } from './global-sidebar/accent'

const STORAGE_KEY = 'zc_workspace'

/**
 * Which workspace the user is currently in.
 *
 * The URL wins when it names a workspace (`/settings/studio/...`). Otherwise
 * the last chosen workspace is remembered in localStorage.
 *
 * The first render always uses `fallback` on both the server and the client,
 * so the markup matches and React never reports a hydration mismatch.
 */
export function useActiveWorkspace(fallback: WorkspaceKey = 'studio') {
  const pathname = usePathname()
  const [stored, setStored] = useState<WorkspaceKey | null>(() => {
    try {
      const value = window.localStorage.getItem(STORAGE_KEY)
      if (value === 'studio' || value === 'store') return value
    } catch {
      // Storage can be unavailable (private mode); the fallback still works.
    }
    return null
  })

  const fromPath: WorkspaceKey | null = pathname.includes('/settings/store')
    ? 'store'
    : pathname.includes('/settings/studio')
      ? 'studio'
      : null

  const workspace = fromPath ?? stored ?? fallback

  function rememberWorkspace(next: WorkspaceKey) {
    setStored(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Non-fatal: the switch still navigates.
    }
  }

  return { workspace, rememberWorkspace }
}
