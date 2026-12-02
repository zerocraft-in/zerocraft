'use client'
import { useActionState, useEffect, useRef, useState, type ReactNode } from 'react'
import type { ActionState } from '../../lib/settings/types'
import { idleState } from '../../lib/settings/types'
import { SettingsFieldErrorsProvider } from './SettingsFieldErrors'
import { useDirtyForm } from '@/components/ui/dirty/useDirtyForm'

export type SettingsAction = (
  previous: ActionState,
  formData: FormData
) => Promise<ActionState>

/** The values of every named control in a form. */
type Snapshot = Map<string, string>

function serializeForm(form: HTMLFormElement): Snapshot {
  const snapshot: Snapshot = new Map()
  const data = new FormData(form)

  data.forEach((value, key) => {
    if (typeof value !== 'string') return
    snapshot.set(key, value)
  })

  return snapshot
}

/** The names of the controls that differ from the stored values. */
function diffFields(current: Snapshot, saved: Snapshot): string[] {
  const keys = new Set<string>([...current.keys(), ...saved.keys()])
  const changed: string[] = []

  keys.forEach((key) => {
    if (current.get(key) !== saved.get(key)) changed.push(key)
  })

  return changed
}

/**
 * A settings form.
 *
 * Owns the server-action state and the dirty tracking. The form registers
 * itself with the shared dirty bar, so an unsaved change is reported from the
 * same place on every screen.
 */
export function SettingsForm({
  action,
  children,
  saveLabel = 'Save changes',
  id,
  readOnly = false,
  readOnlyMessage,
  label = 'Settings',
}: {
  action: SettingsAction
  children: ReactNode
  saveLabel?: string
  id?: string
  readOnly?: boolean
  readOnlyMessage?: string
  /** What the form is called, shown in the dirty bar. */
  label?: string
}) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    action,
    idleState
  )
  const formRef = useRef<HTMLFormElement>(null)
  const savedRef = useRef<Snapshot>(new Map())
  const dirtyRef = useRef(false)
  const [changed, setChanged] = useState<string[]>([])
  const [errorDismissed, setErrorDismissed] = useState(false)

  const dirty = changed.length > 0
  // eslint-disable-next-line react-hooks/refs
  dirtyRef.current = dirty

  // Snapshot the values the server rendered.
  useEffect(() => {
    if (formRef.current) savedRef.current = serializeForm(formRef.current)
  }, [])

  // After a successful save the form matches what is stored again.
  useEffect(() => {
    if (state.status !== 'success' || !formRef.current) return
    savedRef.current = serializeForm(formRef.current)
    setChanged([])
  }, [state])

  // A new attempt deserves a fresh error message.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (pending) setErrorDismissed(false)
  }, [pending])

  function handleChange() {
    if (!formRef.current) return
    setChanged(diffFields(serializeForm(formRef.current), savedRef.current))
    // Editing after a failure clears the failure notice; the next save
    // reports the outcome again.
    setErrorDismissed(true)
  }

  function handleDiscard() {
    const form = formRef.current
    if (!form) return
    form.reset()
    savedRef.current = serializeForm(form)
    setChanged([])
    // The form matches the stored values again, so the last failure no
    // longer applies.
    setErrorDismissed(true)
  }

  function handleSave() {
    formRef.current?.requestSubmit()
  }

  // ⌘S / Ctrl+S saves the form.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey)) return
      if (event.key.toLowerCase() !== 's') return
      event.preventDefault()
      if (readOnly || !dirtyRef.current) return
      handleSave()
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [readOnly])

  // The bar shows the first thing that went wrong, so the message is
  // specific rather than a generic "something failed".
  const fieldMessage = state.fieldErrors
    ? Object.values(state.fieldErrors)[0]
    : undefined

  const error =
    state.status === 'error' && !errorDismissed
      ? (fieldMessage ?? state.message ?? null)
      : null

  useDirtyForm({
    id: id ?? label,
    label,
    dirty,
    pending,
    error,
    saveLabel,
    onSave: handleSave,
    onDiscard: handleDiscard,
    enabled: !readOnly,
  })

  return (
    <form
      id={id}
      ref={formRef}
      action={formAction}
      onChange={handleChange}
      noValidate
    >
      <SettingsFieldErrorsProvider errors={state.fieldErrors ?? {}}>
        {/* A read-only form is inert: every control inside it is disabled. */}
        <fieldset disabled={readOnly} className="zc-min-w-0" style={{ border: 'none' }}>
          {children}
        </fieldset>
      </SettingsFieldErrorsProvider>
    </form>
  )
}
