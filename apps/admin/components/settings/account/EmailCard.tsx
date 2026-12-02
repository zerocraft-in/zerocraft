'use client'
import { useActionState } from 'react'
import { EnvelopeSimple, SealCheck } from '@phosphor-icons/react'
import { SettingsCard } from '../SettingsCard'
import { SettingsRow } from '../SettingsRow'
import { SettingsField } from '../SettingsField'
import { SettingsForm } from '../SettingsForm'
import { changeEmailAction, resendVerificationAction } from '../../../lib/settings/account-actions'
import { idleState } from '../../../lib/settings/types'
import { useState } from 'react'

function VerificationBadge({ verified }: { verified: boolean }) {
  return verified ? (
    <span className="zc-email-badge--verified">
      <SealCheck size={13} weight="fill" aria-hidden="true" />
      Verified
    </span>
  ) : (
    <span className="zc-email-badge--unverified">
      <EnvelopeSimple size={13} aria-hidden="true" />
      Not verified
    </span>
  )
}

function ResendVerificationButton() {
  const [state, action] = useActionState(resendVerificationAction, idleState)

  return (
    <div className="zc-email-resend">
      <form action={action}>
        <button
          type="submit"
          disabled={state.status === 'success'}
          className="zc-email-resend__btn"
        >
          Resend confirmation
        </button>
      </form>
      {state.message && (
        <span className={`zc-email-resend__msg ${state.status === 'error' ? 'zc-email-resend__msg--error' : 'zc-email-resend__msg--success'}`}>
          {state.message}
        </span>
      )}
    </div>
  )
}

/**
 * The account email card.
 *
 * Shows the current address and whether it is verified. Changing the address
 * opens a separate card so the save bar is never trapped inside a table row.
 */
export function EmailCard({ email, verified }: { email: string; verified: boolean }) {
  const [editing, setEditing] = useState(false)

  return (
    <>
      <SettingsCard>
        <SettingsRow
          label="Email address"
          description="Sign-in codes and account notifications go here."
        >
          <div className="zc-email-card__row">
            <span className="zc-email-card__email">{email}</span>
            <VerificationBadge verified={verified} />
            <button
              type="button"
              onClick={() => setEditing((value) => !value)}
              className="zc-email-card__btn"
            >
              {editing ? 'Cancel' : 'Change email'}
            </button>
          </div>
        </SettingsRow>

        {!verified && (
          <SettingsRow
            label="Verification"
            description="Confirm your address so we know it really belongs to you."
          >
            <ResendVerificationButton />
          </SettingsRow>
        )}
      </SettingsCard>

      {editing && (
        <SettingsForm
          action={changeEmailAction}
          id="email-form"
          saveLabel="Update email"
          label="Email address"
        >
          <SettingsCard>
            <SettingsRow
              label="New email address"
              description="We send a confirmation link to the new address."
              htmlFor="new-email"
            >
              <SettingsField
                id="new-email"
                name="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </SettingsRow>
          </SettingsCard>
        </SettingsForm>
      )}
    </>
  )
}
