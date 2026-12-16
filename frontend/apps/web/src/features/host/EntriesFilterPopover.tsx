"use client";

import React, { useEffect } from "react";
import { Check, RotateCcw, X } from "lucide-react";
import type { PlayoSkillLevel } from "./PlayerEntriesManager";

export type StatusFilterValue = "ALL" | "CONFIRMED" | "PENDING" | "WAITLISTED";
export type SkillFilterValue = "ALL" | PlayoSkillLevel;
export type SourceFilterValue = "ALL" | "PUBLIC" | "HOST";

interface EntriesFilterPopoverProps {
  open: boolean;
  onClose: () => void;
  statusFilter: StatusFilterValue;
  onChangeStatus: (v: StatusFilterValue) => void;
  skillFilter: SkillFilterValue;
  onChangeSkill: (v: SkillFilterValue) => void;
  sourceFilter: SourceFilterValue;
  onChangeSource: (v: SourceFilterValue) => void;
  onClearAll: () => void;
  resultCount: number;
}

const STATUS_OPTS: { id: StatusFilterValue; label: string; dot?: string }[] = [
  { id: "ALL", label: "All" },
  { id: "CONFIRMED", label: "Confirmed", dot: "bg-[#3BF0B0]" },
  { id: "PENDING", label: "Pending", dot: "bg-[#FF5A47]" },
  { id: "WAITLISTED", label: "Waitlisted", dot: "bg-[#A1A1AA]" },
];

const SKILL_OPTS: { id: SkillFilterValue; label: string }[] = [
  { id: "ALL", label: "Any" },
  { id: "Beginner", label: "Beginner" },
  { id: "Amateur", label: "Amateur" },
  { id: "Intermediate", label: "Intermediate" },
  { id: "Advanced", label: "Advanced" },
  { id: "Professional", label: "Pro" },
];

const SOURCE_OPTS: { id: SourceFilterValue; label: string }[] = [
  { id: "ALL", label: "All Sources" },
  { id: "PUBLIC", label: "Online UPI" },
  { id: "HOST", label: "Host Imported" },
];

export function EntriesFilterPopover({
  open,
  onClose,
  statusFilter,
  onChangeStatus,
  skillFilter,
  onChangeSkill,
  sourceFilter,
  onChangeSource,
  onClearAll,
  resultCount,
}: EntriesFilterPopoverProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const isSheet = window.innerWidth < 768;
    const prevOverflow = document.body.style.overflow;
    if (isSheet) document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/50 md:bg-transparent"
        onClick={onClose}
        aria-hidden
      />

      {/* Bottom sheet on mobile, popover on desktop */}
      <div
        role="dialog"
        aria-label="Filter entries"
        className="fixed inset-x-0 bottom-0 z-50 max-h-[82vh] overflow-y-auto rounded-t-[26px] border-2 border-[#E4E4E7] bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-left shadow-2xl transition-transform duration-200 md:absolute md:inset-x-auto md:bottom-auto md:right-0 md:top-full md:mt-2 md:w-[390px] md:rounded-[22px] md:pb-5"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#E4E4E7] md:hidden" />

        <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-3">
          <div>
            <p className="text-sm font-black tracking-tight text-[#0A0A0A]">Filter entries</p>
            <p className="text-[11px] font-medium text-[#6B6B70]">
              {resultCount} matching {resultCount === 1 ? "team" : "teams"}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex h-8 items-center gap-1 rounded-full border border-[#E4E4E7] px-3 text-[11px] font-bold text-[#0A0A0A] hover:bg-[#F4F4F5] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close filters"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F4F4F5] text-[#0A0A0A] hover:bg-[#E4E4E7] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          <div className="space-y-2">
            <p className="text-[10px] font-black uppercase tracking-[.16em] text-[#6B6B70]">
              Registration Status
            </p>
            <div className="flex flex-wrap gap-1.5">
              {STATUS_OPTS.map((s) => {
                const active = statusFilter === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onChangeStatus(s.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                      active
                        ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
                        : "border-[#E4E4E7] bg-[#F4F4F5] text-[#0A0A0A] hover:border-[#0A0A0A]/30"
                    }`}
                  >
                    {s.dot && <span className={`w-2 h-2 rounded-full ${s.dot}`} />}
                    <span>{s.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[10px] font-black uppercase tracking-[.16em] text-[#6B6B70]">
              Skill Tier
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SKILL_OPTS.map((s) => {
                const active = skillFilter === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onChangeSkill(s.id)}
                    className={`inline-flex items-center gap-1 rounded-full border-2 px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                      active
                        ? "border-[#FF5A47] bg-[#FF5A47] text-white"
                        : "border-[#E4E4E7] bg-[#F4F4F5] text-[#0A0A0A] hover:border-[#0A0A0A]/30"
                    }`}
                  >
                    {active && <Check className="w-3 h-3 stroke-[3]" />}
                    <span>{s.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[10px] font-black uppercase tracking-[.16em] text-[#6B6B70]">
              Entry Source
            </p>
            <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#F4F4F5] p-1">
              {SOURCE_OPTS.map((s) => {
                const active = sourceFilter === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onChangeSource(s.id)}
                    className={`rounded-xl py-2 text-[11px] font-bold transition-all cursor-pointer ${
                      active
                        ? "bg-white text-[#0A0A0A] shadow-sm"
                        : "text-[#6B6B70] hover:text-[#0A0A0A]"
                    }`}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="mt-2 h-11 w-full rounded-xl bg-[#FF5A47] text-xs font-extrabold text-white transition hover:bg-[#e94b39] md:hidden"
          >
            Show {resultCount} {resultCount === 1 ? "team" : "teams"}
          </button>
        </div>
      </div>
    </>
  );
}
