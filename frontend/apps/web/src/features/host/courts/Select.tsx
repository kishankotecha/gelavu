"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  hint?: string;
  /** Tailwind background class for a small status dot, e.g. "bg-emerald-500" */
  dot?: string;
}

/**
 * Custom dropdown. Opens as a popover on desktop and a bottom sheet on mobile.
 * Closes on outside click, Escape and selection.
 */
export function Select({
  value,
  options,
  onChange,
  label,
  disabled = false,
  size = "md",
  align = "left",
  className = "",
}: {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  label: string;
  disabled?: boolean;
  size?: "md" | "compact";
  align?: "left" | "right";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{
    left: number;
    top?: number;
    bottom?: number;
    minWidth: number;
  } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const current = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;

    const updateCoords = () => {
      if (window.innerWidth < 768) {
        setCoords(null);
        return;
      }
      const btn = btnRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const menuWidth = Math.max(rect.width, 192);
      const preferredLeft = align === "right" ? rect.right - menuWidth : rect.left;
      const left = Math.max(12, Math.min(preferredLeft, vw - menuWidth - 12));
      const openUp = vh - rect.bottom < 280 && rect.top > 280;
      if (openUp) {
        setCoords({ left, bottom: vh - rect.top + 6, minWidth: menuWidth });
      } else {
        setCoords({ left, top: rect.bottom + 6, minWidth: menuWidth });
      }
    };

    updateCoords();
    const onPointer = (e: Event) => {
      const target = e.target as Node;
      if (
        !rootRef.current?.contains(target) &&
        !listRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("resize", updateCoords);
    window.addEventListener("scroll", updateCoords, true);
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("touchstart", onPointer);
    document.addEventListener("keydown", onKey);

    const isSheet = window.innerWidth < 768;
    const prevOverflow = document.body.style.overflow;
    if (isSheet) document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("resize", updateCoords);
      window.removeEventListener("scroll", updateCoords, true);
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("touchstart", onPointer);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, align]);

  const toggle = () => {
    if (disabled) return;
    setOpen((o) => !o);
  };

  const sizeCls = size === "compact" ? "h-10 text-sm md:h-9 md:text-xs" : "h-10 text-sm";

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        ref={btnRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={label}
        onClick={toggle}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border bg-[var(--floor,#ffffff)] px-3 text-left font-semibold text-[var(--text,#0a0a0a)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--coral,#ff5a47)] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer ${sizeCls} ${
          open ? "border-[var(--text,#0a0a0a)]" : "border-[var(--rule,#e4e4e7)] hover:border-[var(--mute,#6b6b70)]"
        }`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {current?.dot && <span className={`h-2 w-2 shrink-0 rounded-full ${current.dot}`} />}
          <span className="truncate">{current?.label ?? "Select"}</span>
        </span>
        <ChevronDown
          aria-hidden
          className={`h-4 w-4 shrink-0 text-[var(--mute,#6b6b70)] transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <>
            <div
              className="cb-scrim fixed inset-0 z-[90] bg-black/50 md:hidden"
              onClick={() => setOpen(false)}
              aria-hidden
            />
            <div
              ref={listRef}
              id={listId}
              role="listbox"
              aria-label={label}
              style={
                coords
                  ? {
                      left: coords.left,
                      top: coords.top,
                      bottom: coords.bottom,
                      minWidth: coords.minWidth,
                    }
                  : undefined
              }
              className="fixed inset-x-0 bottom-0 z-[95] max-h-[70vh] overflow-y-auto rounded-t-2xl border border-[var(--rule,#e4e4e7)] bg-[var(--menu,#ffffff)] p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-2xl md:inset-x-auto md:bottom-auto md:max-h-64 md:rounded-xl md:pb-2 md:shadow-xl"
            >
            <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-[var(--rule,#e4e4e7)] md:hidden" />
            <p className="px-3 pb-2 text-sm font-bold text-[var(--text,#0a0a0a)] md:hidden">{label}</p>
            {options.map((o) => {
              const active = o.value === value;
              return (
                <button
                  key={o.value}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                  className={`flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-semibold transition-colors cursor-pointer md:min-h-[38px] ${
                    active
                      ? "bg-[var(--board,#f4f4f5)] text-[var(--text,#0a0a0a)]"
                      : "text-[var(--text,#0a0a0a)] hover:bg-[var(--board,#f4f4f5)]"
                  }`}
                >
                  {o.dot && <span className={`h-2 w-2 shrink-0 rounded-full ${o.dot}`} />}
                  <span className="min-w-0 flex-1 truncate">{o.label}</span>
                  {o.hint && (
                    <span className="shrink-0 text-xs font-medium text-[var(--mute,#6b6b70)]">
                      {o.hint}
                    </span>
                  )}
                  {active && <Check aria-hidden className="h-4 w-4 shrink-0 text-[var(--coral,#ff5a47)]" />}
                </button>
              );
            })}
          </div>
        </>,
        document.body
      )}
    </div>
  );
}
