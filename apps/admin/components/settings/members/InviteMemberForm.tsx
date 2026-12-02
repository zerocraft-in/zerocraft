'use client'
import { useActionState } from 'react'
import { UserPlus } from '@phosphor-icons/react'
import { SettingsField } from '../SettingsField'
import { SettingsSelect } from '../SettingsField'
import { SettingsFieldErrorsProvider } from '../SettingsFieldErrors'
import { idleState, type ActionState } from '../../../lib/settings/types'
import { ROLES } from '../../../lib/settings/options'

/** The form that adds a new member to a workspace. */
export function InviteMemberForm({
  action,
  idPrefix,
}: {
  action: (previous: ActionState, formData: FormData) => Promise<ActionState>
  idPrefix: string
}) {
  const [state, formAction] = useActionState(action, idleState)

  return (
    <SettingsFieldErrorsProvider errors={state.fieldErrors ?? {}}>
      <form action={formAction} className="zc-invite-form">
        <div className="zc-invite-form__grid">
          <SettingsField
            id={`${idPrefix}-email`}
            name="email"
            type="email"
            label="Email address"
            placeholder="name@company.com"
            autoComplete="off"
            required
          />
          <SettingsField
            id={`${idPrefix}-name`}
            name="fullName"
            label="Full name"
            placeholder="Optional"
            autoComplete="off"
          />
        </div>

        <div className="zc-invite-form__role">
          <SettingsSelect
            id={`${idPrefix}-role`}
            name="role"
            label="Role"
            options={[...ROLES]}
            defaultValue="editor"
          />
        </div>

        <button type="submit" className="zc-invite-form__btn">
          <UserPlus size={15} aria-hidden="true" />
          Add member
        </button>

        {state.status === 'error' && state.message && (
          <p role="alert" className="zc-invite-form__error">{state.message}</p>
        )}
        {state.status === 'success' && state.message && (
          <p className="zc-invite-form__success">{state.message}</p>
        )}
      </form>
    </SettingsFieldErrorsProvider>
  )
}
