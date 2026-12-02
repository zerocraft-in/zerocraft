'use client'
import { useActionState } from 'react'
import { idleState, type ActionState } from '../../../lib/settings/types'
import { ROLES } from '../../../lib/settings/options'

/**
 * A role selector that saves as soon as it changes.
 *
 * The action is a server action, so the browser never decides whether the
 * change is allowed.
 */
export function MemberRoleSelect({
  name,
  field,
  id,
  role,
  action,
  disabled,
}: {
  /** The name of the hidden field carrying the member's id. */
  name: string
  /** The id of the member. */
  field: string
  id: string
  role: string
  action: (previous: ActionState, formData: FormData) => Promise<ActionState>
  disabled?: boolean
}) {
  const [state, formAction] = useActionState(action, idleState)

  return (
    <form action={formAction} className="zc-member-role">
      <input type="hidden" name={name} value={field} />
      <select
        id={id}
        name="role"
        defaultValue={role}
        disabled={disabled}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
        className="zc-input zc-input--select zc-member-role__select"
      >
        {ROLES.map((option) => (
          <option key={option.value} value={option.value}>
            {option.value.charAt(0).toUpperCase() + option.value.slice(1)}
          </option>
        ))}
      </select>

      {state.status === 'error' && state.message && (
        <p role="alert" className="zc-member-role__error">{state.message}</p>
      )}
      {state.status === 'success' && state.message && (
        <p className="zc-member-role__success">{state.message}</p>
      )}
    </form>
  )
}
