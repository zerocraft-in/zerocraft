'use client'
import { useState, type ReactNode } from 'react'

/**
 * A toggle switch.
 *
 * The hidden input carries the boolean to the server action; the visible
 * control is the styled track. The knob is positioned from React state rather
 * than a CSS sibling selector, so it always tracks the real value.
 */
export function SettingsSwitch({
  id,
  name,
  label,
  description,
  defaultChecked,
  disabled,
  children,
}: {
  id: string
  name: string
  label?: string
  description?: string
  defaultChecked?: boolean
  disabled?: boolean
  children?: ReactNode
}) {
  const [checked, setChecked] = useState(defaultChecked ?? false)

  return (
    <div className="zc-settings-switch">
      <div className="zc-min-w-0">
        {label && (
          <label
            htmlFor={id}
            className={`zc-settings-switch__label ${disabled ? 'zc-settings-switch__label--disabled' : ''}`}
          >
            {label}
          </label>
        )}
        {description && (
          <p className="zc-settings-switch__description">{description}</p>
        )}
        {children}
      </div>

      <input
        id={id}
        name={name}
        type="checkbox"
        checked={checked}
        onChange={(event) => setChecked(event.target.checked)}
        disabled={disabled}
        className="sr-only"
      />

      <label
        htmlFor={id}
        aria-hidden="true"
        className={`zc-settings-switch__control ${checked ? 'zc-settings-switch__control--checked' : ''} ${disabled ? 'zc-settings-switch__control--disabled' : ''}`}
      >
        <span className="zc-settings-switch__knob" />
      </label>
    </div>
  )
}
