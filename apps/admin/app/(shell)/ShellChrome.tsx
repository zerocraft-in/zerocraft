"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { WorkspaceRail } from "@/components/layout/global-sidebar/rail";
import { WorkspaceTopbar } from "@/components/layout/WorkspaceTopbar";
import type { WorkspaceKey } from "@/components/layout/global-sidebar/accent";

type ShellChromeProps = {
  email: string;
  children: ReactNode;
};

export function ShellChrome({ email, children }: ShellChromeProps) {
  const pathname = usePathname();
  const onBlog =
    pathname === "/studio/blog" || pathname.startsWith("/studio/blog/");
  const workspace: WorkspaceKey = pathname.includes("/store")
    ? "store"
    : "studio";

  return (
    <MotionConfig reducedMotion="user">
      <div className="app ns">
        <WorkspaceRail workspace={workspace} email={email} />

        <main id="app-main">
          <WorkspaceTopbar workspace={workspace} />

          <div className={`zc-main${onBlog ? " zc-main--blog" : ""}`}>
            <div className="zc-shell__content">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={pathname}
                  className="zc-page-transition"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
                >
                  {children}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </main>
      </div>
    </MotionConfig>
  );
}
