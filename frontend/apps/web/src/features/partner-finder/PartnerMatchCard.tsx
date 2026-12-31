"use client";

import React from "react";
import { ArrowRight, Check, MapPin, ShieldAlert, ShieldCheck, Sparkles } from "lucide-react";
import { Avatar } from "@/components/common/Avatar";
import type { PartnerMatchCandidate } from "./types";

interface PartnerMatchCardProps {
  candidate: PartnerMatchCandidate;
  sport?: string;
  sending: boolean;
  onSendInvite: (candidate: PartnerMatchCandidate) => void;
}

export function PartnerMatchCard({
  candidate,
  sport = "BADMINTON",
  sending,
  onSendInvite,
}: PartnerMatchCardProps) {
  const isTeam = ["FUTSAL", "FOOTBALL", "BOX_CRICKET", "BASKETBALL_3X3", "VOLLEYBALL"].includes(sport);
  const sent = Boolean(candidate.pendingRequestId);

  const skillLabel =
    candidate.hostSkillCount &&
    candidate.hostSkillCount > 0 &&
    candidate.hostSkillAvg != null
      ? `Host ${Number(candidate.hostSkillAvg).toFixed(1)}/5 · ${candidate.genuineSkillLabel || candidate.verifiedTier}`
      : candidate.genuineSkillSource && candidate.genuineSkillSource !== "SELF"
        ? `Career · ${candidate.genuineSkillLabel || candidate.verifiedTier}`
        : candidate.isRatingVerified
          ? `${candidate.verifiedTier} · ${candidate.rating} ELO`
          : "Unrated";

  return (
    <div className="group rounded-3xl bg-gradient-to-b from-[#131726] to-[#0b0e16] border border-white/15 overflow-hidden shadow-[0_20px_55px_rgba(0,0,0,0.5)] flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 hover:border-[#ffc300]/50">
      {/* Top athlete header */}
      <div className="p-5 pb-4 bg-gradient-to-b from-[#192b88]/25 to-transparent border-b border-white/10">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <Avatar
              url={candidate.avatarUrl || undefined}
              name={candidate.name}
              size="lg"
              variant="monogram"
              className="shrink-0"
            />
            <div className="min-w-0">
              <h3 className="text-lg font-bold tracking-tight text-white truncate">
                {candidate.name}
              </h3>
              <p className="mt-0.5 text-xs text-[#c7dad9]/85 flex items-center gap-1 truncate">
                <MapPin className="w-3.5 h-3.5 text-[#ffc300] shrink-0" />
                <span className="truncate">
                  {candidate.area
                    ? `${candidate.area}, ${candidate.cityName}`
                    : candidate.cityName}
                </span>
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full bg-[#6dff9c]/15 border border-[#6dff9c]/35 px-3 py-1 text-xs font-bold text-[#6dff9c] shrink-0">
            <Sparkles className="w-3 h-3" />
            <span>{candidate.compatibilityScore}% Fit</span>
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
        <div className="space-y-3.5">
          {/* Structured 2-column stat strip */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
              <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-[#7c828c]">
                Verified Skill
              </span>
              <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[#eef0f3] truncate">
                {candidate.isRatingVerified ||
                (candidate.hostSkillCount && candidate.hostSkillCount > 0) ? (
                  <ShieldCheck className="w-3.5 h-3.5 text-[#6dff9c] shrink-0" />
                ) : (
                  <ShieldAlert className="w-3.5 h-3.5 text-[#ffc300] shrink-0" />
                )}
                <span className="truncate">{skillLabel}</span>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
              <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-[#7c828c]">
                {isTeam ? "Sport & Exp" : "Play Style"}
              </span>
              <span className="mt-1 block text-xs font-semibold text-[#eef0f3] truncate">
                {isTeam
                  ? `${sport.replace(/_/g, " ")} · `
                  : `${candidate.dominantHand === "LEFT" ? "Left-hand" : "Right-hand"} · `}
                {candidate.matchesPlayed} {candidate.matchesPlayed === 1 ? "match" : "matches"}
              </span>
            </div>
          </div>

          {/* Match reasons */}
          {candidate.aiReasons.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {candidate.aiReasons.map((r) => (
                <span
                  key={r}
                  className="rounded-full bg-white/[0.05] border border-white/12 px-3 py-1 text-[11px] font-semibold text-[#c7dad9]"
                >
                  {r}
                </span>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={sent || sending}
          onClick={() => onSendInvite(candidate)}
          className={`w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full text-sm font-bold transition-all cursor-pointer ${
            sent
              ? "bg-[#6dff9c]/15 text-[#6dff9c] border border-[#6dff9c]/35 cursor-default"
              : "bg-gradient-to-r from-[#ffc300] to-[#ff9f00] hover:brightness-110 text-[#06070a] shadow-[0_8px_24px_rgba(255,180,0,0.25)] disabled:opacity-50"
          }`}
        >
          {sent ? (
            <>
              <Check className="w-4 h-4" />
              <span>Invite Sent</span>
            </>
          ) : (
            <>
              <span>{sending ? "Sending..." : "Invite to Pair Up"}</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
