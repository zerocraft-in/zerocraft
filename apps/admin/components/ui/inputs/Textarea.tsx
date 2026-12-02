"use client";

import { forwardRef, useRef, type TextareaHTMLAttributes } from "react";
import { cx, mergeRefs, useAutoResize, useInvalidShake } from "./internal";
import "./tokens.css";
import "./textarea.css";

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  /** Marks the field as invalid: red border, aria-invalid, and a small shake. */
  invalid?: boolean;
  /** Text alignment inside the field. */
  align?: "start" | "center" | "end";
  /** Grows with the content instead of showing a scrollbar. */
  autoResize?: boolean;
  /** Called with the new string value. Handy for controlled textareas. */
  onValueChange?: (value: string) => void;
};

/**
 * Multi-line text field.
 *
 * Controlled: pass `value` and `onValueChange` (or `onChange`).
 * Uncontrolled: pass `defaultValue` and read it through `ref`.
 */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, invalid, align = "start", autoResize, onChange, onValueChange, ...props },
  ref,
) {
  const inner = useRef<HTMLTextAreaElement | null>(null);
  const setRef = useInvalidShake<HTMLTextAreaElement>(invalid, mergeRefs(ref, inner));
  const fit = useAutoResize(inner, autoResize, props.value);

  return (
    <textarea
      ref={setRef}
      data-slot="textarea"
      data-align={align}
      data-autoresize={autoResize ? "true" : undefined}
      data-invalid={invalid ? "true" : undefined}
      aria-invalid={invalid || undefined}
      className={cx("zc-ui-textarea", className)}
      onChange={(event) => {
        onChange?.(event);
        onValueChange?.(event.target.value);
        fit();
      }}
      {...props}
    />
  );
});
