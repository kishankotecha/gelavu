"use client";

import React from "react";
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
  { id: "CONFIRMED", label: "Confirmed", dot: "bg-emerald-500" },
  { id: "PENDING", label: "Pending", dot: "bg-amber-500" },
  { id: "WAITLISTED", label: "Waitlisted", dot: "bg-slate-400" },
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
  if (!open) return null;

  return (
    <div className="absolute right-0 top-full mt-2 z-40 w-[320px] sm:w-[390px] rounded-3xl bg-white border border-slate-200/90 shadow-[0_24px_60px_rgba(15,23,42,0.16)] p-5 space-y-4 animate-fade-up text-left">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <p className="text-xs font-black text-slate-900">Filter Entries</p>
          <p className="text-[11px] text-slate-500">{resultCount} matching team(s)</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-full text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="space-y-1.5">
        <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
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
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold transition-all cursor-pointer border ${
                  active
                    ? "bg-[#0F1722] text-white border-[#0F1722] shadow-xs"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {s.dot && <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />}
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5">
        <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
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
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold transition-all cursor-pointer border ${
                  active
                    ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {active && <Check className="w-3 h-3 stroke-[3]" />}
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5">
        <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
          Entry Source
        </p>
        <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100 p-1">
          {SOURCE_OPTS.map((s) => {
            const active = sourceFilter === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onChangeSource(s.id)}
                className={`rounded-xl py-1.5 text-[11px] font-bold transition-all cursor-pointer ${
                  active
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
