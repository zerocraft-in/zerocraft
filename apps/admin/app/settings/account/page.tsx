import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@zerocraft/auth-core";
import Link from "next/link";
import { CaretRight, Lock } from "@phosphor-icons/react/ssr";
import { SettingsPageHeader } from "@/components/settings/SettingsPageHeader";
import { SettingsSection } from "@/components/settings/SettingsSection";
import { SettingsCard } from "@/components/settings/SettingsCard";
import { SettingsRow } from "@/components/settings/SettingsRow";
import { SettingsField } from "@/components/settings/SettingsField";
import { SettingsForm } from "@/components/settings/SettingsForm";
import { SettingsDangerZone } from "@/components/settings/SettingsDangerZone";
import { AvatarUploader } from "@/components/settings/account/AvatarUploader";
import { EmailCard } from "@/components/settings/account/EmailCard";
import { SessionsPanel } from "@/components/settings/account/SessionsPanel";
import {
  deleteAccountAction,
  updateProfileAction,
} from "@/lib/settings/account-actions";
import { getCurrentProfile } from "@/lib/settings/data";
import { getUserSessions } from "@/lib/settings/sessions";
import { getInitials } from "@/lib/auth/initials";

export const metadata: Metadata = { title: "Account" };

export default async function AccountSettingsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const email = session.email ?? "";
  const verified = Boolean(session.email_confirmed_at);

  const [profile, sessions] = await Promise.all([
    getCurrentProfile(session.id).catch(() => null),
    getUserSessions().catch(() => []),
  ]);

  const fullName = profile?.full_name ?? "";
  const [firstName, ...rest] = fullName.split(" ").filter(Boolean);
  const lastName = rest.join(" ");
  const initials = getInitials(fullName, email);

  const current = sessions.find((item) => item.is_current);
  const others = sessions.filter((item) => !item.is_current).length;

  return (
    <>
      <SettingsPageHeader
        title="Account"
        description="Your personal details, sign-in methods and active sessions. These settings apply everywhere in Zerocraft."
      />

      <SettingsSection
        title="Profile"
        description="How your name and picture appear to the rest of the team."
      >
        <SettingsCard>
          <SettingsRow
            label="Avatar"
            description="A square image, at most 2 MB."
          >
            <AvatarUploader
              avatarUrl={profile?.avatar_url ?? null}
              initials={initials}
              email={email}
            />
          </SettingsRow>
        </SettingsCard>

        <SettingsForm
          action={updateProfileAction}
          id="profile-form"
          label="Profile"
        >
          <SettingsCard>
            <SettingsRow label="First name" htmlFor="first-name">
              <SettingsField
                id="first-name"
                name="firstName"
                defaultValue={firstName}
                autoComplete="given-name"
              />
            </SettingsRow>
            <SettingsRow label="Last name" htmlFor="last-name">
              <SettingsField
                id="last-name"
                name="lastName"
                defaultValue={lastName}
                autoComplete="family-name"
              />
            </SettingsRow>
          </SettingsCard>
        </SettingsForm>
      </SettingsSection>

      <SettingsSection
        title="Account"
        description="The address you sign in with and the verification state of your account."
      >
        <EmailCard email={email} verified={verified} />
      </SettingsSection>

      <SettingsSection
        title="Security"
        description="Your password and the second factor protecting your account."
      >
        <SettingsCard>
          <SettingsRow
            label="Password"
            description="Sign in with an email code, or set a password to keep your sessions alive."
          >
            <Link href="/settings/security" className="zc-settings-link">
              <Lock size={15} aria-hidden="true" />
              Manage security
              <CaretRight
                size={13}
                className="zc-settings-link__arrow"
                aria-hidden="true"
              />
            </Link>
          </SettingsRow>
        </SettingsCard>
      </SettingsSection>

      <SettingsSection
        title="Sessions"
        description="Every device currently signed in to your account."
      >
        <SettingsCard>
          <SettingsRow
            label="Active sessions"
            description={
              current
                ? `${sessions.length} device${sessions.length === 1 ? "" : "s"} signed in · ${others} other${others === 1 ? "" : "s"}.`
                : "No active session was found."
            }
          >
            <Link href="/settings/sessions" className="zc-settings-link">
              Review sessions
              <CaretRight
                size={13}
                className="zc-settings-link__arrow"
                aria-hidden="true"
              />
            </Link>
          </SettingsRow>
        </SettingsCard>

        <SessionsPanel sessions={sessions.slice(0, 3)} />
      </SettingsSection>

      <SettingsSection
        title="Danger zone"
        description="Deleting your account removes your profile and ends every session."
      >
        <SettingsDangerZone
          title="Delete account"
          description="Your account, profile and store membership are removed. This cannot be undone."
          actionLabel="Delete account"
          confirmPhrase={email}
          confirmHint={`Type ${email} to confirm. Your profile and every session are removed permanently.`}
          action={deleteAccountAction}
        />
      </SettingsSection>
    </>
  );
}
