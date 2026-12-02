'use client'
import { useActionState, useEffect, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { Warning, X } from '@phosphor-icons/react'
import { idleState, type ActionState } from '../../lib/settings/types'

function ConfirmButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus()

  return (
    <button
      type="submit"
      disabled={disabled || pending}
      className="zc-layout-modal__btn--confirm"
    >
      {pending ? 'Working…' : 'Confirm'}
    </button>
  )
}

/**
 * The danger zone.
 *
 * Destructive actions are never one click: the button opens a confirmation
 * where the user has to type an exact phrase before the action can run.
 */
export function SettingsDangerZone({
  title,
  description,
  actionLabel,
  confirmPhrase,
  confirmHint,
  action,
  disabled,
  disabledReason,
}: {
  title: string
  description: string
  actionLabel: string
  confirmPhrase: string
  confirmHint: string
  action: (previous: ActionState, formData: FormData) => Promise<ActionState>
  disabled?: boolean
  disabledReason?: string
}) {
  const [state, formAction] = useActionState(action, idleState)
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')

  useEffect(() => {
    if (!open) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  const matches = typed.trim() === confirmPhrase

  return (
    <>
      <div className="zc-danger-zone">
        <div className="zc-danger-zone__head">
          <h3 className="zc-danger-zone__title">{title}</h3>
          <p className="zc-danger-zone__description">{description}</p>
        </div>

        <div className="zc-danger-zone__body">
          <p className="zc-danger-zone__note">
            {disabled && disabledReason ? disabledReason : 'This cannot be undone.'}
          </p>
          <button
            type="button"
            onClick={() => setOpen(true)}
            disabled={disabled}
            className="zc-danger-zone__btn"
          >
            {actionLabel}
          </button>
        </div>
      </div>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="zc-layout-modal-backdrop"
        >
          <button
            type="button"
            tabIndex={-1}
            aria-label="Close confirmation"
            onClick={() => setOpen(false)}
            className="zc-layout-modal-close"
          />

          <div className="zc-layout-modal">
            <div className="zc-layout-modal__head">
              <div className="zc-layout-modal__icon">
                <Warning size={17} weight="fill" aria-hidden="true" />
              </div>
              <div>
                <h2 className="zc-layout-modal__title">{title}</h2>
                <p className="zc-layout-modal__description">{confirmHint}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close confirmation"
                className="zc-layout-modal__close"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>

            <form action={formAction} className="zc-layout-modal__body">
              <label htmlFor="danger-confirm" className="zc-layout-modal__label">
                Type <span className="zc-layout-modal__phrase">{confirmPhrase}</span> to continue
              </label>
              <input
                id="danger-confirm"
                name="confirmation"
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                autoComplete="off"
                spellCheck={false}
                className="zc-input zc-layout-modal__input"
              />

              {state.status === 'error' && state.message && (
                <p role="alert" className="zc-layout-modal__error">{state.message}</p>
              )}

              <div className="zc-layout-modal__actions">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false)
                    setTyped('')
                  }}
                  className="zc-layout-modal__btn"
                >
                  Cancel
                </button>
                <ConfirmButton disabled={!matches} />
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
