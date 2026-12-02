'use client'
import { useActionState } from 'react'
import { DeviceMobile, Monitor } from '@phosphor-icons/react'
import { timeAgo } from '@zerocraft/utils'
import { SettingsCard } from '../SettingsCard'
import { revokeSessionAction, signOutOtherSessionsAction } from '../../../lib/settings/account-actions'
import { idleState } from '../../../lib/settings/types'
import { describeUserAgent } from '../../../lib/settings/device'
import type { UserSession } from '../../../lib/settings/sessions'

function SessionRow({ session }: { session: UserSession }) {
  const [state, action] = useActionState(revokeSessionAction, idleState)
  const device = describeUserAgent(session.user_agent)

  const lastActive = session.refreshed_at ?? session.created_at

  return (
    <div className="zc-sessions-row">
      <div className="zc-sessions-row__device">
        <span className="zc-sessions-row__icon">
          {device.kind === 'mobile' ? (
            <DeviceMobile size={16} aria-hidden="true" />
          ) : (
            <Monitor size={16} aria-hidden="true" />
          )}
        </span>

        <div className="zc-sessions-row__info">
          <p className="zc-sessions-row__title">
            {device.browser} on {device.platform}
            {session.is_current && (
              <span className="zc-sessions-row__current">This device</span>
            )}
          </p>
          <p className="zc-sessions-row__subtitle">
            {session.ip_address ? `${session.ip_address} · ` : ''}
            {session.is_current ? 'Active now' : `Last active ${timeAgo(lastActive)}`}
          </p>
          {state.status === 'error' && state.message && (
            <p role="alert" className="zc-sessions-row__error">{state.message}</p>
          )}
          {state.status === 'success' && state.message && (
            <p className="zc-sessions-row__success">{state.message}</p>
          )}
        </div>
      </div>

      {!session.is_current && (
        <form action={action} className="zc-sessions-row__form">
          <input type="hidden" name="sessionId" value={session.id} />
          <button type="submit" className="zc-sessions-row__signout-btn">
            Sign out
          </button>
        </form>
      )}
    </div>
  )
}

function SignOutOthersButton({ count }: { count: number }) {
  const [state, action] = useActionState(signOutOtherSessionsAction, idleState)

  if (count === 0) return null

  return (
    <div className="zc-sessions-signout-others">
      <form action={action}>
        <button type="submit" className="zc-sessions-signout-others__btn">
          Sign out all other sessions
        </button>
      </form>
      {state.message && (
        <span className={`zc-sessions-signout-others__msg ${state.status === 'error' ? 'zc-sessions-signout-others__msg--error' : 'zc-sessions-signout-others__msg--success'}`}>
          {state.message}
        </span>
      )}
    </div>
  )
}

/**
 * The sessions card.
 *
 * Every row is one live Supabase Auth session, with the browser, device and
 * network the provider recorded.
 */
export function SessionsPanel({ sessions }: { sessions: UserSession[] }) {
  const others = sessions.filter((session) => !session.is_current).length

  return (
    <>
      <SettingsCard>
        {sessions.length === 0 ? (
          <p className="zc-sessions-empty">No active sessions found.</p>
        ) : (
          sessions.map((session) => <SessionRow key={session.id} session={session} />)
        )}
      </SettingsCard>

      <SignOutOthersButton count={others} />
    </>
  )
}
