import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getSession } from '@zerocraft/auth-core'
import { SettingsPageHeader } from '@/components/settings/SettingsPageHeader'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { SettingsCard } from '@/components/settings/SettingsCard'
import { SettingsRow } from '@/components/settings/SettingsRow'
import { SettingsForm } from '@/components/settings/SettingsForm'
import { SettingsSwitch } from '@/components/settings/SettingsSwitch'
import { saveNotificationPreferencesAction } from '@/lib/settings/actions'
import { getNotificationPreferences } from '@/lib/settings/data'

export const metadata: Metadata = { title: 'Notifications' }

export default async function NotificationsSettingsPage() {
  const session = await getSession()
  if (!session) redirect('/login')

  const preferences = await getNotificationPreferences(session.id)

  return (
    <>
      <SettingsPageHeader
        title="Notifications"
        description="What Zerocraft emails you about. These preferences belong to your account only."
      />

      <SettingsForm action={saveNotificationPreferencesAction} id="notifications-form"
        label="Notifications">
        <SettingsSection
          title="Email notifications"
          description="Zerocraft sends operational email from the platform Supabase project."
        >
          <SettingsCard>
            <SettingsRow
              label="Email notifications"
              description="Master switch. When it is off, none of the notifications below are sent."
              htmlFor="emailEnabled"
            >
              <SettingsSwitch
                id="emailEnabled"
                name="emailEnabled"
                defaultChecked={preferences.emailEnabled}
              />
            </SettingsRow>
          </SettingsCard>
        </SettingsSection>

        <SettingsSection
          title="Studio"
          description="Activity from the studio workspace — clients, support and invoices."
        >
          <SettingsCard>
            <SettingsRow
              label="New client"
              description="A client record is created."
              htmlFor="newClient"
            >
              <SettingsSwitch
                id="newClient"
                name="newClient"
                defaultChecked={preferences.newClient}
              />
            </SettingsRow>

            <SettingsRow
              label="New support ticket"
              description="A ticket arrives in the support inbox."
              htmlFor="newTicket"
            >
              <SettingsSwitch
                id="newTicket"
                name="newTicket"
                defaultChecked={preferences.newTicket}
              />
            </SettingsRow>

            <SettingsRow
              label="Invoice paid"
              description="An invoice is marked as paid."
              htmlFor="invoicePaid"
            >
              <SettingsSwitch
                id="invoicePaid"
                name="invoicePaid"
                defaultChecked={preferences.invoicePaid}
              />
            </SettingsRow>

            <SettingsRow
              label="Invoice overdue"
              description="An invoice passes its due date."
              htmlFor="invoiceOverdue"
            >
              <SettingsSwitch
                id="invoiceOverdue"
                name="invoiceOverdue"
                defaultChecked={preferences.invoiceOverdue}
              />
            </SettingsRow>
          </SettingsCard>
        </SettingsSection>

        <SettingsSection
          title="Store"
          description="Activity from the store workspace — orders and stock."
        >
          <SettingsCard>
            <SettingsRow
              label="New order"
              description="An order is placed in the store."
              htmlFor="newOrder"
            >
              <SettingsSwitch
                id="newOrder"
                name="newOrder"
                defaultChecked={preferences.newOrder}
              />
            </SettingsRow>

            <SettingsRow
              label="Low stock"
              description="A product falls to its low-stock threshold."
              htmlFor="lowStock"
            >
              <SettingsSwitch
                id="lowStock"
                name="lowStock"
                defaultChecked={preferences.lowStock}
              />
            </SettingsRow>

            <SettingsRow
              label="Weekly digest"
              description="A Monday summary of the week ahead."
              htmlFor="weeklyDigest"
            >
              <SettingsSwitch
                id="weeklyDigest"
                name="weeklyDigest"
                defaultChecked={preferences.weeklyDigest}
              />
            </SettingsRow>
          </SettingsCard>
        </SettingsSection>
      </SettingsForm>
    </>
  );
}
