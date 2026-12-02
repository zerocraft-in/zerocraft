import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import { ShellChrome } from "./ShellChrome";

/**
 * Consolidated shell layout for both Studio and Store workspaces.
 *
 * Server component: fetches the session and passes `email` down.
 * The client chrome (`ShellChrome`) reads the current path to determine the
 * active workspace and renders rail + topbar.
 */
export default async function ShellLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const email = session.email ?? "";

  return <ShellChrome email={email}>{children}</ShellChrome>;
}
