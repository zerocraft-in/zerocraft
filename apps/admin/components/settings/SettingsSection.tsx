import type { ReactNode } from 'react'

/** A titled group of settings cards with a dotted divider under the head. */
export function SettingsSection({
  title,
  description,
  children,
  id,
}: {
  title: string
  description?: string
  children: ReactNode
  id?: string
}) {
  return (
    <section id={id} className="zc-settings-section">
      <div className="zc-settings-section__head">
        <h2 className="zc-settings-section__title">{title}</h2>
      </div>
      {description && (
        <>
          <p className="zc-settings-section__description">{description}</p>
          <hr className="zc-settings-section__divider" aria-hidden="true" />
        </>
      )}
      <div className="zc-settings-section__body">{children}</div>
    </section>
  )
}
