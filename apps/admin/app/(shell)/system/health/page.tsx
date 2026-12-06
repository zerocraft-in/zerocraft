import type { Metadata } from "next";
import { getSystemHealth } from "@/lib/system/health";

export const metadata: Metadata = { title: "System Health" };
export const dynamic = "force-dynamic";

export default async function SystemHealthPage() {
  const health = await getSystemHealth();
  return (
    <div className="zc-page">
      <header>
        <h1 className="zc-page__title">System health</h1>
        <p className="zc-page__lede">Private operational checks for CI, hosting, databases and CDN.</p>
      </header>
      <section aria-label="Overall system status" className="zc-card" style={{ marginTop: 24 }}>
        <strong>{health.overall === "healthy" ? "All systems healthy" : health.overall === "degraded" ? "Some systems need attention" : "Status is incomplete"}</strong>
        <p>Checked {new Date(health.checkedAt).toLocaleString("en-IN")}</p>
      </section>
      <div className="zc-grid" style={{ marginTop: 24 }}>
        {health.checks.map((check) => (
          <article className="zc-card" key={check.name}>
            <strong>{check.name}</strong>
            <p>{check.status.toUpperCase()}</p>
            <small>{check.detail}</small>
          </article>
        ))}
      </div>
    </div>
  );
}
