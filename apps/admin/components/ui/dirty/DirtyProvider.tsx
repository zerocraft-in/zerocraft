/* eslint-disable react-hooks/refs */
'use client'

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { DirtyBar } from './DirtyBar'

/**
 * The shared dirty-state registry.
 *
 * Every editable form in the admin registers here. The provider keeps the
 * state of each form and renders one bar for the whole app, so the bar is in
 * the same place no matter which screen the edit happened on.
 */

export type DirtyFormState = {
  /** A stable id for the form. */
  id: string
  /** What the form is called, used for the accessible name. */
  label: string
  /** The form differs from what is stored. */
  dirty: boolean
  /** A save is in flight. */
  pending: boolean
  /** The last failure, if any. */
  error?: string | null
  /** The label of the save button. */
  saveLabel?: string
}

export type DirtyFormHandlers = {
  onSave?: () => void
  onDiscard?: () => void
}

type DirtyContextValue = {
  register: (form: DirtyFormState) => void
  update: (id: string, patch: Partial<Omit<DirtyFormState, 'id'>>) => void
  setHandlers: (id: string, handlers: DirtyFormHandlers) => void
  unregister: (id: string) => void
}

const DirtyContext = createContext<DirtyContextValue | null>(null)

/**
 * Mounts the dirty registry once, at the root of the app.
 *
 * The bar itself is rendered here, so any page that registers a form gets
 * the same fixed bar without wiring anything up.
 */
export function DirtyProvider({ children }: { children: ReactNode }) {
  const [forms, setForms] = useState<Record<string, DirtyFormState>>({})
  const [activeId, setActiveId] = useState<string | null>(null)

  // The callbacks live in a ref: they change identity on every render and
  // must never trigger a re-render of the provider.
  const handlers = useRef<Record<string, DirtyFormHandlers>>({})

  const register = useCallback((form: DirtyFormState) => {
    setForms((current) => ({ ...current, [form.id]: form }))
    setActiveId((current) => current ?? form.id)
  }, [])

  const update = useCallback((id: string, patch: Partial<Omit<DirtyFormState, 'id'>>) => {
    setForms((current) => {
      const existing = current[id]
      if (!existing) return current

      const next = { ...existing, ...patch }
      const unchanged =
        next.dirty === existing.dirty &&
        next.pending === existing.pending &&
        next.error === existing.error &&
        next.label === existing.label &&
        next.saveLabel === existing.saveLabel

      return unchanged ? current : { ...current, [id]: next }
    })

    // The form the user touched last wins the bar.
    if (patch.dirty) setActiveId(id)
  }, [])

  const setHandlers = useCallback((id: string, formHandlers: DirtyFormHandlers) => {
    handlers.current[id] = formHandlers
  }, [])

  const unregister = useCallback((id: string) => {
    setForms((current) => {
      if (!current[id]) return current
      const next = { ...current }
      delete next[id]
      return next
    })
    delete handlers.current[id]
    setActiveId((current) => (current === id ? null : current))
  }, [])

  const value = useMemo(
    () => ({ register, update, setHandlers, unregister }),
    [register, update, setHandlers, unregister]
  )

  const candidates = Object.values(forms).filter(
    (form) => form.dirty || form.pending || Boolean(form.error)
  )
  const active =
    candidates.find((form) => form.id === activeId) ?? candidates[0] ?? null

  return (
    <DirtyContext.Provider value={value}>
      {children}
      <DirtyBar form={active} handlers={handlers.current} />
    </DirtyContext.Provider>
  )
}

/** The dirty registry. Returns null outside a `DirtyProvider`. */
export function useDirtyRegistry() {
  return useContext(DirtyContext)
}
