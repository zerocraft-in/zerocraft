import type { ReactNode } from 'react'

/**
 * One row inside a settings card: a label row and a control.
 *
 * `action` is an optional right-aligned link (e.g. "Verify") rendered on the
 * label row. On narrow screens the label sits above the control.
 */
export function SettingsRow({
  label,
  description,
  htmlFor,
  action,
  children,
}: {
  label: string
  description?: string
  htmlFor?: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="zc-settings-row">
      <div className="zc-settings-row__label">
        <label htmlFor={htmlFor}>{label}</label>
        {action && <span className="zc-settings-row__action">{action}</span>}
      </div>
      {description && (
        <p className="zc-settings-row__description">{description}</p>
      )}
      <div className="zc-settings-row__control">{children}</div>
    </div>
  )
}
