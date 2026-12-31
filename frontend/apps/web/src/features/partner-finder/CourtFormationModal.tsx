"use client";

import React, { useState } from "react";
import { createPortal } from "react-dom";
import { Clock, Send, ShieldCheck, Users, X } from "lucide-react";
import type { PartnerMatchCandidate } from "./types";

export type CourtRoleOption = "FRONT_NET" | "BACK_SMASH" | "LEFT_COURT" | "RIGHT_COURT";

interface RoleDef {
  id: CourtRoleOption;
  label: string;
  hint: string;
  partnerLabel: string;
}

const SPORT_ROLES: Record<string, RoleDef[]> = {
  FUTSAL: [
    { id: "FRONT_NET", label: "Striker / Pivot", hint: "Hold up play & finishes", partnerLabel: "Midfield / Ala" },
    { id: "BACK_SMASH", label: "Defender / Fixo", hint: "Last line & distribution", partnerLabel: "Striker / Pivot" },
    { id: "LEFT_COURT", label: "Left Wing (Ala)", hint: "Left flank & overlaps", partnerLabel: "Right Wing (Ala)" },
    { id: "RIGHT_COURT", label: "Goalkeeper", hint: "Shot-stopping & restarts", partnerLabel: "Outfield" },
  ],
  BOX_CRICKET: [
    { id: "FRONT_NET", label: "Top-Order Batter", hint: "Powerplay & anchor", partnerLabel: "Finisher / Bowler" },
    { id: "BACK_SMASH", label: "Strike Bowler", hint: "Death overs & yorkers", partnerLabel: "Batter / Keeper" },
    { id: "LEFT_COURT", label: "All-Rounder", hint: "Middle overs & fielding", partnerLabel: "All-Rounder" },
    { id: "RIGHT_COURT", label: "Wicketkeeper", hint: "Behind stumps & quick runs", partnerLabel: "Outfield" },
  ],
  BASKETBALL_3X3: [
    { id: "FRONT_NET", label: "Ball Handler / PG", hint: "Pick-and-roll & drive", partnerLabel: "Wing / Big" },
    { id: "BACK_SMASH", label: "Big / Rim Protector", hint: "Rebounds & paint defense", partnerLabel: "Guard / Wing" },
    { id: "LEFT_COURT", label: "Perimeter Shooter", hint: "2-point spacing & catch-shoot", partnerLabel: "Handler / Big" },
    { id: "RIGHT_COURT", label: "Two-Way Wing", hint: "Switches & transition", partnerLabel: "Handler / Big" },
  ],
  VOLLEYBALL: [
    { id: "FRONT_NET", label: "Setter", hint: "Tempo & playmaking", partnerLabel: "Hitter / Blocker" },
    { id: "BACK_SMASH", label: "Middle Blocker", hint: "Net blocks & quick attacks", partnerLabel: "Setter / Wing" },
    { id: "LEFT_COURT", label: "Outside Hitter", hint: "Primary pass & spike", partnerLabel: "Opposite / Setter" },
    { id: "RIGHT_COURT", label: "Libero / Defense", hint: "Serve receive & digs", partnerLabel: "Front Row" },
  ],
};

const DEFAULT_RACKET_ROLES: RoleDef[] = [
  { id: "FRONT_NET", label: "Net / Front", hint: "I'll cover the net", partnerLabel: "Back / Baseline" },
  { id: "BACK_SMASH", label: "Back / Baseline", hint: "I'll cover deep & smashes", partnerLabel: "Net / Front" },
  { id: "LEFT_COURT", label: "Left Side (Ad)", hint: "Odd-point receives", partnerLabel: "Right Side (Deuce)" },
  { id: "RIGHT_COURT", label: "Right Side (Deuce)", hint: "Even-point receives", partnerLabel: "Left Side (Ad)" },
];

