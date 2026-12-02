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
  inviteStudioMemberAction,
  removeStudioMemberAction,
  updateStudioMemberRoleAction,
} from '@/lib/settings/members-actions'
import { getStudioMembers } from '@/lib/settings/data'
import { canEditSettings, getCaller } from '@/lib/settings/authorize'
import { getInitials } from '@/lib/auth/initials'
import { formatDate } from '@zerocraft/utils'

export const metadata: Metadata = { title: 'Studio · Members' }

export default async function StudioMembersSettingsPage() {
  const session = await getSession()
  if (!session) redirect('/login')

  const [members, caller] = await Promise.all([getStudioMembers(), getCaller()])
  const readOnly = !canEditSettings(caller?.role)

  return (
    <>
      <SettingsPageHeader
        title="Studio members"
        description="Who can reach the studio workspace and what they are allowed to do."
      />

      <SettingsSection
        title="Members"
        description="Studio members sign in with a one-time code sent to their email address."
      >
        <SettingsCard>
          {members.length === 0 ? (
            <p className="zc-settings-empty">No members yet.</p>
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
                      {member.id === session.id && (
                        <span className="zc-settings-member-row__you">you</span>
                      )}
                    </p>
                    <p className="zc-settings-member-row__subtitle">
                      {member.email} · joined {formatDate(member.created_at)}
                    </p>
                  </div>
                </div>

                <MemberRoleSelect
                  name="userId"
                  field={member.id}
                  id={`studio-role-${member.id}`}
                  role={member.role}
                  action={updateStudioMemberRoleAction}
                  disabled={readOnly}
                />

                {!readOnly && member.id !== session.id && (
                  <DangerAction
                    label="Remove"
                    confirmLabel="Remove"
                    confirmHint="Their account and access are deleted."
                    action={removeStudioMemberAction}
                    fields={{ userId: member.id }}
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
            <InviteMemberForm action={inviteStudioMemberAction} idPrefix="studio-invite" />
          </div>
        </SettingsSection>
      )}
    </>
  );
}
