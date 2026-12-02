export default function Loading() {
  return (
    <main className="zc-shell-loading" aria-busy="true" aria-live="polite">
      <div className="zc-shell-loading__bar" />
      <p role="status">Loading workspace…</p>
    </main>
  );
}
