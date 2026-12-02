"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CaretUpDown, Check } from "@phosphor-icons/react";

import { blogStatusOptions, type BlogStatus } from "@/lib/blog/schema";
import "./status-select.css"
const HINTS: Record<string, string> = {
  draft: "Not visible on your public blog yet",
  published: "Live on your blog for everyone to read",
  archived: "Hidden from the blog but kept in Studio",
};

export type StatusSelectProps = {
  id?: string;
  value: BlogStatus;
  onChange: (value: BlogStatus) => void;
  disabled?: boolean;
};

/**
 * Select with a rich popover: check mark, label and a short description.
 * Keyboard: ↑ ↓ Home End to move, Enter / Space to choose, Esc to close.
 */
export function StatusSelect({
  id,
  value,
  onChange,
  disabled,
}: StatusSelectProps) {
  const options = blogStatusOptions;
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
    onChange(options[index].value as BlogStatus);
    close();
  };

  /* Move focus into the list when it opens. */
  useEffect(() => {
    if (open) listRef.current?.focus({ preventScroll: true });
  }, [open]);

  /* Close on outside press. */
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
    <div className="zc-select" ref={rootRef} data-open={open || undefined}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        className="zc-select__trigger"
        disabled={disabled}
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
          aria-label="Status"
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
                className="zc-select__option"
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(i)}
              >
                <span className="zc-select__check" aria-hidden>
                  {isSelected && <Check size={14} weight="bold" />}
                </span>
                <span className="zc-select__text">
                  <span className="zc-select__label">{opt.label}</span>
                  <span className="zc-select__hint">
                    {HINTS[opt.value] ?? ""}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}