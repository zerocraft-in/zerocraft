'use client'

import { useEffect } from 'react'
import { useDirtyRegistry } from './DirtyProvider'

export type UseDirtyFormOptions = {
  /** A stable id for the form. */
  id: string
  /** What the form is called. */
  label?: string
  /** The form differs from what is stored. */
  dirty: boolean
  /** A save is in flight. */
  pending: boolean
  /** The last failure, if any. */
  error?: string | null
  /** The label of the save button. */
  saveLabel?: string
  /** Saves the form. */
  onSave?: () => void
  /** Puts the inputs back to their stored values. */
  onDiscard?: () => void
  /** Set to false to keep the form out of the shared bar. */
  enabled?: boolean
}

/**
 * Registers a form with the shared dirty bar.
 *
 * Any editable surface in the admin can use this: the settings forms, the
 * member forms, a future filter panel. The bar shows the form the user
 * touched last.
 */
export function useDirtyForm({
  id,
  label = 'This page',
  dirty,
  pending,
  error = null,
  saveLabel = 'Save',
  onSave,
  onDiscard,
  enabled = true,
}: UseDirtyFormOptions) {
  const registry = useDirtyRegistry()

  // Join the registry.
  useEffect(() => {
    if (!registry || !enabled) return
    registry.register({ id, label, dirty, pending, error, saveLabel })
    return () => registry.unregister(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [registry, enabled, id])

  // Report the state of the form.
  useEffect(() => {
    if (!registry || !enabled) return
    registry.update(id, { label, dirty, pending, error, saveLabel })
  }, [registry, enabled, id, label, dirty, pending, error, saveLabel])

  // The callbacks change identity on every render, so they are kept in a ref
  // inside the provider instead of in its state.
  useEffect(() => {
    if (!registry || !enabled) return
    registry.setHandlers(id, { onSave, onDiscard })
  }, [registry, enabled, id, onSave, onDiscard])
}
