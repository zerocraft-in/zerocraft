'use client'
import { useActionState, useState } from 'react'
import { idleState, type ActionState } from '../../lib/settings/types'

/**
 * A destructive action that needs a second click to confirm.
 *
 * Used in table rows where there is no room for a full dialog.
 */
export function DangerAction({
  label,
  confirmLabel,
  confirmHint,
  action,
  fields,
}: {
  label: string
  confirmLabel: string
  confirmHint: string
  action: (previous: ActionState, formData: FormData) => Promise<ActionState>
  fields: Record<string, string>
}) {
  const [state, formAction] = useActionState(action, idleState)
  const [confirming, setConfirming] = useState(false)

  if (!confirming) {
    return (
      <div className="zc-danger-action">
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="zc-danger-action__btn"
        >
          {label}
        </button>
        {state.status === 'error' && state.message && (
          <p role="alert" className="zc-danger-action__error">
            {state.message}
          </p>
        )}
      </div>
    )
  }

  return (
    <form action={formAction} className="zc-danger-action__confirm">
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}

      <p className="zc-danger-action__confirm-hint">{confirmHint}</p>

      <div className="zc-danger-action__actions">
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="zc-danger-action__cancel"
        >
          Cancel
        </button>
        <button type="submit" className="zc-danger-action__confirm-btn">
          {confirmLabel}
        </button>
      </div>

      {state.status === 'error' && state.message && (
        <p role="alert" className="zc-danger-action__error">
          {state.message}
        </p>
      )}
    </form>
  )
}
