import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { WorkspaceRail } from "./global-sidebar/rail";
import { WorkspaceTopbar } from "./WorkspaceTopbar";
import type { WorkspaceKey } from "./global-sidebar/accent";

/**
 * The shared app chrome: a 56px icon rail, a 56px top bar and a paper canvas.
 *
 * `WorkspaceShell` uses it for the Studio and Store workspaces; `SettingsShell`
 * uses it with a settings sidebar in the `aside` slot. There is only ever one
 * chrome on screen — settings do not introduce a second shell.
 *
 * When `aside` is given (settings pages only) a 184px settings sidebar sits
 * between the rail and the content, selected via `data-sidebar`.
 */
export function WorkspaceFrame({
  workspace,
  email,
  aside,
  className,
  children,
}: {
  workspace: WorkspaceKey;
  email: string;
  aside?: ReactNode;
  /** Extra classes on the frame root, e.g. the settings CRT skin. */
  className?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const onBlog = pathname === "/blog" || pathname.startsWith("/blog/");

  return (
    <div
      className={`app${className ? ` ${className}` : ""}`}
      data-sidebar={aside ? "true" : undefined}
    >
      <WorkspaceRail workspace={workspace} email={email} />

      {aside ? <>{aside}</> : null}

      <main
        id="app-main"
        className={`zc-main${onBlog ? " zc-main--blog" : ""}`}
      >
        <WorkspaceTopbar workspace={workspace} />

        <div className="zc-workspace-frame__main">
          <div className="zc-workspace-frame__content">{children}</div>
        </div>
      </main>
    </div>
  );
}
