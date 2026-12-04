"use client";

import React, { useEffect, useRef, useState } from "react";
import { Info } from "lucide-react";

export function InfoTip({
  title,
  text,
}: {
  title?: string;
  text: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  return (
    <div ref={ref} className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={title || "How this works"}
        className="inline-flex items-center justify-center w-4 h-4 rounded-full text-slate-400 hover:text-[#059669] hover:bg-[#ECFDF5] transition-colors cursor-pointer"
      >
        <Info className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div
          role="tooltip"
          className="absolute left-0 top-full z-40 mt-1.5 w-64 sm:w-72 rounded-xl border border-[#E2E8E5] bg-white p-3 shadow-xl text-left space-y-1"
        >
          {title && (
            <p className="text-[11px] font-black text-[#0F172A]">{title}</p>
          )}
          <p className="text-[11px] text-slate-600 leading-relaxed font-normal normal-case tracking-normal">
            {text}
          </p>
        </div>
      )}
    </div>
  );
}
