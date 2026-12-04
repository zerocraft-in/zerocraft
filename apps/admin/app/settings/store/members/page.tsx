import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getSession } from '@zerocraft/auth-core'
import { SettingsPageHeader } from '@/components/settings/SettingsPageHeader'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { SettingsCard } from '@/components/settings/SettingsCard'
import { InviteMemberForm } from '@/components/settings/members/InviteMemberForm'
import { MemberRoleSelect } from '@/components/settings/members/MemberRoleSelect'
import { DangerAction } from '@/components/settings/DangerAction'
import {
  inviteStoreMemberAction,
  removeStoreMemberAction,
  updateStoreMemberRoleAction,
} from '@/lib/settings/members-actions'
import { getStoreMembers } from '@/lib/settings/data'
import { canEditSettings, getCaller } from '@/lib/settings/authorize'
import { getCallerStore } from '@/lib/permissions/server'
import { getInitials } from '@/lib/auth/initials'
import { formatDate } from '@zerocraft/utils'

export const metadata: Metadata = { title: 'Store · Members' }

export default async function StoreMembersSettingsPage() {
  const session = await getSession()
  if (!session) redirect('/login')

  // Tenant identity is explicit (Phase 33 A3): reads are scoped to the
  // caller's verified store and fail closed when it cannot be resolved.
  const [caller, store] = await Promise.all([getCaller(), getCallerStore()])
  const members = await getStoreMembers(store?.storeId ?? null)
  const readOnly = !canEditSettings(caller?.role)

  return (
    <>
      <SettingsPageHeader
        title="Store members"
        description="Who can reach the store workspace and what they are allowed to do."
      />

      <SettingsSection
        title="Members"
        description="Store staff are kept in the commerce database, separate from customers."
      >
        <SettingsCard>
          {members.length === 0 ? (
            <p className="zc-settings-empty">No store members yet.</p>
          ) : (
            members.map((member) => (
              <div key={member.id} className="zc-settings-member-row">
                <div className="zc-settings-member-row__info">
                  <span className="zc-settings-member-row__avatar">
                    {getInitials(member.full_name, member.email)}
                  </span>
                  <div className="zc-settings-member-row__text">
                    <p className="zc-settings-member-row__name">
                      {member.full_name || member.email}
                      {member.auth_user_id === session.id && (
                        <span className="zc-settings-member-row__you">you</span>
                      )}
                    </p>
                    <p className="zc-settings-member-row__subtitle">
                      {member.email} · joined {formatDate(member.created_at)}
                    </p>
                  </div>
                </div>

                <MemberRoleSelect
                  name="memberId"
                  field={member.id}
                  id={`store-role-${member.id}`}
                  role={member.role}
                  action={updateStoreMemberRoleAction}
                  disabled={readOnly}
                />

                {!readOnly && (
                  <DangerAction
                    label="Remove"
                    confirmLabel="Remove"
                    confirmHint="They lose access to the store. Their admin account stays."
                    action={removeStoreMemberAction}
                    fields={{ memberId: member.id }}
                  />
                )}
              </div>
            ))
          )}
        </SettingsCard>
      </SettingsSection>

      {!readOnly && (
        <SettingsSection
          title="Add a member"
          description="They receive a one-time code the first time they sign in."
        >
          <div className="zc-settings-member-form-wrap">
            <InviteMemberForm action={inviteStoreMemberAction} idPrefix="store-invite" />
          </div>
        </SettingsSection>
      )}
    </>
  );
}
