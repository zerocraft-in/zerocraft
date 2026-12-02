"use client";
import { SettingsNavItem } from "./SettingsNavItem";
import {
  generalSettingsNav,
  storeSettingsNav,
  studioSettingsNav,
} from "./settings-nav";
import { useActiveWorkspace } from "../../layout/use-active-workspace";
import "./settings-sidebar.css";
import { CaretLeftIcon } from "@phosphor-icons/react";
import { HoverLabelButton } from "@/components/ui/button";
/**
 * The settings navigation.
 *
 * Account settings are always listed. Below them sits the group for the
 * workspace you are currently configuring, never the other workspace's
 * sections. Switching workspace happens in the app rail, not here.
 */
export function SettingsSidebar() {
  const { workspace } = useActiveWorkspace("studio");
  const isStudio = workspace === "studio";
  const workspaceNav = isStudio ? studioSettingsNav : storeSettingsNav;
  const workspaceName = isStudio ? "Studio" : "Store";

  return (
    <aside id="settings-sidebar" className="zc-side">
      <HoverLabelButton
        href={`/${workspace}`}
        icon={<CaretLeftIcon size={14} weight="bold" />}
        label="Settings"
        hoverLabel="Back"
        className="zc-settings-sidebar__back"
      />
      <div className="">
        <div className="zc-settings-sidebar__section">
          <p className="zc-settings-sidebar__section-label">General</p>
          <div className="zc-settings-sidebar__nav">
            {generalSettingsNav.map((item) => (
              <SettingsNavItem key={item.href} {...item} />
            ))}
          </div>
        </div>

        <div className="zc-settings-sidebar__section">
          <p className="zc-settings-sidebar__section-label">
            {workspaceName} workspace
          </p>
          <div className="zc-settings-sidebar__nav">
            {workspaceNav.map((item) => (
              <SettingsNavItem key={item.href} {...item} />
            ))}
          </div>
        </div>
      </div>

      <div>
        <p className="zc-settings-sidebar__foot">
          <strong>{workspaceName}</strong>
          <span>Asia/Kolkata</span>
        </p>
      </div>
    </aside>
  );
}
