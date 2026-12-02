'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import './dropdown.css'

const EASE = [0.22, 1, 0.36, 1] as const

/* ─────────────────────────────────────────
   Context
───────────────────────────────────────── */

type DropdownCtx = { close: (refocus?: boolean) => void }
const DropdownContext = createContext<DropdownCtx | null>(null)

export function useDropdown() {
  const ctx = useContext(DropdownContext)
  if (!ctx) throw new Error('Dropdown parts must be used inside <Dropdown>')
  return ctx
}

/* ─────────────────────────────────────────
   Types
───────────────────────────────────────── */

export type DropdownAlign = 'start' | 'center' | 'end'
export type DropdownSide  = 'top' | 'bottom' | 'left' | 'right'

export type DropdownTriggerProps = {
  ref: RefObject<HTMLButtonElement | null>
  type: 'button'
  'aria-haspopup': 'menu' | 'dialog'
  'aria-expanded': boolean
  onClick: () => void
}

type DropdownProps = {
  trigger: (state: { open: boolean; props: DropdownTriggerProps }) => ReactNode
  children: ReactNode
  /** Which edge of the trigger the panel aligns to. @default 'end' */
  align?: DropdownAlign
  /** Which side the panel appears on. @default 'bottom' */
  side?: DropdownSide
  /** Gap between trigger and panel in px. @default 8 */
  sideOffset?: number
  /** Panel width in px or CSS length. @default 272 */
  width?: number | string
  /** Accessible name of the panel. */
  label?: string
  /** Use 'dialog' for non-menu popovers. @default 'menu' */
  role?: 'menu' | 'dialog'
}

/* ─────────────────────────────────────────
   Dropdown root
───────────────────────────────────────── */

export function Dropdown({
  trigger,
  children,
  align = 'end',
  side = 'bottom',
  sideOffset = 8,
  width = 272,
  label,
  role = 'menu',
}: DropdownProps) {
  const [open, setOpen] = useState(false)
  const wrapRef    = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef   = useRef<HTMLDivElement>(null)

  const close = useCallback((refocus = true) => {
    setOpen(false)
    if (refocus) triggerRef.current?.focus()
  }, [])

  // Outside click + Escape
  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) close(false)
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, close])

  useEffect(() => { if (open) panelRef.current?.focus() }, [open])

  const onPanelKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      panelRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [],
    )
    if (!items.length) return
    const index = items.indexOf(document.activeElement as HTMLElement)
    let next: number | null = null
    if (e.key === 'ArrowDown') next = index < 0 ? 0 : (index + 1) % items.length
    else if (e.key === 'ArrowUp') next = index <= 0 ? items.length - 1 : index - 1
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = items.length - 1
    if (next !== null) { e.preventDefault(); items[next].focus() }
  }

  const ctx = useMemo(() => ({ close }), [close])

  const triggerProps: DropdownTriggerProps = {
    ref: triggerRef,
    type: 'button',
    'aria-haspopup': role,
    'aria-expanded': open,
    onClick: () => setOpen((v) => !v),
  }

  // Build panel position style from side + align
  const panelStyle: CSSProperties = {
    '--zc-dropdown-width': typeof width === 'number' ? `${width}px` : width,
  } as CSSProperties

  return (
    <DropdownContext.Provider value={ctx}>
      <div className="zc-dropdown" ref={wrapRef} data-side={side} data-align={align}>
        {trigger({ open, props: triggerProps })}

        <AnimatePresence>
          {open && (
            <motion.div
              ref={panelRef}
              className="zc-dropdown__panel"
              data-side={side}
              data-align={align}
              style={{ ...panelStyle, '--zc-side-offset': `${sideOffset}px` } as CSSProperties}
              role={role}
              aria-label={label}
              tabIndex={-1}
              onKeyDown={onPanelKeyDown}
              initial={{ opacity: 0, scale: 0.96, y: side === 'top' ? 6 : -6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: side === 'top' ? 4 : -4 }}
              transition={{ duration: 0.16, ease: EASE }}
            >
              {children}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </DropdownContext.Provider>
  )
}

/* ─────────────────────────────────────────
   Group + Label
───────────────────────────────────────── */

export function DropdownGroup({ children }: { children: ReactNode }) {
  return <div className="zc-dropdown__group" role="group">{children}</div>
}

export function DropdownLabel({ children }: { children: ReactNode }) {
  return <div className="zc-dropdown__label">{children}</div>
}

/* ─────────────────────────────────────────
   Item
───────────────────────────────────────── */

type ItemBase = {
  children: ReactNode
  shortcut?: string
  danger?: boolean
  disabled?: boolean
  closeOnSelect?: boolean
  onSelect?: () => void
  /** Left icon element */
  icon?: ReactNode
}

type ButtonItemProps = ItemBase & { href?: undefined; type?: 'button' | 'submit' }
type LinkItemProps   = ItemBase & { href: string }
export type DropdownItemProps = ButtonItemProps | LinkItemProps

export function DropdownItem(props: DropdownItemProps) {
  const { close } = useDropdown()
  const { children, shortcut, danger, disabled, closeOnSelect = true, onSelect, icon } = props

  const cls = [
    'zc-dropdown__item',
    danger    && 'zc-dropdown__item--danger',
    disabled  && 'zc-dropdown__item--disabled',
  ].filter(Boolean).join(' ')

  const handleClick = () => {
    if (disabled) return
    onSelect?.()
    if (closeOnSelect) close(props.href === undefined)
  }

  const content = (
    <>
      {icon && <span className="zc-dropdown__item-icon" aria-hidden="true">{icon}</span>}
      <span className="zc-dropdown__item-label">{children}</span>
      {shortcut && <span className="zc-dropdown__kbd">{shortcut}</span>}
    </>
  )

  if (props.href !== undefined) {
    return (
      <Link
        href={props.href}
        role="menuitem"
        className={cls}
        aria-disabled={disabled}
        onClick={handleClick}
      >
        {content}
      </Link>
    )
  }

  return (
    <button
      type={(props as ButtonItemProps).type ?? 'button'}
      role="menuitem"
      className={cls}
      disabled={disabled}
      onClick={handleClick}
    >
      {content}
    </button>
  )
}

/* ─────────────────────────────────────────
   Separator
───────────────────────────────────────── */

export function DropdownSeparator() {
  return <div className="zc-dropdown__sep" role="separator" />
}