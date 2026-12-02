"use client";

import { forwardRef, type InputHTMLAttributes } from "react";
import { cx, useInvalidShake } from "./internal";
import "./tokens.css";
import "./input.css";

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  /** Marks the field as invalid: red border, aria-invalid, and a small shake. */
  invalid?: boolean;
  /** Text alignment inside the field. */
  align?: "start" | "center" | "end";
  /** Called with the new string value. Handy for controlled inputs. */
  onValueChange?: (value: string) => void;
};

/**
 * Text input.
 *
 * Controlled: pass `value` and `onValueChange` (or `onChange`).
 * Uncontrolled: pass `defaultValue` and read it through `ref`.
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, invalid, align = "start", onChange, onValueChange, ...props },
  ref,
) {
  const setRef = useInvalidShake<HTMLInputElement>(invalid, ref);

  return (
    <input
      ref={setRef}
      data-slot="input"
      data-align={align}
      data-invalid={invalid ? "true" : undefined}
      aria-invalid={invalid || undefined}
      className={cx("zc-ui-input", className)}
      onChange={(event) => {
        onChange?.(event);
        onValueChange?.(event.target.value);
      }}
      {...props}
    />
  );
});
