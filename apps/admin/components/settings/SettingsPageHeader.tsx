import type { ReactNode } from 'react'

/** Page heading for a settings page. */
export function SettingsPageHeader({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children?: ReactNode
}) {
  return (
    <header className="zc-settings-page-header">
      <h1 className="zc-settings-page-header__title">{title}</h1>
      {description && (
        <p className="zc-settings-page-header__description">{description}</p>
      )}
      {children}
    </header>
  )
}
