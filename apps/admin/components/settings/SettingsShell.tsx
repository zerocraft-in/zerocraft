"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft } from "@phosphor-icons/react";
import { WorkspaceFrame } from "../layout/WorkspaceFrame";
import { SettingsSidebar } from "@/components/layout/settings-sidebar/SettingsSidebar";
import { WorkspaceSwitchProvider } from "../layout/global-sidebar/workspace-switch-context";
import { useActiveWorkspace } from "../layout/use-active-workspace";
import { useSmoothScroll } from "../layout/use-smooth-scroll";
import { SettingsMotion } from "./SettingsMotion";

/**
 * The settings shell.
 *
 * Reuses the app chrome (rail + topbar) and adds the settings sidebar on the
 * left. Settings content is rendered in a narrow centered column with an
 * "All settings" back link above it. The sidebar only appears on /settings/*,
 * which is the only place SettingsShell is used.
 */
export function SettingsShell({
  email,
  children,
}: {
  email: string;
  children: React.ReactNode;
}) {
  const { workspace } = useActiveWorkspace("studio");
  const pathname = usePathname();
  const showBack = pathname !== "/settings";

  // The settings canvas is the only scrolling surface; the topbar stays put.
  useSmoothScroll(".app[data-sidebar] .zc-workspace-frame__main");

  return (
    <WorkspaceSwitchProvider
      targets={{
        studio: "/settings/studio/general",
        store: "/settings/store/general",
      }}
    >
      <WorkspaceFrame
        workspace={workspace}
        email={email}
        aside={<SettingsSidebar />}
      >
        <div className="zc-settings-content">
          {showBack && (
            <Link
              href="/settings"
              className="zc-settings-back"
              aria-label="All settings"
            >
              <ArrowLeft size={12} aria-hidden="true" />
              All settings
            </Link>
          )}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={pathname}
              className="zc-page-transition"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <SettingsMotion />
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </WorkspaceFrame>
    </WorkspaceSwitchProvider>
  );
}
