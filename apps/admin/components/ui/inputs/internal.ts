"use client";

import { useAnimate, useReducedMotion } from "framer-motion";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
  type Ref,
} from "react";

/** Joins class names, skipping falsy values. */
export const cx = (...names: Array<string | false | null | undefined>) =>
  names.filter(Boolean).join(" ");

/** Points several refs (callback or object) at one node. */
export function mergeRefs<T>(...refs: Array<Ref<T> | undefined>) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (!ref) continue;
      if (typeof ref === "function") ref(node);
      else (ref as MutableRefObject<T | null>).current = node;
    }
  };
}

/**
 * State that works controlled (`value`) or uncontrolled (`defaultValue`).
 * `onChange` fires in both modes.
 */
export function useControllableState<T>({
  value,
  defaultValue,
  onChange,
}: {
  value?: T;
  defaultValue: T;
  onChange?: (next: T) => void;
}) {
  const controlled = value !== undefined;
  const [inner, setInner] = useState<T>(defaultValue);
  const current = controlled ? (value as T) : inner;

  const set = useCallback(
    (next: T) => {
      if (!controlled) setInner(next);
      onChange?.(next);
    },
    [controlled, onChange],
  );

  return [current, set] as const;
}

/**
 * A short horizontal shake when `invalid` flips from false to true.
 * Returns a ref to put on the element. Skipped for reduced motion.
 */
export function useInvalidShake<T extends HTMLElement>(
  invalid: boolean | undefined,
  forwarded?: Ref<T>,
) {
  const [scope, animate] = useAnimate<T>();
  const reduce = useReducedMotion();
  const was = useRef(false);

  useEffect(() => {
    if (invalid && !was.current && !reduce && scope.current) {
      animate(scope.current, { x: [0, -5, 5, -3, 3, 0] }, { duration: 0.38, ease: "easeOut" });
    }
    was.current = Boolean(invalid);
  }, [invalid, reduce, animate, scope]);

  return mergeRefs<T>(scope as unknown as Ref<T>, forwarded);
}

/** Grows a textarea to fit its content. */
export function useAutoResize(
  ref: MutableRefObject<HTMLTextAreaElement | null>,
  enabled: boolean | undefined,
  value: unknown,
) {
  const fit = useCallback(() => {
    const el = ref.current;
    if (!enabled || !el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [enabled, ref]);

  useEffect(fit, [fit, value]);
  return fit;
}
