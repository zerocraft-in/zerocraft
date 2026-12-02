'use client'
import { useState } from 'react'
import { Eye, EyeSlash } from '@phosphor-icons/react'
import {
  InputGroup,
  InputGroupInput,
  InputGroupAddon,
  InputGroupButton,
} from '@/components/ui/inputs'
import { SettingsCard } from '../SettingsCard'
import { SettingsRow } from '../SettingsRow'
import { SettingsForm } from '../SettingsForm'
import { updatePasswordAction } from '../../../lib/settings/account-actions'

/**
 * The password card.
 *
 * Setting a password also gives the account a way to sign in without an
 * email code, which is what the “password” column in the account list shows.
 *
 * Each password field is an InputGroup with an inline-end show/hide toggle.
 */
export function PasswordCard({ hasPassword }: { hasPassword: boolean }) {
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  return (
    <SettingsForm action={updatePasswordAction} id="password-form" label="Password">
      <SettingsCard>
        <SettingsRow
          label="New password"
          description={
            hasPassword
              ? 'Use at least 8 characters. You stay signed in on this device.'
              : 'Set a password of at least 8 characters to secure your account.'
          }
          htmlFor="new-password"
        >
          <InputGroup>
            <InputGroupInput
              id="new-password"
              name="password"
              type={showNew ? 'text' : 'password'}
              autoComplete="new-password"
              required
              minLength={8}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                variant="ghost"
                size="icon-xs"
                aria-label={showNew ? 'Hide password' : 'Show password'}
                aria-pressed={showNew}
                onClick={() => setShowNew((v) => !v)}
              >
                {showNew ? <EyeSlash size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </SettingsRow>

        <SettingsRow label="Confirm password" htmlFor="confirm-password">
          <InputGroup>
            <InputGroupInput
              id="confirm-password"
              name="confirmation"
              type={showConfirm ? 'text' : 'password'}
              autoComplete="new-password"
              required
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                variant="ghost"
                size="icon-xs"
                aria-label={showConfirm ? 'Hide password' : 'Show password'}
                aria-pressed={showConfirm}
                onClick={() => setShowConfirm((v) => !v)}
              >
                {showConfirm ? <EyeSlash size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </SettingsRow>
      </SettingsCard>
    </SettingsForm>
  )
}
