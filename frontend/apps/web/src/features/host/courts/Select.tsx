"use client";

import React, { useEffect, useId, useRef, useState } from "react";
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
  const [openUp, setOpenUp] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const current = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: Event) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("touchstart", onPointer);
    document.addEventListener("keydown", onKey);

    const isSheet = window.innerWidth < 768;
    const prevOverflow = document.body.style.overflow;
    if (isSheet) document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("touchstart", onPointer);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const toggle = () => {
    if (disabled) return;
    if (!open && rootRef.current) {
      const rect = rootRef.current.getBoundingClientRect();
      setOpenUp(window.innerHeight - rect.bottom < 280 && rect.top > 280);
    }
    setOpen((o) => !o);
  };

  const sizeCls = size === "compact" ? "h-10 text-sm md:h-9 md:text-xs" : "h-10 text-sm";

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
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

      {open && (
        <>
          <div
            className="cb-scrim fixed inset-0 z-40 bg-black/50 md:hidden"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <div
            id={listId}
            role="listbox"
            aria-label={label}
            className={`fixed inset-x-0 bottom-0 z-50 max-h-[70vh] overflow-y-auto rounded-t-2xl border border-[var(--rule,#e4e4e7)] bg-[var(--menu,#ffffff)] p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-2xl md:absolute md:inset-x-auto md:max-h-64 md:w-full md:min-w-[12rem] md:rounded-xl md:pb-2 md:shadow-xl ${
              openUp ? "md:bottom-full md:top-auto md:mb-1.5" : "md:bottom-auto md:top-full md:mt-1.5"
            } ${align === "right" ? "md:left-auto md:right-0" : "md:left-0"}`}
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
        </>
      )}
    </div>
  );
}
