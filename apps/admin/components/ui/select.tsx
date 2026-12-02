"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CaretUpDown, Check } from "@phosphor-icons/react";

export type SelectOption<T extends string> = {
  value: T;
  label: string;
  /** Optional right-aligned value, e.g. a count. */
  meta?: string | number;
};

type SelectProps<T extends string> = {
  value: T;
  onChange: (value: T) => void;
  options: SelectOption<T>[];
  /** Accessible name for the control. */
  label: string;
  /** Which edge of the trigger the menu lines up with. */
  align?: "start" | "end";
  /** "ghost" = compact, for toolbars. "field" = bordered, full width. */
  variant?: "ghost" | "field";
};

/**
 * Generic listbox select. Uses the same .zc-select styles as StatusSelect.
 * Keyboard: ↑ ↓ Home End to move, Enter / Space to choose, Esc to close.
 */
export function Select<T extends string>({
  value,
  onChange,
  options,
  label,
  align = "start",
  variant = "ghost",
}: SelectProps<T>) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const selected = options[selectedIndex];

  const openMenu = () => {
    setActive(selectedIndex);
    setOpen(true);
  };
  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  };
  const choose = (index: number) => {
    onChange(options[index].value);
    close();
  };

  useEffect(() => {
    if (open) listRef.current?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const onListKeyDown = (e: React.KeyboardEvent<HTMLUListElement>) => {
    const n = options.length;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActive((i) => (i + 1) % n);
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((i) => (i - 1 + n) % n);
        break;
      case "Home":
        e.preventDefault();
        setActive(0);
        break;
      case "End":
        e.preventDefault();
        setActive(n - 1);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        choose(active);
        break;
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        close();
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  };

  return (
    <div
      ref={rootRef}
      className={`zc-select${variant === "ghost" ? " zc-select--ghost" : ""}`}
      data-align={align}
      data-open={open || undefined}
    >
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        className="zc-select__trigger"
        onClick={() => (open ? close(false) : openMenu())}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            openMenu();
          }
        }}
      >
        <span className="zc-select__value">{selected.label}</span>
        <CaretUpDown size={14} weight="bold" aria-hidden />
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={`${listId}-${active}`}
          className="zc-select__menu"
          onKeyDown={onListKeyDown}
        >
          {options.map((opt, i) => {
            const isSelected = opt.value === value;
            return (
              <li
                key={opt.value}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={isSelected}
                data-active={i === active || undefined}
                className="zc-select__option zc-select__option--compact"
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(i)}
              >
                <span className="zc-select__check" aria-hidden>
                  {isSelected && <Check size={14} weight="bold" />}
                </span>
                <span className="zc-select__label">{opt.label}</span>
                {opt.meta !== undefined && (
                  <span className="zc-select__meta">{opt.meta}</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}