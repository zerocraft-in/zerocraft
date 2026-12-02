"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { CaretDown } from "@phosphor-icons/react";
import { Dropdown, DropdownItem, DropdownSeparator } from "./dropdown";
import type { DropdownAlign, DropdownSide } from "./dropdown";
import { signOut } from "../../lib/auth/actions";
import { getInitials } from "../../lib/auth/initials";
import { useTheme } from "../theme/ThemeProvider";

export type UserMenuItem = {
  label: string;
  href?: string;
  shortcut?: string;
  onSelect?: () => void;
  danger?: boolean;
  closeOnSelect?: boolean;
  type?: "button" | "submit";
};

export type UserMenuProps = {
  /** Signed-in user's email, shown in the account block. */
  email: string;
  /** Override the initials shown in the avatar. Defaults to getInitials(null, email). */
  initials?: string;
  /** Custom menu items rendered between settings and sign out. */
  items?: UserMenuItem[];
  /** Whether to show the day/night theme toggle. @default true */
  showThemeToggle?: boolean;
  /** Whether to show the settings item. @default true */
  showSettings?: boolean;
  /** Whether to show the sign out item. @default true */
  showSignOut?: boolean;
  /** Custom sign-out handler. Defaults to the app's signOut action. */
  onSignOut?: () => void;
  /** Custom settings handler. Defaults to navigating to /settings. */
  onSettings?: () => void;
  /** Accessible label for the trigger button. @default "Account menu" */
  triggerLabel?: string;
  /** Extra tailwind classes on the root. */
  className?: string;
  side?: DropdownSide; // ← add
  align?: DropdownAlign; // ← add
  sideOffset?: number; // ← add
};

function isTypingTarget(el: EventTarget | null) {
  const t = el as HTMLElement | null;
  if (!t) return false;
  return t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
}

export function UserMenu({
  email,
  initials: initialsProp,
  items,
  showThemeToggle = true,
  showSettings = true,
  showSignOut = true,
  onSignOut,
  onSettings,
  triggerLabel = "Account menu",
  className,
  side, // ← add
  align, // ← add
  sideOffset, // ← add
}: UserMenuProps) {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const initials = initialsProp ?? getInitials(null, email);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      if (
        e.altKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.shiftKey &&
        e.code === "KeyN"
      ) {
        e.preventDefault();
        toggleTheme();
      } else if (
        e.shiftKey &&
        !e.altKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        e.code === "Comma"
      ) {
        e.preventDefault();
        if (onSettings) onSettings();
        else router.push("/settings");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleTheme, router, onSettings]);

  return (
    <div className={className}>
      <Dropdown
        align={align ?? "start"}
        side={side ?? "bottom"}
        sideOffset={sideOffset ?? 8}
        width={272}
        label="Account"
        trigger={({ open, props }) => (
          <button
            className="zc-user__trigger"
            aria-label={triggerLabel}
            {...props}
          >
            <span className="zc-avatar">{initials}</span>
            <motion.span
              className="zc-user__caret"
              animate={{ rotate: open ? 180 : 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              <CaretDown size={12} weight="bold" aria-hidden="true" />
            </motion.span>
          </button>
        )}
      >
        <div className="zc-user__account">
          <span className="zc-avatar zc-avatar--lg">{initials}</span>
          <div className="zc-user__account-text">
            <span className="zc-user__label">Signed in as</span>
            <span className="zc-user__email" title={email}>
              {email}
            </span>
          </div>
        </div>

        <DropdownSeparator />

        {showThemeToggle && (
          <DropdownItem
            shortcut="Alt+N"
            closeOnSelect={false}
            onSelect={toggleTheme}
          >
            {isDark ? "Day mode" : "Night mode"}
          </DropdownItem>
        )}

        {showSettings && (
          <DropdownItem
            href="/settings"
            shortcut="Shift+,"
            onSelect={() => {
              if (onSettings) onSettings();
              else router.push("/settings");
            }}
          >
            Settings
          </DropdownItem>
        )}

        {items && items.length > 0 && <DropdownSeparator />}

        {items?.map((item, index) => {
          const isLink = !!item.href;
          return (
            <DropdownItem
              key={item.href ?? index}
              href={item.href}
              shortcut={item.shortcut}
              onSelect={item.onSelect}
              danger={item.danger}
              closeOnSelect={item.closeOnSelect}
              {...(!isLink && { type: item.type })}
            >
              {item.label}
            </DropdownItem>
          );
        })}

        {showSignOut && (
          <form action={signOut}>
            <DropdownItem
              type="submit"
              danger
              closeOnSelect={false}
              onSelect={onSignOut}
            >
              Sign out
            </DropdownItem>
          </form>
        )}
      </Dropdown>
    </div>
  );
}
