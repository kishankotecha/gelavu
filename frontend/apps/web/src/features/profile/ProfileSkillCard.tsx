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
    <section className="rounded-3xl bg-white border border-slate-200/80 p-5 sm:p-7 shadow-xs space-y-5">
      <div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-coral">
          <Activity className="w-3.5 h-3.5" />
          <span>Skill &amp; Play DNA</span>
        </span>
        <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight mt-0.5">
          Competitive Profile
        </h2>
        <p className="text-xs text-slate-500 mt-1">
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
        <div className="flex items-center justify-between mb-2">
          <label className="text-[11px] font-extrabold uppercase tracking-wider text-navy/70">
            Skill Tier
          </label>
          <span className="text-[10px] font-semibold text-navy/45 sm:hidden">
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
                className={`min-w-[132px] sm:min-w-0 snap-start rounded-2xl border p-3 text-left transition-all cursor-pointer shrink-0 ${
                  active
                    ? "border-emerald-500 bg-emerald-50/80 text-slate-900 shadow-2xs ring-1 ring-emerald-500/30"
                    : "border-slate-200 bg-slate-50/60 hover:bg-slate-100/70 text-slate-700"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-black">{tier.label}</span>
                  {active && <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3]" />}
                </div>
                <p
                  className={`text-[10px] mt-1 font-bold ${
                    active ? "text-emerald-700" : "text-slate-400"
                  }`}
                >
                  ELO {tier.band}
                </p>
                <p
                  className={`text-[10px] mt-1 leading-snug ${
                    active ? "text-slate-600" : "text-slate-500"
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
          <label className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-navy/70 mb-2">
            <Hand className="w-3.5 h-3.5 text-coral" />
            <span>Dominant Hand</span>
          </label>
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100/80 p-1 border border-slate-200/70">
            {(["RIGHT", "LEFT"] as const).map((hand) => (
              <button
                key={hand}
                type="button"
                onClick={() => onChangeHand(hand)}
                className={`min-h-[38px] rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                  dominantHand === hand
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {hand === "RIGHT" ? "Right-handed" : "Left-handed"}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-navy/70 mb-2">
            <Flame className="w-3.5 h-3.5 text-coral" />
            <span>Play Style</span>
          </label>
          <input
            type="text"
            maxLength={100}
            value={playStyle}
            onChange={(e) => onChangePlayStyle(e.target.value)}
            placeholder="e.g. Aggressive smasher, net control"
            className="w-full min-h-[44px] rounded-2xl border border-navy/15 bg-[#F8F5EF]/70 px-3.5 text-[15px] sm:text-xs font-semibold text-navy placeholder:text-navy/35 focus:bg-white focus:border-navy focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-[11px] font-extrabold uppercase tracking-wider text-navy/70 mb-2">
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
                className={`min-h-[40px] inline-flex items-center justify-center sm:justify-start gap-1.5 rounded-xl sm:rounded-full border px-3 py-2 text-xs font-bold transition-all cursor-pointer ${
                  selected
                    ? "border-coral bg-coral/10 text-coral"
                    : "border-navy/12 bg-[#F8F5EF] text-navy/70 hover:border-navy/25"
                }`}
              >
                {selected && <Check className="w-3 h-3 stroke-[3] shrink-0" />}
                <span className="truncate">{cat}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
