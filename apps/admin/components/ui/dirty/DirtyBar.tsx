/* eslint-disable react-hooks/refs */
"use client";

import { useEffect, useRef, useState } from "react";
import type { DirtyFormHandlers, DirtyFormState } from "./DirtyProvider";
import "./dirty-bar.css";

type DirtyBarState = "idle" | "dirty" | "saving" | "saved";

/** How long "Changes saved" stays on screen before the pill slides away. */
const SAVED_MS = 1800;

/**
 * The dirty bar.
 *
 * One global pill, fixed at the top center of the app. It slides in when a
 * form has unsaved changes, shows a spinner while saving, shows a check once
 * saved, then slides away. It is always the same pill in the same place.
 *
 * The state is exposed as `data-state` so dirty-bar.css drives every
 * transition: slide and fade, button collapse, icon crossfade.
 */
export function DirtyBar({
  form,
  handlers,
}: {
  form: DirtyFormState | null;
  handlers: Record<string, DirtyFormHandlers>;
}) {
  const [timerExpired, setTimerExpired] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // `sawPending` remembers that a save was in flight so we can show "saved"
  // once it completes. Stored in a ref because it is historical state that
  // cannot be derived from props alone; accessing .current during render is
  // intentional here.
  const sawPending = useRef(false);

  const pending = Boolean(form?.pending);
  const dirty = Boolean(form?.dirty);
  const error = form?.error ?? null;

  // Derive state from props and ref during render.
  let state: DirtyBarState;
  if (pending) {
    state = "saving";
  } else if (error || dirty) {
    state = "dirty";
  } else if (sawPending.current && !timerExpired) {
    state = "saved";
  } else {
    state = "idle";
  }

  // Remember that we've seen a pending save. Use setState in an effect
  // because this is historical state that can't be derived from props.
  useEffect(() => {
    if (pending && !sawPending.current) {
      sawPending.current = true;
    }
  }, [pending]);

  // Reset sawPending when the save completes (dirty/error) or the pill goes idle.
  useEffect(() => {
    if ((error || dirty) && sawPending.current) {
      sawPending.current = false;
    }
  }, [error, dirty]);

  useEffect(() => {
    if (state === "idle" && sawPending.current) {
      sawPending.current = false;
    }
  }, [state]);

  const clearTimer = () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  };

  // Start the "saved" -> "idle" timer when the pill reaches "saved".
  useEffect(() => {
    clearTimer();
    if (state === "saved") {
      timer.current = setTimeout(() => {
        timer.current = null;
        setTimerExpired(true);
      }, SAVED_MS);
    }
  }, [state]);

  // Clean up the timer on unmount.
  useEffect(() => clearTimer, []);

  // Cmd/Ctrl+S saves the active form. It reads the latest form and handlers
  // at press time, so it never uses stale callbacks.
  const latest = useRef({ form, handlers });
  useEffect(() => {
    latest.current = { form, handlers };
  });

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "s")
        return;
      const { form: active, handlers: all } = latest.current;
      if (!active || active.pending || !(active.dirty || active.error)) return;
      event.preventDefault();
      all[active.id]?.onSave?.();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const actions = form ? (handlers[form.id] ?? {}) : {};
  const saveLabel = form?.saveLabel ?? "Save changes";
  const showActions = state === "dirty";
  const canSave = !pending && (dirty || Boolean(error));

  const text =
    state === "saving"
      ? "Saving changes…"
      : state === "saved"
        ? "Changes saved"
        : error
          ? error
          : "Unsaved changes";

  return (
    <>
      <div
        className="zc-dirty-bar"
        data-state={state}
        data-error={Boolean(error)}
      >
        <span className="zc-dirty-bar__icon" aria-hidden="true">
          <span className="zc-dirty-bar__dot" />
          <svg
            className="zc-dirty-bar__spinner"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          >
            <path d="M12 3a9 9 0 1 0 9 9" />
          </svg>
          <svg
            className="zc-dirty-bar__check"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>

        <span className="zc-dirty-bar__text" title={text}>
          {text}
        </span>

        {/* Always mounted so the collapse can animate. `inert` keeps the
            buttons out of reach while they are hidden. */}
        <span className="zc-dirty-bar__actions" inert={!showActions}>
          <button
            type="button"
            onClick={() => actions.onDiscard?.()}
            disabled={pending || !dirty}
            className="zc-dirty-bar__btn zc-dirty-bar__btn--discard"
          >
            Discard
          </button>
          <button
            type="button"
            onClick={() => actions.onSave?.()}
            disabled={!canSave}
            className={
              "zc-dirty-bar__btn zc-dirty-bar__btn--save" +
              (error ? " zc-dirty-bar__btn--save--error" : "")
            }
          >
            {error ? "Retry" : saveLabel}
          </button>
        </span>
      </div>

      {/* Screen reader announcement, kept apart from the animated pill. */}
      <span className="zc-dirty-bar__sr" role="status" aria-live="polite">
        {state === "idle" ? "" : text}
      </span>
    </>
  );
}
