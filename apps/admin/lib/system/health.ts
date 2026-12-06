import { getSession } from "@/lib/supabase/server";

type Check = { name: string; status: "ok" | "error" | "unknown"; detail: string; url?: string };
export type SystemHealth = { checkedAt: string; overall: "healthy" | "degraded" | "unknown"; checks: Check[] };

const timeout = (ms = 4000) => AbortSignal.timeout(ms);

async function httpCheck(name: string, url: string, headers?: HeadersInit): Promise<Check> {
  try {
    const response = await fetch(url, { headers, signal: timeout(), cache: "no-store" });
    return { name, status: response.ok ? "ok" : "error", detail: `${response.status} ${response.statusText}`, url };
  } catch (error) {
    return { name, status: "error", detail: error instanceof Error ? error.message : "request failed", url };
  }
}

async function expectedStatusCheck(name: string, url: string, expected: number, headers?: HeadersInit): Promise<Check> {
  try {
    const response = await fetch(url, { headers, signal: timeout(), cache: "no-store" });
    return {
      name,
      status: response.status === expected ? "ok" : "error",
      detail: `${response.status} ${response.statusText} (expected ${expected})`,
      url,
    };
  } catch (error) {
    return { name, status: "error", detail: error instanceof Error ? error.message : "request failed", url };
  }
}

async function githubCheck(): Promise<Check> {
  const repository = process.env.GITHUB_REPOSITORY ?? "zerocraft-in/zerocraft";
  const headers: HeadersInit = { accept: "application/vnd.github+json" };
  if (process.env.GITHUB_ACTIONS_READ_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_ACTIONS_READ_TOKEN}`;
  try {
    const response = await fetch(`https://api.github.com/repos/${repository}/actions/runs?per_page=1`, { headers, signal: timeout(), cache: "no-store" });
    if (!response.ok) return { name: "GitHub CI", status: "error", detail: `GitHub returned ${response.status}` };
    const body = (await response.json()) as { workflow_runs?: Array<{ name?: string; status?: string; conclusion?: string; head_sha?: string }> };
    const run = body.workflow_runs?.[0];
    return { name: "GitHub CI", status: run?.conclusion === "success" ? "ok" : run?.status === "in_progress" ? "unknown" : "error", detail: run ? `${run.name ?? "workflow"}: ${run.conclusion ?? run.status} (${run.head_sha?.slice(0, 7) ?? "unknown"})` : "no workflow runs" };
  } catch (error) {
    return { name: "GitHub CI", status: "error", detail: error instanceof Error ? error.message : "request failed" };
  }
}

export async function getSystemHealth(): Promise<SystemHealth> {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  const platform = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const commerce = process.env.COMMERCE_SUPABASE_URL;
  const commerceKey = process.env.COMMERCE_SUPABASE_ANON_KEY;
  const cdn = process.env.NEXT_PUBLIC_CDN_URL ?? "https://cdn.zerocraft.in";
  const worker = process.env.CLOUDFLARE_WORKER_URL ?? "https://zerocraft-public-cdn.zerocraft-studio.workers.dev";
  const checks = await Promise.all([
    githubCheck(),
    platform ? httpCheck("Supabase Platform", `${platform}/auth/v1/health`, { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "" }) : Promise.resolve({ name: "Supabase Platform", status: "unknown" as const, detail: "URL not configured" }),
    commerce ? httpCheck("Supabase Commerce", `${commerce}/auth/v1/health`, { apikey: commerceKey ?? "" }) : Promise.resolve({ name: "Supabase Commerce", status: "unknown" as const, detail: "URL not configured" }),
    httpCheck("Studio", process.env.NEXT_PUBLIC_SITE_URL?.replace("store.", "") ?? "https://zerocraft.in/"),
    httpCheck("Store", process.env.NEXT_PUBLIC_SITE_URL ?? "https://store.zerocraft.in/"),
    httpCheck("CDN", `${cdn}/fonts/inter-variable.ttf`),
    httpCheck("Public CDN Worker", `${worker}/catalog/zero-grid-poster.svg`),
    expectedStatusCheck("CDN missing-object isolation", `${cdn}/does-not-exist`, 404),
    expectedStatusCheck("Worker missing-object isolation", `${worker}/does-not-exist`, 404),
  ]);
  const failed = checks.some((check) => check.status === "error");
  const unknown = checks.some((check) => check.status === "unknown");
  return { checkedAt: new Date().toISOString(), overall: failed ? "degraded" : unknown ? "unknown" : "healthy", checks };
}
