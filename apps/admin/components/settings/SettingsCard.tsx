import type { ReactNode } from 'react'

/**
 * A card of settings rows.
 *
 * The title block is optional so a card can be a plain body when the section
 * heading above already says what it is.
 */
export function SettingsCard({
  title,
  description,
  children,
  footer,
  tone = 'default',
}: {
  title?: string
  description?: string
  children: ReactNode
  footer?: ReactNode
  tone?: 'default' | 'danger'
}) {
  const danger = tone === 'danger'

  return (
    <div className={`zc-settings-card ${danger ? 'zc-settings-card--danger' : ''}`}>
      {(title || description) && (
        <div className="zc-settings-card__head">
          {title && <h3 className="zc-settings-card__title">{title}</h3>}
          {description && (
            <p className="zc-settings-card__description">{description}</p>
          )}
        </div>
      )}

      <div className="zc-settings-card__body">{children}</div>

      {footer && <div className="zc-settings-card__footer">{footer}</div>}
    </div>
  )
}
