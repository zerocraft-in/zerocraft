"use client";

import Link from "next/link";
import { useState, type FocusEvent, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import "./hover-btn.css";

export type HoverLabelButtonProps = {
  /** The text shown at rest, for example "Settings". */
  label: string;
  /** The text shown on hover and keyboard focus, for example "Back". */
  hoverLabel: string;
  /** The icon. It never changes or moves. */
  icon?: ReactNode;
  /** Renders a Next.js Link when set, otherwise a button. */
  href?: string;
  onClick?: () => void;
  /** Screen reader name. Defaults to "<hoverLabel> from <label>". */
  srLabel?: string;
  className?: string;
};

const EASE = [0.2, 0.8, 0.2, 1] as const;

/**
 * A button whose text swaps on hover and keyboard focus.
 *
 * Both labels sit in the same grid cell, so the button is always as wide as
 * the longer label and never jumps. Only the text slides and fades, inside a
 * clipped box, so nothing overlaps or overflows. The icon stays still.
 */
export function HoverLabelButton({
  label,
  hoverLabel,
  icon,
  href,
  onClick,
  srLabel,
  className,
}: HoverLabelButtonProps) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const reduce = useReducedMotion();

  const active = hovered || focused;
  const shift = reduce ? 0 : 8;
  const transition = { duration: reduce ? 0.12 : 0.24, ease: EASE };

  const shared = {
    className: ["zc-hlb", className].filter(Boolean).join(" "),
    "data-active": active ? "true" : "false",
    onMouseEnter: () => setHovered(true),
    onMouseLeave: () => setHovered(false),
    // Only keyboard focus swaps the text. A mouse click should not.
    onFocus: (event: FocusEvent<HTMLElement>) =>
      setFocused(event.currentTarget.matches(":focus-visible")),
    onBlur: () => setFocused(false),
  };

  const content = (
    <>
      {icon ? (
        <span className="zc-hlb__icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}

      <span className="zc-hlb__text" aria-hidden="true">
        <motion.span
          className="zc-hlb__label"
          initial={false}
          animate={{ opacity: active ? 0 : 1, y: active ? -shift : 0 }}
          transition={transition}
        >
          {label}
        </motion.span>
        <motion.span
          className="zc-hlb__label"
          initial={false}
          animate={{ opacity: active ? 1 : 0, y: active ? 0 : shift }}
          transition={transition}
        >
          {hoverLabel}
        </motion.span>
      </span>

      <span className="zc-hlb__sr">
        {srLabel ?? `${hoverLabel} from ${label}`}
      </span>
    </>
  );

  if (href) {
    return (
      <Link href={href} onClick={onClick} {...shared}>
        {content}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} {...shared}>
      {content}
    </button>
  );
}
