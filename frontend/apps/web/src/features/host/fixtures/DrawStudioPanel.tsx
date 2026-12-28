"use client";

import React from "react";
import { ShieldCheck, Sparkles, Trophy } from "lucide-react";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import { InfoTip } from "@/components/ui/InfoTip";
import {
  TOURNAMENT_FORMAT_OPTIONS,
  type TournamentFormatCode,
} from "@/features/host/tournament-wizard/constants";

export interface PastTournamentOption {
  id: string;
  title: string;
}

interface DrawStudioPanelProps {
  seedingMode: "past_tournament" | "state_national";
  setSeedingMode: (m: "past_tournament" | "state_national") => void;
  format: TournamentFormatCode;
  setFormat: (f: TournamentFormatCode) => void;
  pastTournaments: PastTournamentOption[];
  pastTournamentId: string;
  setPastTournamentId: (id: string) => void;
  teamCount: number;
  isLocked: boolean;
  generating: boolean;
  onGenerate: () => void;
  customFormatLabel?: string | null;
  drawProof: {
    verifiableSeed: string;
    proofHash: string;
    seedingMode: string;
    format: string;
    generatedAt: string;
  } | null;
}

export function DrawStudioPanel(p: DrawStudioPanelProps) {
  return (
    <section className="rounded-2xl border border-[#E2E8E5] bg-white p-5 sm:p-6 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E8E5]">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-[#059669]">
            <Trophy className="w-3.5 h-3.5" /> Impartial Draw Engine
          </span>
          <h2 className="text-base font-black text-[#0F172A] mt-0.5">
            Ready Pairs &amp; Singles Seeding ({p.teamCount} Teams / Players)
          </h2>
        </div>

        <button
          type="button"
          disabled={p.isLocked || p.generating || p.teamCount < 2}
          onClick={p.onGenerate}
          className="inline-flex items-center gap-2 rounded-full bg-[#0F1722] hover:bg-[#1E293B] text-white px-5 py-2.5 text-xs font-bold shadow-sm cursor-pointer disabled:opacity-40 shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#34D399]" />
          <span>{p.generating ? "Generating..." : "Generate Impartial Fixtures"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Seeding Logic Selector */}
        <div className="space-y-2">
          <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 inline-flex items-center gap-1.5 mb-1">
            <span>1. Seeding Logic (Zero Partiality)</span>
            <InfoTip
              title="What is Seeding?"
              text="Strong players are placed on opposite sides of the chart so the best players don't knock each other out in Round 1. Everyone else is shuffled fairly."
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => p.setSeedingMode("state_national")}
              className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                p.seedingMode === "state_national"
                  ? "border-[#059669] bg-[#ECFDF5]/60 ring-1 ring-[#059669]/20"
                  : "border-[#E2E8E5] bg-[#F5F7F6] hover:bg-white"
              }`}
            >
              <strong className="block text-xs font-extrabold text-[#0F172A]">
                State / National Rules
              </strong>
              <span className="text-[11px] text-slate-500 block mt-0.5">
                BWF/BAI serpentine pools, pole separation &amp; top-seed Byes
              </span>
            </button>

            <button
              type="button"
              onClick={() => p.setSeedingMode("past_tournament")}
              className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                p.seedingMode === "past_tournament"
                  ? "border-[#059669] bg-[#ECFDF5]/60 ring-1 ring-[#059669]/20"
                  : "border-[#E2E8E5] bg-[#F5F7F6] hover:bg-white"
              }`}
            >
              <strong className="block text-xs font-extrabold text-[#0F172A]">
                Past Tournament Seeds
              </strong>
              <span className="text-[11px] text-slate-500 block mt-0.5">
                Auto-seed winners/finalists from a previous event, shuffle rest
              </span>
            </button>
          </div>

          {p.seedingMode === "past_tournament" && (
            <div className="pt-2">
              <CustomDropdown
                value={p.pastTournamentId}
                onChange={p.setPastTournamentId}
                options={
                  p.pastTournaments.length > 0
                    ? p.pastTournaments.map((t) => ({ value: t.id, label: t.title, badge: "Past" }))
                    : [{ value: "", label: "No past tournaments available", badge: "Empty" }]
                }
              />
            </div>
          )}
        </div>

        {/* Bracket Format Selector */}
        <div className="space-y-2">
          <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 inline-flex items-center gap-1.5 mb-1">
            <span>2. Competition Format</span>
            <InfoTip
              title="Which Format Should I Pick?"
              text="Pools + Knockout lets everyone play group matches first, then top 2 reach Semi-Finals. Knockout means lose once and you're out. Round Robin means everyone plays everyone."
            />
          </label>
          <CustomDropdown
            value={p.format}
            onChange={(val) => p.setFormat(val as TournamentFormatCode)}
            options={TOURNAMENT_FORMAT_OPTIONS.filter((f) => f.value !== "__CUSTOM_FORMAT__").map((f) => ({
              value: f.value,
              label: f.label,
              badge: f.badge,
              description: f.desc,
            }))}
          />
          {p.customFormatLabel && (
            <p className="text-[11px] font-semibold text-[#FF5A47] bg-[#FFF5F3] border border-[#FF5A47]/20 rounded-lg px-2.5 py-1.5">
              Tournament created with custom format <strong>{p.customFormatLabel}</strong> — mapped to this closest bracket engine (you can switch anytime before locking).
            </p>
          )}
          <p className="text-[11px] text-slate-500 pt-1">
            {TOURNAMENT_FORMAT_OPTIONS.find((f) => f.value === p.format)?.desc}
          </p>
        </div>
      </div>

      {p.drawProof && (
        <div className="inline-flex items-center gap-2 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3.5 py-1.5 text-xs font-bold text-[#065F46]">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>
            Official Draw Generated ·{" "}
            {p.drawProof.seedingMode === "past_tournament"
              ? "Past Tournament Seeding"
              : "State / National Rules"}
          </span>
        </div>
      )}
    </section>
  );
}
