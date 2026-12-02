"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Icon } from "@phosphor-icons/react";

export type SettingsNavItemProps = {
  href: string;
  label: string;
  icon: Icon;
};

/**
 * One row in the settings sidebar.
 *
 * The active row is the one whose route matches the current path. The root
 * account page (/settings) matches exactly, so it does not light up on every
 * settings page.
 */
export function SettingsNavItem({ href, label, icon: IconComponent }: SettingsNavItemProps) {
  const pathname = usePathname();
  const active =
    href === "/settings" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`zc-settings-nav-item ${active ? "zc-settings-nav-item--active" : ""}`}
    >
      <IconComponent size={14} weight="regular" aria-hidden="true" />
      <span>{label}</span>
    </Link>
  );
}
