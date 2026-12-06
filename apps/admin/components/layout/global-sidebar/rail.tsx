"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Gauge, Gear } from "@phosphor-icons/react";
import { ZerocraftLogo } from "@/components/ui/ZerocraftLogo";
import { UserMenu } from "@/components/ui/UserMenu";
import { getInitials } from "@/lib/auth/initials";
import { workspaceLabels, type WorkspaceKey } from "./accent";
import { isNavItemActive, workspaceNav } from "./nav";
import { useWorkspaceSwitchTargets } from "./workspace-switch-context";
import "./sidebar.css";

const PILL_SPRING = { type: "spring", stiffness: 520, damping: 40 } as const;

/**
 * The 56px left rail.
 *
 * Top: logo mark, then the active workspace's section icons.
 * Bottom: the settings gear and the user avatar (which opens the account menu).
 */
export function WorkspaceRail({
  workspace,
  email,
}: {
  workspace: WorkspaceKey;
  email: string;
}) {
  const pathname = usePathname();
  const items = workspaceNav[workspace] ?? [];
  const switchTargets = useWorkspaceSwitchTargets();
  const label = workspaceLabels[workspace] ?? "Workspace";
  const initials = getInitials(undefined, email);

  const otherWorkspace: WorkspaceKey =
    workspace === "studio" ? "store" : "studio";

  const accountItems = [
    {
      label: `${workspaceLabels[workspace]} settings`,
      href: `/settings/${workspace}/general`, // ← workspace-specific
    },
    {
      label: `Switch to ${workspaceLabels[otherWorkspace]}`,
      href: switchTargets[otherWorkspace],
    },
    {
      label: "Sign out",
      href: "/login",
      danger: true,
    },
  ];

  return (
    <aside id="global-sidebar" className="zc-rail">
      <Link
        href="/"
        className="zc-rail__brand"
        data-label="All workspaces"
        aria-label="Zerocraft — all workspaces"
      >
        <ZerocraftLogo size={20} />
      </Link>

      <div className="zc-rail__divider" />

      <nav aria-label={`${label} sections`} className="zc-rail__nav">
        {items.map((item) => {
          const NavIcon = item.icon;
          const active = isNavItemActive(pathname, item);

          return (
            <Link
              key={item.href}
              href={item.href}
              className="zc-rail__item"
              data-label={item.label}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
            >
              {active && (
                <motion.span
                  layoutId="zc-rail-nav-pill"
                  className="zc-rail__pill"
                  transition={PILL_SPRING}
                />
              )}
              <span className="zc-rail__icon">
                <NavIcon size={18} weight={active ? "fill" : "regular"} />
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="zc-rail__bottom">
        <Link
          href="/system/health"
          className="zc-rail__gear"
          aria-label="System health"
          data-label="System health"
        >
          <Gauge size={18} weight="regular" />
        </Link>
        <Link
          href={`/settings/${workspace}/general`}
          className="zc-rail__gear"
          aria-label="Settings"
          data-label="Settings"
        >
          <Gear size={18} weight="regular" />
        </Link>
        <UserMenu
          email={email}
          initials={initials}
          items={accountItems}
          showThemeToggle={false}
          showSettings={false}
          showSignOut={false}
          side="top"
          align="start"
          sideOffset={12}
          className="zc-rail__user-menu"
        />
      </div>
    </aside>
  );
}
