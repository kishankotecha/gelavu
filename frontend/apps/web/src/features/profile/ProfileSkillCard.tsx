"use client";

import React from "react";
import { Activity, Check, Flame, Hand } from "lucide-react";
import {
  PLAYING_LEVEL_OPTIONS,
  PREFERRED_CATEGORY_OPTIONS,
  type BackendDominantHand,
  type BackendPlayingLevel,
} from "./types";

interface ProfileSkillCardProps {
  playingLevel: BackendPlayingLevel;
  onChangeLevel: (level: BackendPlayingLevel) => void;
  dominantHand: BackendDominantHand;
  onChangeHand: (hand: BackendDominantHand) => void;
  playStyle: string;
  onChangePlayStyle: (val: string) => void;
  preferredCategories: string[];
  onToggleCategory: (cat: string) => void;
  hostSkillAvg?: number | null;
  hostSkillCount?: number;
  partnerSkillAvg?: number | null;
  partnerSkillCount?: number;
}

export function ProfileSkillCard({
  playingLevel,
  onChangeLevel,
  dominantHand,
  onChangeHand,
  playStyle,
  onChangePlayStyle,
  preferredCategories,
  onToggleCategory,
  hostSkillAvg,
  hostSkillCount = 0,
  partnerSkillAvg,
  partnerSkillCount = 0,
}: ProfileSkillCardProps) {
  return (
    <section className="rounded-3xl bg-gradient-to-br from-[#131726] to-[#090b10] border border-white/15 p-5 sm:p-7 shadow-[0_24px_65px_rgba(0,0,0,0.5)] space-y-6 text-[#eef0f3]">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#ffc300]">
          <Activity className="w-4 h-4" />
          <span>Skill &amp; Play DNA</span>
        </span>
        <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight mt-1">
          Competitive Profile
        </h2>
        <p className="text-sm text-[#c7dad9] mt-1">
          {hostSkillCount > 0 && hostSkillAvg != null
            ? `Career host average ${Number(hostSkillAvg).toFixed(1)} / 5 across ${hostSkillCount} rating${hostSkillCount === 1 ? "" : "s"}. This follows you into every later tournament.`
            : partnerSkillCount > 0 && partnerSkillAvg != null
              ? `Career partner average ${Number(partnerSkillAvg).toFixed(1)} / 5. This follows you into every later tournament.`
              : "Your self-assessed tier is a starting hint. After events, host averages become the career rating used in every later tournament."}
          {hostSkillCount > 0 && partnerSkillCount > 0 && partnerSkillAvg != null
            ? ` Doubles partners average ${Number(partnerSkillAvg).toFixed(1)} / 5.`
            : ""}
        </p>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2.5">
          <label className="text-xs font-bold uppercase tracking-wider text-[#b4bac3]">
            Skill Tier
          </label>
          <span className="text-[11px] font-semibold text-[#9aa0a9] sm:hidden">
            Swipe tiers →
          </span>
        </div>
        <div className="flex gap-2.5 overflow-x-auto pb-1 snap-x sm:grid sm:grid-cols-5 sm:overflow-visible sm:pb-0">
          {PLAYING_LEVEL_OPTIONS.map((tier) => {
            const active = playingLevel === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => onChangeLevel(tier.id)}
                className={`min-w-[140px] sm:min-w-0 snap-start rounded-2xl border p-3.5 text-left transition-all cursor-pointer shrink-0 ${
                  active
                    ? "border-[#ffc300] bg-[#ffc300]/12 text-white shadow-[0_8px_24px_rgba(255,195,0,0.14)]"
                    : "border-white/12 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06] text-[#c7dad9]"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-sm font-bold text-white">{tier.label}</span>
                  {active && <Check className="w-4 h-4 text-[#ffc300] stroke-[3]" />}
                </div>
                <p
                  className={`text-xs mt-1 font-bold ${
                    active ? "text-[#ffc300]" : "text-[#9aa0a9]"
                  }`}
                >
                  ELO {tier.band}
                </p>
                <p
                  className={`text-xs mt-1 leading-snug ${
                    active ? "text-[#eef0f3]" : "text-[#9aa0a9]"
                  }`}
                >
                  {tier.hint}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#b4bac3] mb-2">
            <Hand className="w-3.5 h-3.5 text-[#ffc300]" />
            <span>Dominant Hand</span>
          </label>
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#06070a] p-1 border border-white/12">
            {(["RIGHT", "LEFT"] as const).map((hand) => (
              <button
                key={hand}
                type="button"
                onClick={() => onChangeHand(hand)}
                className={`min-h-[40px] rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  dominantHand === hand
                    ? "bg-[#ffc300] text-[#06070a]"
                    : "text-[#b4bac3] hover:text-white"
                }`}
              >
                {hand === "RIGHT" ? "Right-handed" : "Left-handed"}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#b4bac3] mb-2">
            <Flame className="w-3.5 h-3.5 text-[#ffc300]" />
            <span>Play Style</span>
          </label>
          <input
            type="text"
            maxLength={100}
            value={playStyle}
            onChange={(e) => onChangePlayStyle(e.target.value)}
            placeholder="e.g. Aggressive smasher, net control"
            className="w-full min-h-[48px] rounded-2xl border border-white/15 bg-[#06070a] px-4 text-sm font-semibold text-[#eef0f3] placeholder:text-[#7c828c] focus:border-[#ffc300] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-[#b4bac3] mb-2.5">
          Preferred Categories
        </label>
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
          {PREFERRED_CATEGORY_OPTIONS.map((cat) => {
            const selected = preferredCategories.includes(cat);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onToggleCategory(cat)}
                className={`min-h-[40px] inline-flex items-center justify-center sm:justify-start gap-1.5 rounded-xl sm:rounded-full border px-3.5 py-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  selected
                    ? "border-[#ffc300] bg-[#ffc300]/15 text-[#ffc300]"
                    : "border-white/12 bg-white/[0.03] text-[#c7dad9] hover:border-white/25 hover:text-white"
                }`}
              >
                {selected && <Check className="w-3.5 h-3.5 stroke-[3] shrink-0" />}
                <span className="truncate">{cat}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
