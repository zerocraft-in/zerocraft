import type { ReactNode } from 'react'

/**
 * An empty state is an invitation, not an apology — it says what is missing
 * and what to do about it.
 */
export function EmptyState({
  title,
  description,
  icon,
}: {
  title: string
  description?: string
  icon?: ReactNode
}) {
  return (
    <div className="zc-empty-state">
      {icon && (
        <span className="zc-empty-state__icon">
          {icon}
        </span>
      )}
      <p className="zc-empty-state__title">{title}</p>
      {description && (
        <p className="zc-empty-state__description">{description}</p>
      )}
    </div>
  )
}
