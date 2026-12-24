"use client";

import React from "react";
import { Check, MapPin, Send, ShieldAlert, ShieldCheck, Sparkles } from "lucide-react";
import { Avatar } from "@/components/common/Avatar";
import type { PartnerMatchCandidate } from "./types";

interface PartnerMatchCardProps {
  candidate: PartnerMatchCandidate;
  sending: boolean;
  onSendInvite: (candidate: PartnerMatchCandidate) => void;
}

export function PartnerMatchCard({
  candidate,
  sending,
  onSendInvite,
}: PartnerMatchCardProps) {
  const sent = Boolean(candidate.pendingRequestId);

  return (
    <div className="rounded-3xl bg-white border border-[#E8E2D8] p-4 sm:p-5 shadow-2xs flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar
              url={candidate.avatarUrl || undefined}
              name={candidate.name}
              size="md"
              className="shrink-0 ring-2 ring-[#F8F5EF]"
            />
            <div className="min-w-0">
              <h3 className="text-sm font-black text-slate-900 truncate">
                {candidate.name}
              </h3>
              <p className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
                <MapPin className="w-3 h-3 text-coral shrink-0" />
                <span className="truncate">
                  {candidate.area ? `${candidate.area}, ${candidate.cityName}` : candidate.cityName}
                </span>
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-black text-emerald-700 shrink-0">
            <Sparkles className="w-3 h-3" />
            <span>{candidate.compatibilityScore}% Fit</span>
          </span>
        </div>

        {/* Strict Verified-Skill Badge */}
        {candidate.hostSkillCount && candidate.hostSkillCount > 0 && candidate.hostSkillAvg != null ? (
          <div className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>
              Host rated {Number(candidate.hostSkillAvg).toFixed(1)} / 5 · {candidate.genuineSkillLabel || candidate.verifiedTier}
            </span>
          </div>
        ) : candidate.genuineSkillSource && candidate.genuineSkillSource !== "SELF" ? (
          <div className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>
              Career rated · {candidate.genuineSkillLabel || candidate.verifiedTier}
            </span>
          </div>
        ) : candidate.isRatingVerified ? (
          <div className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>
              {candidate.verifiedTier} • {candidate.rating} ELO ({candidate.matchesPlayed} matches)
            </span>
          </div>
        ) : (
          <div className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50/80 border border-amber-200/80 px-2.5 py-1.5 text-[11px] font-bold text-amber-800">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>Unrated • 0 platform matches</span>
          </div>
        )}

        {/* Match reasons */}
        <div className="flex flex-wrap gap-1.5">
          <span className="rounded-full bg-[#FAF8F4] border border-[#E8E2D8] px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
            {candidate.dominantHand === "LEFT" ? "Left-hand" : "Right-hand"}
          </span>
          {candidate.aiReasons.map((r) => (
            <span
              key={r}
              className="rounded-full bg-[#FFF3F1] border border-coral/20 px-2.5 py-0.5 text-[10px] font-bold text-coral"
            >
              {r}
            </span>
          ))}
        </div>
      </div>

      <button
        type="button"
        disabled={sent || sending}
        onClick={() => onSendInvite(candidate)}
        className={`w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-full text-xs font-extrabold transition-all cursor-pointer ${
          sent
            ? "bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default"
            : "bg-coral hover:bg-[#f05648] text-white shadow-[0_8px_20px_rgba(255,104,91,0.25)] disabled:opacity-50"
        }`}
      >
        {sent ? (
          <>
            <Check className="w-3.5 h-3.5" />
            <span>Invite Sent</span>
          </>
        ) : (
          <>
            <Send className="w-3.5 h-3.5" />
            <span>{sending ? "Sending..." : "Send Partner Invite"}</span>
          </>
        )}
      </button>
    </div>
  );
}
