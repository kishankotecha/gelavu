"use client";

import React from "react";
import { BarChart3, Check, Dices } from "lucide-react";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import {
  ChampionIcon,
  DivisionBadge,
  RunnerUpIcon,
  SemiFinalIcon,
} from "@/components/common/DivisionBadge";
import {
  DIVISION_CATALOGUE,
  SCORING_OPTIONS,
  SHUTTLECOCK_OPTIONS,
  TOURNAMENT_FORMAT_OPTIONS,
  type TournamentFormatCode,
} from "./constants";

interface StepPrizeDivisionsProps {
  selectedCategories: string[];
  setSelectedCategories: React.Dispatch<React.SetStateAction<string[]>>;
  toggleCategory: (id: string) => void;
  customDivision: string;
  setCustomDivision: (v: string) => void;
  scoringPreset: string;
  setScoringPreset: (v: string) => void;
  matchShuttlecock: string;
  setMatchShuttlecock: (v: string) => void;
  maxTeams: string;
  setMaxTeams: (v: string) => void;
  entryFee: string;
  setEntryFee: (v: string) => void;
  prizePool: string;
  setPrizePool: (v: string) => void;
  winnerShare: string;
  setWinnerShare: (v: string) => void;
  runnerUpShare: string;
  setRunnerUpShare: (v: string) => void;
  semiFinalShare: string;
  setSemiFinalShare: (v: string) => void;
  venueCost: string;
  setVenueCost: (v: string) => void;
  projectedGross: number;
  hostNet: number;
  drawEngine: "wheel" | "standard";
  setDrawEngine: (v: "wheel" | "standard") => void;
  fixtureFormat: TournamentFormatCode;
  setFixtureFormat: (v: TournamentFormatCode) => void;
  soloPlayerPairing: boolean;
  setSoloPlayerPairing: (v: boolean) => void;
  circuitRatingPoints: boolean;
  setCircuitRatingPoints: (v: boolean) => void;
}

