'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, MagnifyingGlass, SquaresFour, Storefront } from '@phosphor-icons/react'
import { workspaceNav, type WorkspaceNavItem } from './global-sidebar/nav'
import type { WorkspaceKey } from './global-sidebar/accent'

type Command = {
  label: string
  group: string
  href: string
  icon: React.ComponentType<{
    size?: number | string
    weight?: 'thin' | 'light' | 'regular' | 'bold' | 'fill' | 'duotone'
    className?: string
  }>
}

type CommandPaletteProps = {
  workspace: WorkspaceKey
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * ⌘K command palette — jumps to any page in the current workspace or to the
 * other workspace. Keyboard: ↑/↓ to move, Enter to open, Esc to close.
 */
export function CommandPalette({ workspace, open, onOpenChange }: CommandPaletteProps) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [highlight, setHighlight] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const commands = useMemo<Command[]>(() => {
    const pages: Command[] = (workspaceNav[workspace] ?? []).map((item: WorkspaceNavItem) => ({
      label: item.label,
      group: workspace === 'studio' ? 'Studio' : 'Store',
      href: item.href,
      icon: item.icon,
    }))

    const workspaces: Command[] = [
      {
        label: 'Open Studio workspace',
        group: 'Workspaces',
        href: '/studio',
        icon: SquaresFour,
      },
      {
        label: 'Open Store workspace',
        group: 'Workspaces',
        href: '/store',
        icon: Storefront,
      },
    ]

    return [...pages, ...workspaces]
  }, [workspace])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return commands
    return commands.filter(
      (command) =>
        command.label.toLowerCase().includes(q) || command.group.toLowerCase().includes(q)
    )
  }, [commands, query])

  // Global ⌘K / Ctrl+K shortcut.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        onOpenChange(!open)
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onOpenChange])

  // Reset + focus each time the palette opens.
  useEffect(() => {
    if (!open) return
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (query !== '') setQuery('')
    if (highlight !== 0) setHighlight(0)
    const timer = window.setTimeout(() => inputRef.current?.focus(), 0)
    return () => window.clearTimeout(timer)
  }, [open, query, highlight])

  // Arrow / Enter / Escape while the palette is open.
  useEffect(() => {
    if (!open) return

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onOpenChange(false)
      } else if (event.key === 'ArrowDown') {
        event.preventDefault()
        setHighlight((value) => Math.min(value + 1, results.length - 1))
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        setHighlight((value) => Math.max(value - 1, 0))
      } else if (event.key === 'Enter') {
        event.preventDefault()
        const target = results[highlight]
        if (target) {
          router.push(target.href)
          onOpenChange(false)
        }
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, results, highlight, router, onOpenChange])

  if (!open) return null

  let lastGroup = ''

  return (
    <div role="dialog" aria-modal="true" aria-label="Command palette" className="zc-command-palette">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close command palette"
        onClick={() => onOpenChange(false)}
        className="zc-command-palette__backdrop"
      />

      <div className="zc-command-palette__panel">
        <div className="zc-command-palette__search">
          <MagnifyingGlass size={18} className="zc-command-palette__search-icon" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setHighlight(0)
            }}
            placeholder="Search pages and workspaces"
            aria-label="Search pages and workspaces"
            className="zc-command-palette__search-input"
          />
          <kbd className="zc-command-palette__kbd">esc</kbd>
        </div>

        {results.length === 0 ? (
          <p className="zc-command-palette__empty">
            No page matches “{query}”.
          </p>
        ) : (
          <ul className="zc-command-palette__results">
            {results.map((command, index) => {
              const CommandIcon = command.icon
              const showGroup = command.group !== lastGroup
              lastGroup = command.group
              const active = index === highlight

              return (
                <li key={`${command.group}-${command.href}`}>
                  {showGroup && (
                    <p className="zc-command-palette__group-label">
                      {command.group}
                    </p>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setHighlight(index)}
                    onClick={() => {
                      router.push(command.href)
                      onOpenChange(false)
                    }}
                    className={`zc-command-palette__item ${active ? 'zc-command-palette__item--active' : ''}`}
                  >
                    <CommandIcon
                      size={17}
                      weight={active ? 'fill' : 'regular'}
                      className={`zc-command-palette__item-icon ${active ? 'zc-command-palette__item-icon--active' : ''}`}
                    />
                    <span className="zc-command-palette__item-label">{command.label}</span>
                    {active && (
                      <ArrowRight size={15} className="zc-command-palette__item-arrow" aria-hidden="true" />
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
