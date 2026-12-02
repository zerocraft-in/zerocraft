"use client";

import {
  createContext,
  forwardRef,
  useContext,
  useRef,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type MouseEvent,
  type TextareaHTMLAttributes,
} from "react";
import { motion, useReducedMotion, type HTMLMotionProps } from "framer-motion";
import { cx, mergeRefs, useAutoResize, useInvalidShake } from "./internal";
import "./tokens.css";
import "./input-group.css";

/* The group tells its input whether it is invalid. */
const GroupContext = createContext<{ invalid: boolean }>({ invalid: false });

export type InputGroupProps = HTMLAttributes<HTMLDivElement> & {
  /** Marks the whole group invalid: red border, aria-invalid on the control, a small shake. */
  invalid?: boolean;
};

/**
 * Wraps an input or textarea with addons, buttons and text.
 *
 * Put the control first in the DOM, then the addons. `align` on
 * `InputGroupAddon` decides where each addon appears.
 */
export const InputGroup = forwardRef<HTMLDivElement, InputGroupProps>(function InputGroup(
  { className, invalid = false, children, ...props },
  ref,
) {
  const setRef = useInvalidShake<HTMLDivElement>(invalid, ref);

  return (
    <GroupContext.Provider value={{ invalid }}>
      <div
        ref={setRef}
        role="group"
        data-slot="input-group"
        data-invalid={invalid ? "true" : undefined}
        className={cx("zc-ui-input-group", className)}
        {...props}
      >
        {children}
      </div>
    </GroupContext.Provider>
  );
});

export type InputGroupAddonAlign = "inline-start" | "inline-end" | "block-start" | "block-end";

export type InputGroupAddonProps = HTMLAttributes<HTMLDivElement> & {
  /**
   * Where the addon sits. Use inline-* with an input and block-* with a textarea.
   * @default "inline-start"
   */
  align?: InputGroupAddonAlign;
};

export const InputGroupAddon = forwardRef<HTMLDivElement, InputGroupAddonProps>(
  function InputGroupAddon({ className, align = "inline-start", onClick, ...props }, ref) {
    function handleClick(event: MouseEvent<HTMLDivElement>) {
      onClick?.(event);
      if (event.defaultPrevented) return;
      // Clicking the icon or text focuses the control. Real controls keep their click.
      if ((event.target as HTMLElement).closest("button, a, input, textarea, select")) return;
      event.currentTarget.parentElement
        ?.querySelector<HTMLElement>('[data-slot="input-group-control"]')
        ?.focus();
    }

    return (
      <div
        ref={ref}
        data-slot="input-group-addon"
        data-align={align}
        className={cx("zc-ui-input-group__addon", className)}
        onClick={handleClick}
        {...props}
      />
    );
  },
);

export const InputGroupText = forwardRef<HTMLSpanElement, HTMLAttributes<HTMLSpanElement>>(
  function InputGroupText({ className, ...props }, ref) {
    return <span ref={ref} className={cx("zc-ui-input-group__text", className)} {...props} />;
  },
);

export type InputGroupInputProps = InputHTMLAttributes<HTMLInputElement> & {
  align?: "start" | "center" | "end";
  onValueChange?: (value: string) => void;
};

/** The input to use inside an `InputGroup`. */
export const InputGroupInput = forwardRef<HTMLInputElement, InputGroupInputProps>(
  function InputGroupInput({ className, align = "start", onChange, onValueChange, ...props }, ref) {
    const { invalid } = useContext(GroupContext);

    return (
      <input
        ref={ref}
        data-slot="input-group-control"
        data-align={align}
        aria-invalid={invalid || undefined}
        className={cx("zc-ui-input-group__control", className)}
        onChange={(event) => {
          onChange?.(event);
          onValueChange?.(event.target.value);
        }}
        {...props}
      />
    );
  },
);

export type InputGroupTextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  align?: "start" | "center" | "end";
  autoResize?: boolean;
  onValueChange?: (value: string) => void;
};

/** The textarea to use inside an `InputGroup`. */
export const InputGroupTextarea = forwardRef<HTMLTextAreaElement, InputGroupTextareaProps>(
  function InputGroupTextarea(
    { className, align = "start", autoResize, onChange, onValueChange, ...props },
    ref,
  ) {
    const { invalid } = useContext(GroupContext);
    const inner = useRef<HTMLTextAreaElement | null>(null);
    const fit = useAutoResize(inner, autoResize, props.value);

    return (
      <textarea
        ref={mergeRefs(ref, inner)}
        data-slot="input-group-control"
        data-align={align}
        aria-invalid={invalid || undefined}
        className={cx("zc-ui-input-group__control", className)}
        onChange={(event) => {
          onChange?.(event);
          onValueChange?.(event.target.value);
          fit();
        }}
        {...props}
      />
    );
  },
);

export type InputGroupButtonProps = Omit<HTMLMotionProps<"button">, "ref"> & {
  variant?: "default" | "secondary" | "outline" | "ghost" | "destructive" | "link";
  size?: "xs" | "icon-xs" | "sm" | "icon-sm";
};

/** A small button for use inside an addon. It presses in slightly on tap. */
export const InputGroupButton = forwardRef<HTMLButtonElement, InputGroupButtonProps>(
  function InputGroupButton(
    { className, variant = "ghost", size = "xs", type = "button", ...props },
    ref,
  ) {
    const reduce = useReducedMotion();

    return (
      <motion.button
        ref={ref}
        type={type}
        data-variant={variant}
        data-size={size}
        className={cx("zc-ui-input-group__btn", className)}
        whileTap={reduce ? undefined : { scale: 0.95 }}
        transition={{ type: "spring", stiffness: 600, damping: 32 }}
        {...props}
      />
    );
  },
);
