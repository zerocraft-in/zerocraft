"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <main className="auth-root">
      <div className="auth-card">
        <div className="auth-logo" />
        <h1 className="auth-heading">Something went wrong</h1>
        <p className="auth-subheading">
          We encountered an unexpected error. You can try refreshing the page.
        </p>
        <button
          type="button"
          className="auth-continue-btn"
          onClick={() => reset()}
        >
          Try again
        </button>
      </div>
    </main>
  );
}
