"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="zc-shell-error" role="alert">
      <h1>Page unavailable</h1>
      <p>We couldn’t load this workspace page. Your session is still protected.</p>
      <button type="button" onClick={() => reset()}>
        Try again
      </button>
    </main>
  );
}
