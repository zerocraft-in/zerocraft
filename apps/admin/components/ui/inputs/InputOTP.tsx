"use client";

import {
  createContext,
  forwardRef,
  useContext,
  useId,
  useMemo,
  useState,
  type FocusEvent,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { cx, useControllableState, useInvalidShake } from "./internal";
import "./tokens.css";
import "./input-otp.css";

/** Ready-made patterns for the `pattern` prop. They are tested one character at a time. */
export const REGEXP_ONLY_DIGITS = "^[0-9]*$";
export const REGEXP_ONLY_CHARS = "^[a-zA-Z]*$";
export const REGEXP_ONLY_DIGITS_AND_CHARS = "^[a-zA-Z0-9]*$";

type OTPContextValue = {
  value: string;
  maxLength: number;
  focused: boolean;
  disabled: boolean;
  layoutId: string;
};
const OTPContext = createContext<OTPContextValue | null>(null);

function useOTP() {
  const ctx = useContext(OTPContext);
  if (!ctx) throw new Error("InputOTPSlot must be used inside <InputOTP>.");
  return ctx;
}

export type InputOTPProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "value" | "defaultValue" | "onChange" | "maxLength" | "pattern" | "children"
> & {
  /** How many characters the code has. */
  maxLength: number;
  /** Controlled value. */
  value?: string;
  /** Initial value when uncontrolled. */
  defaultValue?: string;
  /** Called with the new code on every change. */
  onChange?: (value: string) => void;
  /** Called once when the code reaches `maxLength`. */
  onComplete?: (value: string) => void;
  /** A regex source tested against each character. @default digits only */
  pattern?: string;
  /** Marks the code invalid: red slots, aria-invalid, and a small shake. */
  invalid?: boolean;
  /** Where the slots sit in the row. @default "start" */
  align?: "start" | "center" | "end";
  /** Class for the outer row. */
  containerClassName?: string;
  /** InputOTPGroup, InputOTPSlot and InputOTPSeparator. */
  children: ReactNode;
};

/**
 * One-time code input.
 *
 * A single invisible input receives typing, paste and autofill, so the code
 * works with SMS autofill and password managers. The slots only display it.
 */
export const InputOTP = forwardRef<HTMLInputElement, InputOTPProps>(function InputOTP(
  {
    maxLength,
    value,
    defaultValue = "",
    onChange,
    onComplete,
    pattern = REGEXP_ONLY_DIGITS,
    invalid,
    disabled,
    align = "start",
    className,
    containerClassName,
    children,
    onFocus,
    onBlur,
    inputMode,
    ...rest
  },
  ref,
) {
  const [current, setCurrent] = useControllableState<string>({ value, defaultValue, onChange });
  const [focused, setFocused] = useState(false);
  const regex = useMemo(() => new RegExp(pattern), [pattern]);
  const setField = useInvalidShake<HTMLDivElement>(invalid);
  const layoutId = useId();

  function sanitize(raw: string) {
    return [...raw].filter((ch) => regex.test(ch)).join("").slice(0, maxLength);
  }

  function moveCaretToEnd(el: HTMLInputElement) {
    const end = el.value.length;
    if (el.selectionStart !== end || el.selectionEnd !== end) el.setSelectionRange(end, end);
  }

  const context = useMemo<OTPContextValue>(
    () => ({ value: current, maxLength, focused, disabled: Boolean(disabled), layoutId }),
    [current, maxLength, focused, disabled, layoutId],
  );

  return (
    <OTPContext.Provider value={context}>
      <div
        data-slot="input-otp"
        data-align={align}
        data-invalid={invalid ? "true" : undefined}
        data-disabled={disabled ? "true" : undefined}
        className={cx("zc-ui-otp", containerClassName)}
      >
        <div ref={setField} className="zc-ui-otp__field">
          {children}
          <input
            ref={ref}
            data-slot="input-otp-control"
            className={cx("zc-ui-otp__input", className)}
            value={current}
            disabled={disabled}
            autoComplete="one-time-code"
            inputMode={inputMode ?? (pattern === REGEXP_ONLY_DIGITS ? "numeric" : "text")}
            aria-label={rest["aria-label"] ?? "One-time code"}
            aria-invalid={invalid || undefined}
            onChange={(event) => {
              const next = sanitize(event.target.value);
              setCurrent(next);
              if (next.length === maxLength && current.length < maxLength) onComplete?.(next);
            }}
            onFocus={(event: FocusEvent<HTMLInputElement>) => {
              setFocused(true);
              moveCaretToEnd(event.currentTarget);
              onFocus?.(event);
            }}
            onBlur={(event: FocusEvent<HTMLInputElement>) => {
              setFocused(false);
              onBlur?.(event);
            }}
            // The code is edited from the end only, so the caret never leaves it.
            onSelect={(event) => moveCaretToEnd(event.currentTarget)}
            {...rest}
          />
        </div>
      </div>
    </OTPContext.Provider>
  );
});

export const InputOTPGroup = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function InputOTPGroup({ className, ...props }, ref) {
    return (
      <div
        ref={ref}
        data-slot="input-otp-group"
        className={cx("zc-ui-otp__group", className)}
        {...props}
      />
    );
  },
);

export type InputOTPSlotProps = HTMLAttributes<HTMLDivElement> & {
  /** Which character of the code this slot shows, starting at 0. */
  index: number;
};

export const InputOTPSlot = forwardRef<HTMLDivElement, InputOTPSlotProps>(function InputOTPSlot(
  { index, className, ...props },
  ref,
) {
  const { value, maxLength, focused, disabled, layoutId } = useOTP();
  const reduce = useReducedMotion();
  const char = value[index] ?? "";
  const active = focused && !disabled && index === Math.min(value.length, maxLength - 1);

  return (
    <div
      ref={ref}
      data-slot="input-otp-slot"
      data-active={active ? "true" : undefined}
      data-filled={char ? "true" : undefined}
      className={cx("zc-ui-otp__slot", className)}
      {...props}
    >
      <AnimatePresence initial={false}>
        {char ? (
          <motion.span
            key={char}
            className="zc-ui-otp__char"
            initial={reduce ? false : { opacity: 0, scale: 0.6, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, scale: 0.6 }}
            transition={{ type: "spring", stiffness: 520, damping: 30 }}
          >
            {char}
          </motion.span>
        ) : null}
      </AnimatePresence>

      {active && !char ? <span className="zc-ui-otp__caret" aria-hidden="true" /> : null}

      {active ? (
        <motion.span
          layoutId={layoutId}
          className="zc-ui-otp__ring"
          style={{ borderRadius: 7 }}
          transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 40 }}
          aria-hidden="true"
        />
      ) : null}
    </div>
  );
});

export const InputOTPSeparator = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function InputOTPSeparator({ className, ...props }, ref) {
    return (
      <div
        ref={ref}
        role="separator"
        data-slot="input-otp-separator"
        className={cx("zc-ui-otp__sep", className)}
        {...props}
      >
        <span />
      </div>
    );
  },
);
