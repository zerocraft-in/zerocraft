"use client";

import { useState } from "react";
import { signInWithEmail } from "@/lib/auth/actions";
import { ZerocraftLogo } from "@/components/ui/ZerocraftLogo";
import { useRouter } from "next/navigation";

export default function ForgotPasswordForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (pending) return;
    const address = email.trim();
    if (!address || !address.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    setPending(true);
    const res = await signInWithEmail(address);
    setPending(false);
    if (res.type === "error") {
      setError(res.error ?? "Something went wrong.");
      return;
    }
    setSent(true);
  }

  return (
    <main className="auth-root">
      <div className="auth-card">
        <div className="auth-logo">
          <ZerocraftLogo size={26} />
        </div>

        {!sent ? (
          <>
            <h1 className="auth-heading">Reset your password</h1>
            <p className="auth-subheading">
              We will send you a magic link to sign in.
            </p>

            <form className="auth-form" onSubmit={handleSubmit}>
              <input
                className={`auth-input${error ? " auth-input--error" : ""}`}
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                autoFocus
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError(null);
                }}
                placeholder="Enter your work email…"
                disabled={pending}
                aria-invalid={!!error}
                aria-describedby={error ? "email-error" : undefined}
              />

              {error && (
                <p id="email-error" className="auth-error" role="alert">
                  {error}
                </p>
              )}

              <button type="submit" className="auth-continue-btn" disabled={pending}>
                {pending ? "Sending…" : "Send reset link"}
              </button>
            </form>

            <div className="auth-back-row">
              <button
                type="button"
                className="auth-link-btn"
                onClick={() => router.push("/login")}
              >
                ← Back to sign in
              </button>
            </div>
          </>
        ) : (
          <>
            <h1 className="auth-heading">Check your email</h1>
            <p className="auth-subheading">
              We sent a magic link to{" "}
              <strong style={{ color: "var(--text)", fontWeight: 600 }}>
                {email}
              </strong>
            </p>
            <div className="auth-actions-stack">
              <a
                href="https://mail.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="auth-primary-btn"
              >
                Open Gmail
              </a>
              <button
                type="button"
                className="auth-link-btn"
                onClick={() => router.push("/login")}
              >
                Back to sign in
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