export function CourtFormationModal({
  candidate,
  myRating,
  category,
  sport = "BADMINTON",
  sending,
  onClose,
  onConfirm,
}: {
  candidate: PartnerMatchCandidate | null;
  myRating: number;
  category: string;
  sport?: string;
  sending: boolean;
  onClose: () => void;
  onConfirm: (courtRole: CourtRoleOption, message?: string) => void;
}) {
  const [role, setRole] = useState<CourtRoleOption>("FRONT_NET");
  const [note, setNote] = useState("");
  if (!candidate || typeof document === "undefined") return null;

  const roles = SPORT_ROLES[sport] || DEFAULT_RACKET_ROLES;
  const selected = roles.find((r) => r.id === role) || roles[0];
  const combinedElo = Math.round((myRating + candidate.rating) / 2);

  return createPortal(
    <div
      className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-[fade-up_0.2s_ease_both] font-sans"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-3xl bg-gradient-to-br from-[#192b88]/30 via-[#0f1320] to-[#080a10] border border-white/15 p-6 sm:p-7 shadow-[0_30px_90px_rgba(0,0,0,0.75)] space-y-5 text-[#eef0f3]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#ffc300]">
              <Users className="w-4 h-4" />
              <span>Doubles Partner Invite</span>
            </span>
            <h3 className="text-2xl font-bold tracking-tight text-white mt-1.5">
              Pair up with {candidate.name}
            </h3>
            <p className="text-sm text-[#b4bac3] mt-1">
              {category} · Duo Avg {combinedElo} ELO · {candidate.compatibilityScore}% Match
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-2 rounded-full text-[#b4bac3] hover:bg-white/10 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pair Summary */}
        <div className="rounded-2xl bg-[#06070a] border border-white/15 p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#ffc300]/35 bg-[#ffc300]/10 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#ffc300]">
                Your Role
              </p>
              <p className="text-sm font-bold text-white mt-0.5">{selected.label}</p>
            </div>
            <div className="rounded-xl border border-white/12 bg-white/[0.03] p-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#b4bac3] truncate">
                {candidate.name}
              </p>
              <p className="text-sm font-bold text-[#eef0f3] mt-0.5">{selected.partnerLabel}</p>
            </div>
          </div>

          <p className="text-xs text-[#b4bac3] leading-relaxed">
            Once {candidate.name} accepts, both players get a 15-minute window to pay their 50% entry share and lock the team spot.
          </p>
        </div>

        {/* Preferred Court Position */}
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#b4bac3]">
            Pick your preferred position
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {roles.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRole(r.id)}
                className={`rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                  role === r.id
                    ? "border-[#ffc300] bg-[#ffc300]/15 text-[#ffc300]"
                    : "border-white/15 bg-white/[0.04] text-[#eef0f3] hover:border-white/30 hover:bg-white/[0.08]"
                }`}
              >
                <span className="block text-sm font-bold leading-snug">{r.label}</span>
                <span className={`block text-xs mt-0.5 ${role === r.id ? "text-[#ffc300]/80" : "text-[#9aa0a9]"}`}>
                  {r.hint}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Optional Note / Custom Role Specification */}
        <div className="space-y-1.5">
          <label
            htmlFor="partner-invite-note"
            className="block text-xs font-bold uppercase tracking-[0.12em] text-[#b4bac3]"
          >
            Add a note (optional)
          </label>
          <textarea
            id="partner-invite-note"
            rows={2}
            maxLength={200}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Flexible on position, available Sat evening for warm-up"
            className="w-full rounded-xl border border-white/15 bg-[#06070a] px-3.5 py-2.5 text-sm text-[#eef0f3] placeholder:text-[#7c828c] focus:border-[#ffc300] focus:outline-none resize-none"
          />
        </div>

        <div className="flex items-center justify-between gap-2 rounded-2xl bg-white/[0.04] border border-white/12 px-4 py-3 text-sm text-[#eef0f3]">
          <span className="inline-flex items-center gap-2 font-semibold">
            <Clock className="w-4 h-4 text-[#ffc300] shrink-0" />
            <span>15-min hold · 50/50 UPI split-pay</span>
          </span>
          <ShieldCheck className="w-5 h-5 text-[#6dff9c] shrink-0" />
        </div>

        <button
          type="button"
          disabled={sending}
          onClick={() => onConfirm(role, note.trim() || undefined)}
          className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ffc300] to-[#ff9f00] hover:brightness-110 text-[#06070a] text-sm font-bold cursor-pointer disabled:opacity-50 transition-all shadow-[0_10px_28px_rgba(255,180,0,0.3)]"
        >
          <Send className="w-4 h-4" />
          <span>{sending ? "Sending Invite..." : `Send Invite to ${candidate.name}`}</span>
        </button>
      </div>
    </div>,
    document.body
  );
}
