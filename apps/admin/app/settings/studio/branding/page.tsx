import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getSession } from '@zerocraft/auth-core'
import { SettingsPageHeader } from '@/components/settings/SettingsPageHeader'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { SettingsCard } from '@/components/settings/SettingsCard'
import { SettingsRow } from '@/components/settings/SettingsRow'
import { SettingsField } from '@/components/settings/SettingsField'
import { SettingsForm } from '@/components/settings/SettingsForm'
import { ColorField } from '@/components/settings/ColorField'
import { saveStudioBrandingAction } from '@/lib/settings/actions'
import { getStudioBranding } from '@/lib/settings/data'
import { canEditSettings, getCaller } from '@/lib/settings/authorize'

export const metadata: Metadata = { title: 'Studio · Branding' }

export default async function StudioBrandingSettingsPage() {
  const session = await getSession()
  if (!session) redirect('/login')

  const [settings, caller] = await Promise.all([getStudioBranding(), getCaller()])
  const readOnly = !canEditSettings(caller?.role)

  return (
    <>
      <SettingsPageHeader
        title="Studio branding"
        description="The wordmark, logo and colours used across studio pages, proposals and invoices."
      />

      <SettingsForm action={saveStudioBrandingAction} id="studio-branding-form"
      label="Studio branding" readOnly={readOnly}>
        <SettingsSection title="Preview" description="How the saved identity looks.">
          <div className="zc-branding-preview">
            <div className="zc-branding-preview__inner">
              {settings.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={settings.logoUrl}
                  alt={`${settings.wordmark} logo`}
                  className="zc-branding-preview__logo"
                />
              ) : (
                <span
                  className="zc-branding-preview__mark"
                  style={{ backgroundColor: settings.primaryColor }}
                >
                  {settings.wordmark.slice(0, 2).toUpperCase()}
                </span>
              )}

              <div className="zc-branding-preview__text">
                <p className="zc-branding-preview__wordmark" style={{ color: settings.primaryColor }}>
                  {settings.wordmark}
                </p>
                <p className="zc-branding-preview__color-label">Primary · {settings.primaryColor}</p>
              </div>

              <div className="zc-branding-preview__swatches">
                <span
                  className="zc-branding-preview__swatch"
                  style={{ backgroundColor: settings.primaryColor }}
                >
                  Primary
                </span>
                <span
                  className="zc-branding-preview__swatch"
                  style={{ backgroundColor: settings.accentColor }}
                >
                  Accent
                </span>
              </div>
            </div>
          </div>
        </SettingsSection>

        <SettingsSection
          title="Brand identity"
          description="The name and mark shown on every studio surface."
        >
          <SettingsCard>
            <SettingsRow
              label="Wordmark"
              description="The studio name as it appears in headings."
              htmlFor="studio-wordmark"
            >
              <SettingsField
                id="studio-wordmark"
                name="wordmark"
                defaultValue={settings.wordmark}
                required
                maxLength={40}
              />
            </SettingsRow>

            <SettingsRow
              label="Logo URL"
              description="A direct link to the logo image. Leave empty to use the wordmark."
              htmlFor="studio-logo"
            >
              <SettingsField
                id="studio-logo"
                name="logoUrl"
                type="url"
                placeholder="https://cdn.example.com/logo.svg"
                defaultValue={settings.logoUrl}
                maxLength={400}
              />
            </SettingsRow>
          </SettingsCard>
        </SettingsSection>

        <SettingsSection
          title="Brand colours"
          description="Hex values, for example #5B4BE0. The admin interface keeps its own palette."
        >
          <SettingsCard>
            <SettingsRow label="Primary colour" htmlFor="studio-primary">
              <ColorField
                id="studio-primary"
                name="primaryColor"
                defaultValue={settings.primaryColor}
                label="Primary colour"
              />
            </SettingsRow>

            <SettingsRow label="Accent colour" htmlFor="studio-accent">
              <ColorField
                id="studio-accent"
                name="accentColor"
                defaultValue={settings.accentColor}
                label="Accent colour"
              />
            </SettingsRow>
          </SettingsCard>
        </SettingsSection>
      </SettingsForm>
    </>
  );
}
