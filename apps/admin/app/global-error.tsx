"use client";

import { usePathname } from "next/navigation";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  const pathname = usePathname();

  return (
    <html>
      <body className="auth-root">
        <div className="auth-card">
          <h1 className="auth-heading">A critical error occurred</h1>
          <p className="auth-subheading">
            {error.message ?? 'An unexpected error occurred.'}
          </p>
          <button
            type="button"
            className="auth-continue-btn"
            onClick={() => reset()}
          >
            Try again
          </button>
          <p className="auth-subheading">Path: {pathname}</p>
        </div>
      </body>
    </html>
  );
}
