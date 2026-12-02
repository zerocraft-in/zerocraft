'use client'
import { useState } from 'react'
import { useFieldError } from './SettingsFieldErrors'

const HEX_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i

/**
 * A hex colour field with a native colour picker beside it.
 *
 * The text input is what the form submits; the picker only keeps it in step.
 */
export function ColorField({
  id,
  name,
  defaultValue,
  label,
}: {
  id: string
  name: string
  defaultValue: string
  label?: string
}) {
  const contextError = useFieldError(name)
  const [text, setText] = useState(defaultValue)
  const [color, setColor] = useState(defaultValue)

  return (
    <div className="zc-color-field">
      <div className="zc-color-field__controls">
        <input
          type="color"
          aria-label={`${label ?? 'Colour'} picker`}
          value={HEX_RE.test(color) ? color : '#000000'}
          onChange={(event) => {
            setColor(event.target.value)
            setText(event.target.value)
          }}
          className="zc-color-field__picker"
        />
        <input
          id={id}
          name={name}
          value={text}
          onChange={(event) => {
            const value = event.target.value
            setText(value)
            if (HEX_RE.test(value)) setColor(value)
          }}
          maxLength={7}
          spellCheck={false}
          aria-invalid={contextError ? true : undefined}
          className={`zc-input zc-color-field__text ${contextError ? 'zc-input--error' : ''}`}
        />
      </div>

      {contextError && (
        <p role="alert" className="zc-color-field__error">
          {contextError}
        </p>
      )}
    </div>
  )
}
