'use client'
import { useActionState } from 'react'
import { DeviceMobile, ShieldCheck } from '@phosphor-icons/react'
import { SettingsCard } from '../SettingsCard'
import { SettingsRow } from '../SettingsRow'
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
  InputOTPSeparator,
} from '@/components/ui/inputs'
import {
  enrollMfaAction,
  removeMfaFactorAction,
  verifyMfaAction,
} from '../../../lib/settings/account-actions'
import { idleState } from '../../../lib/settings/types'
import type { MfaFactor } from '../../../lib/settings/sessions'

function RemoveFactorButton({ factorId }: { factorId: string }) {
  const [state, action] = useActionState(removeMfaFactorAction, idleState)

  return (
    <div className="zc-mfa-remove">
      <form action={action}>
        <input type="hidden" name="factorId" value={factorId} />
        <button
          type="submit"
          className="zc-mfa-remove__btn"
        >
          Turn off
        </button>
      </form>
      {state.message && (
        <span className={`zc-mfa-remove__msg ${state.status === 'error' ? 'zc-mfa-remove__msg--error' : 'zc-mfa-remove__msg--success'}`}>
          {state.message}
        </span>
      )}
    </div>
  )
}

function EnrollPanel() {
  const [enrollState, enrollAction] = useActionState(enrollMfaAction, idleState)
  const [verifyState, verifyAction] = useActionState(verifyMfaAction, idleState)

  const qrCode = enrollState.payload?.qrCode ?? ''
  const secret = enrollState.payload?.secret ?? ''
  const factorId = enrollState.payload?.factorId ?? null

  return (
    <div className="zc-mfa-enroll">
      {factorId ? (
        <div className="zc-mfa-enroll__card">
          <div className="zc-mfa-enroll__grid">
            {qrCode && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrCode}
                alt="Authenticator app setup code"
                className="zc-mfa-enroll__qr"
              />
            )}

            <div className="zc-mfa-enroll__text">
              <p className="zc-mfa-enroll__title">Scan the code, then verify</p>
              <p className="zc-mfa-enroll__description">
                Open your authenticator app (1Password, Google Authenticator, Authy) and scan the
                code. If you cannot scan it, enter the key by hand.
              </p>

              {secret && (
                <p className="zc-mfa-enroll__secret">{secret}</p>
              )}

              <form action={verifyAction} id="mfa-verify-form" className="zc-mfa-enroll__form">
                <input type="hidden" name="factorId" value={factorId} />
                <div className="zc-mfa-enroll__field">
                  <label htmlFor="mfa-code" className="zc-mfa-enroll__label">
                    Six-digit code
                  </label>
                  <InputOTP
                    id="mfa-code"
                    name="code"
                    maxLength={6}
                    align="start"
                    onComplete={() => {
                      const form = document.getElementById('mfa-verify-form')
                      if (form) (form as HTMLFormElement).requestSubmit()
                    }}
                  >
                    <InputOTPGroup>
                      <InputOTPSlot index={0} />
                      <InputOTPSlot index={1} />
                      <InputOTPSlot index={2} />
                    </InputOTPGroup>
                    <InputOTPSeparator />
                    <InputOTPGroup>
                      <InputOTPSlot index={3} />
                      <InputOTPSlot index={4} />
                      <InputOTPSlot index={5} />
                    </InputOTPGroup>
                  </InputOTP>
                </div>
                <button
                  type="submit"
                  className="zc-mfa-enroll__verify-btn"
                >
                  Verify and enable
                </button>
              </form>

              {verifyState.status === 'error' && verifyState.message && (
                <p role="alert" className="zc-mfa-enroll__error">{verifyState.message}</p>
              )}
              {verifyState.status === 'success' && verifyState.message && (
                <p className="zc-mfa-enroll__success">{verifyState.message}</p>
              )}
            </div>
          </div>
        </div>
      ) : (
        <form action={enrollAction}>
          <button
            type="submit"
            className="zc-mfa-enroll__enable-btn"
          >
            Enable authenticator app
          </button>
        </form>
      )}

      {enrollState.status === 'error' && enrollState.message && (
        <p role="alert" className="zc-mfa-enroll__error">
          {enrollState.message}
        </p>
      )}
    </div>
  )
}

/**
 * The multi-factor card.
 *
 * Shows whether an authenticator app is enrolled and, when it is not, walks
 * through the real Supabase enrolment flow.
 */
export function MfaPanel({ factors }: { factors: MfaFactor[] }) {
  return (
    <SettingsCard>
      {factors.length > 0 ? (
        factors.map((factor) => (
          <SettingsRow
            key={factor.id}
            label="Authenticator app"
            description="A six-digit code from your phone is required when you sign in."
          >
            <div className="zc-mfa-enabled">
              <span className="zc-mfa-enabled__badge">
                <ShieldCheck size={13} weight="fill" aria-hidden="true" />
                Enabled
              </span>
              <RemoveFactorButton factorId={factor.id} />
            </div>
          </SettingsRow>
        ))
      ) : (
        <SettingsRow
          label="Authenticator app"
          description="Add a second step to your sign-in with a code from your phone."
        >
          <EnrollPanel />
        </SettingsRow>
      )}

      {factors.length === 0 && (
        <SettingsRow
          label="Password"
          description="Your account uses a one-time email code by default."
        >
          <span className="zc-mfa-otp">
            <DeviceMobile size={15} aria-hidden="true" />
            Email one-time code
          </span>
        </SettingsRow>
      )}
    </SettingsCard>
  )
}
