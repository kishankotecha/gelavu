"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HelpCircle } from "lucide-react";

interface InfoTooltipProps {
  title?: string;
  text: string;
  tone?: "light" | "dark";
}

export function InfoTooltip({ title, text, tone = "light" }: InfoTooltipProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ left: number; top?: number; bottom?: number; width: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const update = () => {
      const btn = btnRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const width = Math.min(264, vw - 24);
      const left = Math.max(12, Math.min(rect.left + rect.width / 2 - width / 2, vw - width - 12));
      const openAbove = rect.top > 160 && vh - rect.bottom < 160;
      if (openAbove) {
        setCoords({ left, bottom: vh - rect.top + 8, width });
      } else {
        setCoords({ left, top: rect.bottom + 8, width });
      }
    };

    update();
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        btnRef.current &&
        !btnRef.current.contains(target) &&
        (!tipRef.current || !tipRef.current.contains(target))
      ) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onEsc);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onEsc);
    };
  }, [open]);

  return (
    <span
      className="inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        ref={btnRef}
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        aria-label={title ? `Help: ${title}` : "How this works"}
        className={`inline-flex h-4 w-4 items-center justify-center rounded-full transition-colors cursor-pointer ${
          tone === "dark"
            ? "text-white/50 hover:text-[#3BF0B0]"
            : "text-slate-400 hover:text-[#FF5A47]"
        }`}
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>

      {open &&
        coords &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={tipRef}
            role="tooltip"
            style={{
              left: coords.left,
              top: coords.top,
              bottom: coords.bottom,
              width: coords.width,
            }}
            className="fixed z-[95] rounded-xl border border-white/15 bg-[#0A0A0A] px-3 py-2.5 text-white shadow-2xl animate-in fade-in zoom-in-95 duration-150 pointer-events-none"
          >
            {title && (
              <p className="text-[10px] font-black uppercase tracking-wider text-[#3BF0B0] mb-1">
                {title}
              </p>
            )}
            <p className="text-[11px] leading-relaxed text-white/85 font-medium">{text}</p>
          </div>,
          document.body
        )}
    </span>
  );
}
