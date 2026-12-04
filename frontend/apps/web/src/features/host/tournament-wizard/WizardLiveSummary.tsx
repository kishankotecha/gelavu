"use client";

import React from "react";
import { ShieldCheck } from "lucide-react";
import type { VenueSelection } from "@/types/venue";

interface WizardLiveSummaryProps {
  step: 1 | 2 | 3;
  setStep: (s: 1 | 2 | 3) => void;
  title: string;
  effectiveTier: string;
  isMultiDay: boolean;
  startDate: string;
  endDate: string;
  venue: VenueSelection | null;
  courtsBooked: string;
  selectedCategories: string[];
  entryFee: string;
  prizePool: string;
  hostNet: number;
  isSubmitting: boolean;
  isEditMode: boolean;
  isAdminReview: boolean;
  onPrimaryAction: () => void;
}

export function WizardLiveSummary(p: WizardLiveSummaryProps) {
  const readiness = Math.round(
    ((Number(Boolean(p.title.trim())) +
      Number(Boolean(p.venue)) +
      Number(p.selectedCategories.length > 0)) /
      3) *
      100
  );

  return (
    <div className="w-full lg:w-[350px] xl:w-[365px] shrink-0 lg:sticky lg:top-20">
      <div className="relative overflow-hidden bg-gradient-to-b from-[#0F1A26] via-navy to-[#0B131D] text-white rounded-2xl p-5 border border-white/10 shadow-xl space-y-3.5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-14 -right-14 h-36 w-36 rounded-full bg-coral/15 blur-3xl"
        />

        <div className="relative z-10 space-y-2 pb-2.5 border-b border-white/10">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              LIVE SUMMARY
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                p.venue
                  ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/30"
                  : "bg-coral/15 text-coral border-coral/30"
              }`}
            >
              {p.venue ? "Ready" : `Step ${p.step}/3`}
            </span>
          </div>
          <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-coral to-amber-300 transition-all duration-300"
              style={{ width: `${readiness}%` }}
            />
          </div>
        </div>

        <div className="relative z-10 rounded-xl bg-white/[0.06] border border-white/10 p-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center rounded-md bg-coral/20 border border-coral/30 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-coral truncate max-w-[140px]">
              {p.effectiveTier}
            </span>
            <span className="text-[10px] font-semibold text-slate-300 shrink-0">
              {p.isMultiDay ? `${p.startDate} → ${p.endDate}` : p.startDate}
            </span>
          </div>
          <h3 className="text-sm font-extrabold text-white leading-snug line-clamp-2">
            {p.title || "Untitled Championship"}
          </h3>
          <div className="pt-1.5 border-t border-white/10 flex items-center justify-between gap-2 text-[11px]">
            <span className="text-slate-400 shrink-0">Venue</span>
            {p.venue ? (
              <span className="font-bold text-white truncate text-right" title={`${p.venue.name} · ${p.venue.area}`}>
                {p.venue.name}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => p.setStep(2)}
                className="text-[11px] font-bold text-coral underline underline-offset-2 hover:text-white cursor-pointer"
              >
                + Pick venue
              </button>
            )}
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-3 gap-2">
          <MetricBox label="Courts" value={p.courtsBooked} />
          <MetricBox label="Divisions" value={String(p.selectedCategories.length)} />
          <MetricBox label="Entry" value={`₹${(parseInt(p.entryFee, 10) || 0).toLocaleString("en-IN")}`} mono />
        </div>

        <div className="relative z-10 rounded-xl bg-gradient-to-r from-coral/20 via-coral/10 to-amber-400/10 border border-coral/30 p-3 flex items-center justify-between gap-2">
          <div>
            <span className="text-[9px] font-black uppercase tracking-wider text-coral block">
              Total Cash Prize
            </span>
            <span className="text-lg font-black font-mono text-white">
              ₹{(parseInt(p.prizePool, 10) || 0).toLocaleString("en-IN")}
            </span>
          </div>
          <div className="text-right">
            <span className="text-[9px] font-semibold text-slate-300 block">Est. Net</span>
            <span className={`text-xs font-extrabold font-mono ${p.hostNet >= 0 ? "text-emerald-300" : "text-coral"}`}>
              {p.hostNet >= 0 ? `+₹${p.hostNet.toLocaleString("en-IN")}` : `-₹${Math.abs(p.hostNet).toLocaleString("en-IN")}`}
            </span>
          </div>
        </div>

        {p.selectedCategories.length > 0 && (
          <div className="relative z-10 flex flex-wrap gap-1">
            {p.selectedCategories.slice(0, 3).map((cat) => (
              <span key={cat} className="rounded-full bg-white/[0.08] border border-white/10 px-2 py-0.5 text-[9px] font-bold text-slate-200 truncate max-w-[140px]">
                {cat}
              </span>
            ))}
            {p.selectedCategories.length > 3 && (
              <span className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[9px] font-semibold text-slate-400">
                +{p.selectedCategories.length - 3} more
              </span>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={p.onPrimaryAction}
          disabled={p.isSubmitting}
          className={`relative z-10 w-full py-2.5 px-4 rounded-xl text-xs font-black transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
            p.isAdminReview
              ? "bg-emerald-500 hover:bg-emerald-400 text-navy shadow-[0_6px_18px_rgba(16,185,129,0.3)]"
              : "bg-coral hover:brightness-105 active:scale-[0.99] text-navy shadow-[0_6px_18px_rgba(255,104,91,0.3)]"
          }`}
        >
          {p.isAdminReview
            ? "Approve & Go Live"
            : p.isEditMode
            ? "Save tournament changes"
            : "Publish & launch entries"}
        </button>

        <div className="relative z-10 flex items-center justify-center text-[10px] text-slate-400 font-medium">
          <span className="flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-coral" />
            <span>100% escrow protected · Direct payout</span>
          </span>
        </div>
      </div>
    </div>
  );
}

function MetricBox({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="rounded-lg bg-white/[0.05] border border-white/[0.08] py-2 px-1.5 text-center">
      <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
      <p className={`mt-0.5 text-xs font-black text-white ${mono ? "font-mono" : ""}`}>{value}</p>
    </div>
  );
}
