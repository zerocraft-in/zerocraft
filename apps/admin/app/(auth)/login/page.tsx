"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, type Transition } from "framer-motion";
import { signInWithEmail, verifyOtp } from "@/lib/auth/actions";
import { ZerocraftLogo } from "@/components/ui/ZerocraftLogo";

type Step = "email" | "magic_link_sent" | "otp";
const OTP_LENGTH = 6;

function GoogleIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}

const variants = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
};
const trans = {
  duration: 0.18,
  ease: [0.4, 0, 0.2, 1],
} as unknown as Transition;
const logoA = {
  initial: { opacity: 0, scale: 0.85 },
  animate: { opacity: 1, scale: 1 },
  transition: { delay: 0.04, duration: 0.18 },
};

export default function LoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);
  const formRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    if (step !== "otp") return;
    if (otp.some((d) => d !== "")) return; // Already started typing
    const i = otp.findIndex((d) => d === "");
    otpRefs.current[i !== -1 ? i : OTP_LENGTH - 1]?.focus();
  }, [step, otp]);

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    setError(null);
    setPending(true);
    const res = await signInWithEmail(email);
    setPending(false);
    if (res.type === "error") {
      setError(res.error ?? "Something went wrong.");
      return;
    }
    setStep(res.type === "magic_link" ? "magic_link_sent" : "otp");
  }

  async function handleOtpSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    setError(null);
    const token = otp.join("");
    if (token.length !== OTP_LENGTH) {
      setError("Enter the full 6-digit code.");
      return;
    }
    setPending(true);
    const res = await verifyOtp(email, token);
    setPending(false);
    if (res.error || !res.user) {
      setError(res.error ?? "That code did not work. Try again.");
      setOtp(Array(OTP_LENGTH).fill(""));
      otpRefs.current[0]?.focus();
      return;
    }
    router.push("/");
  }

  async function handleResend() {
    if (pending) return;
    setError(null);
    setPending(true);
    await signInWithEmail(email);
    setPending(false);
  }

  function handleOtpChange(i: number, value: string) {
    const digits = value.replace(/\D/g, "");
    if (digits.length > 1) {
      const next = Array(OTP_LENGTH).fill("");
      digits
        .slice(0, OTP_LENGTH)
        .split("")
        .forEach((d, j) => {
          next[j] = d;
        });
      setOtp(next);
      setError(null);
      const fi = Math.min(digits.length, OTP_LENGTH - 1);
      otpRefs.current[fi]?.focus();
      if (digits.length >= OTP_LENGTH)
        setTimeout(() => formRef.current?.requestSubmit(), 60);
      return;
    }
    setOtp((cur) => {
      const n = [...cur];
      n[i] = digits;
      return n;
    });
    setError(null);
    if (digits) {
      if (i === OTP_LENGTH - 1)
        setTimeout(() => formRef.current?.requestSubmit(), 60);
      else otpRefs.current[i + 1]?.focus();
    }
  }

  function handleOtpKey(i: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !otp[i] && i > 0)
      otpRefs.current[i - 1]?.focus();
    if (e.key === "ArrowLeft" && i > 0) {
      e.preventDefault();
      otpRefs.current[i - 1]?.focus();
    }
    if (e.key === "ArrowRight" && i < OTP_LENGTH - 1) {
      e.preventDefault();
      otpRefs.current[i + 1]?.focus();
    }
  }

  function goBack() {
    setError(null);
    setOtp(Array(OTP_LENGTH).fill(""));
    setStep("email");
  }

  return (
    <main className="auth-root">
      <AnimatePresence mode="wait" initial={false}>
        {step === "email" && (
          <motion.div
            key="email"
            className="auth-card"
            variants={variants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={trans}
          >
            <motion.div className="auth-logo" {...logoA}>
              <ZerocraftLogo size={26} />
            </motion.div>

            <h1 className="auth-heading">Welcome to Zerocraft</h1>

            <p className="auth-subheading">Design tool for teams</p>

            <button
              type="button"
              className="auth-google-btn"
              onClick={() => alert("Coming soon!")}
            >
              <GoogleIcon />
              Continue with Google
            </button>

            <div className="auth-divider">
              <div className="auth-divider-line" />
              <span className="auth-divider-text">or</span>
              <div className="auth-divider-line" />
            </div>

            <form className="auth-form" onSubmit={handleEmailSubmit}>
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

              <AnimatePresence>
                {error && (
                  <motion.p
                    id="email-error"
                    className="auth-error"
                    role="alert"
                    initial={{ opacity: 0, y: -4, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.14 }}
                  >
                    {error}
                  </motion.p>
                )}
              </AnimatePresence>

              <button type="submit" className="auth-continue-btn" disabled={pending}>
                {pending ? "Sending…" : "Continue"}
              </button>
            </form>
          </motion.div>
        )}

        {step === "magic_link_sent" && (
          <motion.div
            key="magic"
            className="auth-card"
            variants={variants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={trans}
          >
            <motion.div className="auth-logo" {...logoA}>
              <ZerocraftLogo size={26} />
            </motion.div>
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
                className="auth-ghost-btn"
                onClick={handleResend}
                disabled={pending}
              >
                {pending ? "Sending…" : "Resend link"}
              </button>
            </div>
            <div className="auth-back-row">
              <button type="button" className="auth-link-btn" onClick={goBack}>
                ← Use different email
              </button>
            </div>
          </motion.div>
        )}

        {step === "otp" && (
          <motion.div
            key="otp"
            className="auth-card"
            variants={variants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={trans}
          >
            <motion.div className="auth-logo" {...logoA}>
              <ZerocraftLogo size={26} />
            </motion.div>
            <h1 className="auth-heading">Enter your code</h1>
            <p className="auth-subheading">
              Sent to{" "}
              <strong style={{ color: "var(--text)", fontWeight: 600 }}>
                {email}
              </strong>
            </p>
            <form ref={formRef} onSubmit={handleOtpSubmit} style={{ width: "100%" }}>
              <div className="auth-otp-row">
                {otp.map((digit, i) => (
                  <motion.input
                    key={i}
                    ref={(el) => {
                      otpRefs.current[i] = el;
                    }}
                    className="auth-otp-box"
                    type="text"
                    inputMode="numeric"
                    autoComplete={i === 0 ? "one-time-code" : "off"}
                    maxLength={6}
                    value={digit}
                    placeholder="·"
                    onChange={(e) => handleOtpChange(i, e.target.value)}
                    onKeyDown={(e) => handleOtpKey(i, e)}
                    onFocus={(e) => e.target.select()}
                    aria-label={`Digit ${i + 1} of ${OTP_LENGTH}`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03, duration: 0.16 }}
                  />
                ))}
              </div>
              <AnimatePresence>
                {error && (
                  <motion.p
                    className="auth-error"
                    role="alert"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.14 }}
                    style={{ marginBottom: 10 }}
                  >
                    {error}
                  </motion.p>
                )}
              </AnimatePresence>
              <div className="auth-otp-actions">
                <button
                  type="button"
                  className="auth-link-btn"
                  onClick={handleResend}
                  disabled={pending}
                >
                  {pending ? "Sending…" : "Resend code"}
                </button>
                <button type="button" className="auth-link-btn" onClick={goBack}>
                  ← Back
                </button>
              </div>
              <button
                type="submit"
                aria-hidden="true"
                style={{ display: "none" }}
                tabIndex={-1}
              />
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
