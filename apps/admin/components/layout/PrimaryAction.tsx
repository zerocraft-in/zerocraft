'use client';

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";

type PrimaryActionProps = {
  workspace: "studio" | "store";
  children: ReactNode;
};

export function PrimaryAction({ workspace, children }: PrimaryActionProps) {
  const router = useRouter();

  const hrefs: Record<string, string> = {
    studio: "/studio/clients",
    store: "/store/products",
  };

  return (
    <button
      type="button"
      className="zc-layout-primary-action"
      onClick={() => router.push(hrefs[workspace])}
    >
      {children}
    </button>
  );
}
