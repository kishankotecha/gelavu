"use client";

import React, { useState } from "react";
import { Clock, Send, ShieldCheck, Sparkles, X } from "lucide-react";
import type { PartnerMatchCandidate } from "./types";

export type CourtRoleOption = "FRONT_NET" | "BACK_SMASH" | "LEFT_COURT" | "RIGHT_COURT";

const ROLES: { id: CourtRoleOption; label: string; partnerLabel: string }[] = [
  { id: "FRONT_NET", label: "Front-Net Hunter", partnerLabel: "Back-Smash Cannon" },
  { id: "BACK_SMASH", label: "Back-Smash Cannon", partnerLabel: "Front-Net Hunter" },
  { id: "LEFT_COURT", label: "Left Court", partnerLabel: "Right Court" },
  { id: "RIGHT_COURT", label: "Right Court", partnerLabel: "Left Court" },
];

export function CourtFormationModal({
  candidate,
  myRating,
  category,
  sending,
  onClose,
  onConfirm,
}: {
  candidate: PartnerMatchCandidate | null;
  myRating: number;
  category: string;
  sending: boolean;
  onClose: () => void;
  onConfirm: (courtRole: CourtRoleOption) => void;
}) {
  const [role, setRole] = useState<CourtRoleOption>("FRONT_NET");
  if (!candidate) return null;

  const selected = ROLES.find((r) => r.id === role) || ROLES[0];
  const combinedElo = Math.round((myRating + candidate.rating) / 2);

  return (
    <div
      className="fixed inset-0 z-[110] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl bg-white border border-[#E8E2D8] p-5 sm:p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-coral">
              <Sparkles className="w-3 h-3" />
              <span>Court Formation Challenge</span>
            </span>
            <h3 className="text-lg font-black text-slate-900 mt-0.5">
              Team up with {candidate.name}
            </h3>
            <p className="text-[11px] text-slate-500">
              {category} • Combined Duo ELO {combinedElo} • {candidate.compatibilityScore}% AI Fit
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Visual Mini Badminton Court */}
        <div className="rounded-2xl bg-emerald-900 text-white p-4 border-2 border-emerald-700 space-y-2 relative overflow-hidden">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-emerald-200">
            <span>Net</span>
            <span>{candidate.compatibilityScore}% Synergy</span>
          </div>
          <div className="h-px bg-white/40 my-1" />
          <div
            className={`grid gap-2 ${
              role === "LEFT_COURT" || role === "RIGHT_COURT" ? "grid-cols-2" : "grid-cols-1"
            }`}
          >
            <div className="rounded-xl bg-coral/90 p-3 text-center shadow-sm">
              <p className="text-[10px] font-bold uppercase text-white/80">You</p>
              <p className="text-xs font-black text-white">{selected.label}</p>
            </div>
            <div className="rounded-xl bg-white/15 border border-white/25 p-3 text-center">
              <p className="text-[10px] font-bold uppercase text-emerald-200">{candidate.name}</p>
              <p className="text-xs font-black text-white">{selected.partnerLabel}</p>
            </div>
          </div>
        </div>

        {/* Role Selector */}
        <div className="grid grid-cols-2 gap-2">
          {ROLES.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRole(r.id)}
              className={`rounded-xl border px-3 py-2 text-xs font-bold transition-all cursor-pointer ${
                role === r.id
                  ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                  : "border-[#E8E2D8] bg-[#FAF8F4] text-slate-600 hover:bg-slate-100"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#FAF8F4] border border-[#E8E2D8] px-3.5 py-2.5 text-[11px] text-slate-600">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Clock className="w-3.5 h-3.5 text-coral shrink-0" />
            <span>15-min live hold &amp; 50/50 split-pay</span>
          </span>
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
        </div>

        <button
          type="button"
          disabled={sending}
          onClick={() => onConfirm(role)}
          className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-coral hover:bg-[#f05648] text-white text-xs font-extrabold cursor-pointer disabled:opacity-50 shadow-[0_8px_20px_rgba(255,104,91,0.28)]"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{sending ? "Sending Challenge..." : "Send Court Challenge"}</span>
        </button>
      </div>
    </div>
  );
}
