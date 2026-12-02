import type { Icon } from "@phosphor-icons/react";
import {
  ClipboardText,
  Gear,
  Lifebuoy,
  Package,
  PenNib,
  Receipt,
  ShoppingBag,
  Stack,
  Storefront,
  UserCircle,
  Users,
  UsersThree,
  SquaresFour,
} from "@phosphor-icons/react";
import type { WorkspaceKey } from "./accent";

/**
 * Shared workspace navigation.
 *
 * Client-only module — it references Phosphor's context-aware icon components,
 * so it must never be imported from a Server Component.
 */
export type WorkspaceNavItem = {
  label: string;
  href: string;
  icon: Icon;
  /** `exact` keeps a parent route from staying active on all its children. */
  match: "exact" | "prefix";
  /** Extra path prefixes that should also mark this item active. */
  activePrefixes?: string[];
};

export const workspaceNav: Record<WorkspaceKey, WorkspaceNavItem[]> = {
  studio: [
    { label: "Overview", href: "/studio/dashboard", icon: SquaresFour, match: "exact" },
    {
      label: "Clients",
      href: "/studio/clients",
      icon: UsersThree,
      match: "prefix",
    },
    { label: "Blog", href: "/studio/blog", icon: PenNib, match: "prefix" },
    {
      label: "Support",
      href: "/studio/support",
      icon: Lifebuoy,
      match: "prefix",
    },
    {
      label: "Templates",
      href: "/studio/templates",
      icon: Stack,
      match: "prefix",
    },
    {
      label: "Invoices",
      href: "/studio/invoices",
      icon: Receipt,
      match: "prefix",
    },
    { label: "Team", href: "/studio/team", icon: UserCircle, match: "prefix" },
  ],
  store: [
    { label: "Overview", href: "/store/dashboard", icon: Storefront, match: "exact" },
    {
      label: "Products",
      href: "/store/products",
      icon: ShoppingBag,
      match: "prefix",
    },
    {
      label: "Orders",
      href: "/store/orders",
      icon: ClipboardText,
      match: "prefix",
    },
    {
      label: "Inventory",
      href: "/store/inventory",
      icon: Package,
      match: "prefix",
    },
    {
      label: "Customers",
      href: "/store/customers",
      icon: Users,
      match: "prefix",
    },
  ],
};

export function isNavItemActive(pathname: string, item: WorkspaceNavItem) {
  if (
    item.activePrefixes?.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    )
  ) {
    return true;
  }
  if (item.match === "exact") return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

/** The nav item that matches the current path, for the topbar breadcrumb. */
export function findActiveNavItem(
  pathname: string,
  items?: WorkspaceNavItem[],
) {
  if (!items) return undefined;
  return items.find((item) => isNavItemActive(pathname, item));
}
