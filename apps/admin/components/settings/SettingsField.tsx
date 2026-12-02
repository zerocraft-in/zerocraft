'use client'
import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'
import { Input, Textarea } from '@/components/ui/inputs'
import { useFieldError } from './SettingsFieldErrors'
import { SettingsFieldError } from './SettingsFieldError'

function FieldHint({ id, hint }: { id: string; hint?: string }) {
  if (!hint) return null
  return (
    <p id={id} className="zc-settings-field__hint">
      {hint}
    </p>
  )
}

/**
 * A labelled text input.
 *
 * `label` is optional — inside a `SettingsRow` the row already owns the
 * label, so the field only renders the control and its messages. Validation
 * messages from the server action are picked up automatically by `name`.
 */
export function SettingsField({
  id,
  name,
  label,
  hint,
  error,
  align,
  className,
  ...inputProps
}: {
  id: string
  name: string
  label?: string
  hint?: string
  error?: string
  align?: 'start' | 'center' | 'end'
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'name'>) {
  const contextError = useFieldError(name)
  const message = error ?? contextError
  const messageId = `${id}-message`
  const invalid = Boolean(message)

  return (
    <div className="zc-w-full">
      {label && (
        <label htmlFor={id} className="zc-settings-field__label">
          {label}
        </label>
      )}
      <Input
        id={id}
        name={name}
        align={align}
        invalid={invalid}
        aria-describedby={message || hint ? messageId : undefined}
        className={className ?? ''}
        {...inputProps}
      />
      <SettingsFieldError id={messageId}>{message}</SettingsFieldError>
      {!message && <FieldHint id={messageId} hint={hint} />}
    </div>
  )
}

/** A multi-line input. */
export function SettingsTextarea({
  id,
  name,
  label,
  hint,
  error,
  align,
  autoResize,
  rows = 4,
  className,
  ...textareaProps
}: {
  id: string
  name: string
  label?: string
  hint?: string
  error?: string
  align?: 'start' | 'center' | 'end'
  autoResize?: boolean
  rows?: number
} & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'name'>) {
  const contextError = useFieldError(name)
  const message = error ?? contextError
  const messageId = `${id}-message`
  const invalid = Boolean(message)

  return (
    <div className="zc-w-full">
      {label && (
        <label htmlFor={id} className="zc-settings-field__label">
          {label}
        </label>
      )}
      <Textarea
        id={id}
        name={name}
        align={align}
        autoResize={autoResize}
        rows={rows}
        invalid={invalid}
        aria-describedby={message || hint ? messageId : undefined}
        className={className ?? ''}
        {...textareaProps}
      />
      <SettingsFieldError id={messageId}>{message}</SettingsFieldError>
      {!message && <FieldHint id={messageId} hint={hint} />}
    </div>
  )
}

/** A native select, restyled with the field tokens so it matches the inputs. */
export function SettingsSelect({
  id,
  name,
  label,
  hint,
  error,
  options,
  className,
  ...selectProps
}: {
  id: string
  name: string
  label?: string
  hint?: string
  error?: string
  options: { value: string; label: string }[]
} & Omit<SelectHTMLAttributes<HTMLSelectElement>, 'name'>) {
  const contextError = useFieldError(name)
  const message = error ?? contextError
  const messageId = `${id}-message`
  const invalid = Boolean(message)

  return (
    <div className="zc-w-full">
      {label && (
        <label htmlFor={id} className="zc-settings-field__label">
          {label}
        </label>
      )}
      <select
        id={id}
        name={name}
        aria-invalid={invalid || undefined}
        aria-describedby={message || hint ? messageId : undefined}
        className={`zc-settings-select ${message ? 'zc-settings-select--error' : ''} ${className ?? ''}`}
        {...selectProps}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <SettingsFieldError id={messageId}>{message}</SettingsFieldError>
      {!message && <FieldHint id={messageId} hint={hint} />}
    </div>
  )
}