export function StepPrizeDivisions(p: StepPrizeDivisionsProps) {
  const addCustomDivision = () => {
    const trimmed = p.customDivision.trim();
    if (trimmed && !p.selectedCategories.includes(trimmed)) {
      p.setSelectedCategories((prev) => [...prev, trimmed]);
      p.setCustomDivision("");
    }
  };

  const syncPrizeFromSplits = (w: string, r: string, s: string) => {
    const total = (parseInt(w, 10) || 0) + (parseInt(r, 10) || 0) + (parseInt(s, 10) || 0);
    p.setPrizePool(String(total));
  };

  return (
    <div className="space-y-5 animate-[fade-up_0.25s_ease-out]">
      {/* Card 4: Divisions & Rules */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <SectionHead num={4} title="Divisions & rules" sub="Categories and official scoring" />
          <span className="px-2.5 py-0.5 rounded-full bg-coral/10 border border-coral/40 text-navy text-[10px] font-bold">
            {p.selectedCategories.length} active
          </span>
        </div>

        <div className="space-y-4 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {DIVISION_CATALOGUE.map((div) => {
              const isSelected = p.selectedCategories.includes(div.id);
              return (
                <button
                  key={div.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => p.toggleCategory(div.id)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 text-left w-full ${
                    isSelected
                      ? "border-slate-950 bg-coral/10/20 ring-1 ring-slate-950/10 shadow-xs"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="shrink-0">
                      <DivisionBadge code={div.code} />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-slate-900 block truncate">{div.title}</span>
                      <span className="text-[11px] text-slate-400 truncate block">{div.subtitle}</span>
                    </div>
                  </div>
                  {isSelected ? (
                    <div className="w-5 h-5 rounded-full bg-slate-950 text-white flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </div>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-[11px] font-semibold text-slate-700 shrink-0">
                      Add
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <input
              type="text"
              value={p.customDivision}
              onChange={(e) => p.setCustomDivision(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addCustomDivision();
                }
              }}
              placeholder="Add your own division (e.g. U-15 Boys Singles, 45+ Doubles)"
              className="flex-1 h-9 px-3.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-coral/40 focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              disabled={!p.customDivision.trim()}
              onClick={addCustomDivision}
              className="h-9 px-4 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-40 cursor-pointer shrink-0"
            >
              + Add division
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
            <div>
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1">
                SCORING PRESET
              </label>
              <CustomDropdown value={p.scoringPreset} onChange={p.setScoringPreset} options={SCORING_OPTIONS} />
            </div>
            <div>
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1">
                MATCH SHUTTLECOCK
              </label>
              <CustomDropdown value={p.matchShuttlecock} onChange={p.setMatchShuttlecock} options={SHUTTLECOCK_OPTIONS} />
            </div>
          </div>
        </div>
      </section>

      {/* Card 5: Entry Fees & Prize Pool */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <SectionHead num={5} title="Entry fees & prize pool" sub="Slots, ticket price and podium payouts" />

        <div className="space-y-4 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1">
                MAX TEAMS
              </label>
              <input
                type="number"
                min="4"
                max="128"
                value={p.maxTeams}
                onChange={(e) => p.setMaxTeams(e.target.value)}
                required
                className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 focus:border-coral/30 focus:outline-none"
              />
            </div>

            <RupeeInput label="ENTRY FEE / TEAM" value={p.entryFee} min="100" step="50" onChange={p.setEntryFee} />
            <RupeeInput
              label="TOTAL PRIZE POOL"
              value={p.prizePool}
              min="0"
              step="1"
              onChange={(val) => {
                p.setPrizePool(val);
                const total = parseInt(val, 10) || 0;
                const c = Math.round(total * 0.6);
                const r = Math.round(total * 0.25);
                p.setWinnerShare(String(c));
                p.setRunnerUpShare(String(r));
                p.setSemiFinalShare(String(Math.max(0, total - c - r)));
              }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <PodiumInput
              icon={<ChampionIcon />}
              label="Champion"
              ariaLabel="Champion prize amount"
              value={p.winnerShare}
              tone="coral"
              onChange={(val) => {
                p.setWinnerShare(val);
                syncPrizeFromSplits(val, p.runnerUpShare, p.semiFinalShare);
              }}
            />
            <PodiumInput
              icon={<RunnerUpIcon />}
              label="Runner-up"
              ariaLabel="Runner-up prize amount"
              value={p.runnerUpShare}
              tone="slate"
              onChange={(val) => {
                p.setRunnerUpShare(val);
                syncPrizeFromSplits(p.winnerShare, val, p.semiFinalShare);
              }}
            />
            <PodiumInput
              icon={<SemiFinalIcon />}
              label="Semi-finalists"
              ariaLabel="Semi-finalists prize amount"
              value={p.semiFinalShare}
              tone="amber"
              onChange={(val) => {
                p.setSemiFinalShare(val);
                syncPrizeFromSplits(p.winnerShare, p.runnerUpShare, val);
              }}
            />
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-slate-500 font-medium">
              Projected gross{" "}
              <strong className="text-slate-800 font-mono">₹{p.projectedGross.toLocaleString("en-IN")}</strong>
            </span>
            <label className="flex items-center gap-1.5 text-slate-500 font-medium">
              <span>Your venue cost:</span>
              <span className="font-semibold text-slate-700">₹</span>
              <input
                type="number"
                min="0"
                step="1"
                value={p.venueCost}
                onChange={(e) => p.setVenueCost(e.target.value)}
                className="w-24 h-7 px-2 rounded-lg border border-slate-200 bg-white font-mono text-xs font-bold text-slate-800 focus:border-coral/30 focus:outline-none"
              />
            </label>
            {p.hostNet < 0 ? (
              <span className="text-coral bg-cream border border-coral px-3 py-1 rounded-full text-[11px] font-bold flex items-center gap-1">
                <span>⚠</span>
                <span>Host net -₹{Math.abs(p.hostNet).toLocaleString("en-IN")} · raise fee or cut prizes</span>
              </span>
            ) : (
              <span className="text-navy bg-cream border border-navy/20 px-3 py-1 rounded-full text-[11px] font-bold flex items-center gap-1">
                <span>✓</span>
                <span>Host net +₹{p.hostNet.toLocaleString("en-IN")} · sustainable margin</span>
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Card 6: Draw Engine & Tournament Format */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <SectionHead num={6} title="Tournament format & draw engine" sub="Competition format, pairing method and live scoring" />
        <div className="space-y-3.5 pt-1">
          <div>
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1">
              COMPETITION FORMAT *
            </label>
            <CustomDropdown
              value={p.fixtureFormat}
              onChange={(val) => p.setFixtureFormat(val as TournamentFormatCode)}
              options={TOURNAMENT_FORMAT_OPTIONS.map((f) => ({
                value: f.value,
                label: f.label,
                badge: f.badge,
              }))}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { id: "wheel" as const, title: "Live picker-wheel draw", sub: "Transparent spin, server-verified result.", icon: Dices },
              { id: "standard" as const, title: "Ranked seeding", sub: "Top seeds at opposite poles.", icon: BarChart3 },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = p.drawEngine === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => p.setDrawEngine(opt.id)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer text-left w-full ${
                    active ? "border-slate-950 bg-coral/10/20 ring-1 ring-slate-950/10 shadow-xs" : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-slate-900" />
                    <span className="text-xs font-bold text-slate-900">{opt.title}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">{opt.sub}</p>
                </button>
              );
            })}
          </div>

          {[
            { checked: p.soloPlayerPairing, set: p.setSoloPlayerPairing, title: "Solo player pair matching", sub: "Solo sign-ups get paired on draw morning" },
            { checked: p.circuitRatingPoints, set: p.setCircuitRatingPoints, title: "Circuit rating points", sub: "Winners earn city ranking points" },
          ].map((chk) => (
            <label
              key={chk.title}
              className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 cursor-pointer transition-colors hover:bg-slate-100/60"
            >
              <input
                type="checkbox"
                checked={chk.checked}
                onChange={(e) => chk.set(e.target.checked)}
                className="w-4 h-4 rounded text-slate-950 accent-slate-950"
              />
              <div>
                <span className="text-xs font-bold text-slate-900 block leading-tight">{chk.title}</span>
                <span className="text-[11px] text-slate-500">{chk.sub}</span>
              </div>
            </label>
          ))}
        </div>
      </section>
    </div>
  );
}

function SectionHead({ num, title, sub }: { num: number; title: string; sub: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-7 h-7 rounded-lg bg-slate-950 text-white font-bold text-xs flex items-center justify-center shrink-0">
        {num}
      </div>
      <div>
        <h2 className="text-sm font-bold text-slate-900 leading-tight">{title}</h2>
        <p className="text-[11px] text-slate-400">{sub}</p>
      </div>
    </div>
  );
}

function RupeeInput({
  label,
  value,
  min,
  step,
  onChange,
}: {
  label: string;
  value: string;
  min: string;
  step: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1">
        {label}
      </label>
      <div className="relative">
        <span className="text-xs text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 font-semibold">₹</span>
        <input
          type="number"
          min={min}
          step={step}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required
          className="w-full h-10 pl-7 pr-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 focus:border-coral/30 focus:outline-none"
        />
      </div>
    </div>
  );
}

function PodiumInput({
  icon,
  label,
  ariaLabel,
  value,
  tone,
  onChange,
}: {
  icon: React.ReactNode;
  label: string;
  ariaLabel: string;
  value: string;
  tone: "coral" | "slate" | "amber";
  onChange: (v: string) => void;
}) {
  const wrap =
    tone === "coral"
      ? "bg-coral/5 border-coral/30"
      : tone === "amber"
      ? "bg-amber-50/70 border-amber-200"
      : "bg-slate-50 border-slate-200";
  const border =
    tone === "coral" ? "border-coral/30" : tone === "amber" ? "border-amber-200" : "border-slate-200";
  return (
    <div className={`p-3.5 rounded-xl border space-y-1.5 ${wrap}`}>
      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
        {icon}
        <span>{label}</span>
      </div>
      <div className="relative">
        <span className="text-sm font-extrabold text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 font-mono">
          ₹
        </span>
        <input
          type="number"
          min="0"
          step="1"
          aria-label={ariaLabel}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full h-9 pl-6 pr-2.5 rounded-lg border bg-white text-sm font-extrabold text-slate-900 font-mono focus:border-coral focus:outline-none ${border}`}
        />
      </div>
    </div>
  );
}
