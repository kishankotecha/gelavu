"use client";

import React from "react";
import { Bell, Clock, Play, Square, Sparkles } from "lucide-react";
import type {
  CourtReadyAlert,
  MatchPrediction,
  MatchTimingRecord,
  PaceSummary,
} from "@/lib/matchTimingStore";

export function AiPaceBanner({ pace }: { pace: PaceSummary }) {
  return (
    <div className="rounded-2xl border border-navy/15 bg-navy text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
      <div className="flex items-center gap-2.5">
        <span className="grid h-8 w-8 place-items-center rounded-xl bg-coral/20 text-coral border border-coral/30">
          <Sparkles className="h-4 w-4" />
        </span>
        <div>
          <p className="text-xs font-black tracking-tight text-white">
            AI Match Timing Predictor · Avg Pace {pace.avgMinutes} mins/match
          </p>
          <p className="text-[11px] text-slate-300">
            {pace.confidenceLabel} ({pace.currentTournamentSamples} this event ·{" "}
            {pace.historicalSamples} historical)
          </p>
        </div>
      </div>

      <span
        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
          pace.confidenceLevel === "high"
            ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/30"
            : pace.confidenceLevel === "medium"
            ? "bg-amber-500/15 text-amber-300 border-amber-400/30"
            : "bg-white/10 text-slate-300 border-white/15"
        }`}
      >
        {pace.confidenceLevel === "high"
          ? "Live AI Calibrated"
          : pace.confidenceLevel === "medium"
          ? "Learning Pace"
          : "Baseline 22m"}
      </span>
    </div>
  );
}

export function MatchTimingActionStrip({
  status,
  timing,
  prediction,
  alert,
  onStart,
  onEnd,
  onNotify,
}: {
  status: string;
  timing?: MatchTimingRecord;
  prediction?: MatchPrediction;
  alert?: CourtReadyAlert;
  onStart: () => void;
  onEnd: () => void;
  onNotify: () => void;
}) {
  const isLive = timing?.status === "LIVE" || status === "LIVE";
  const isDone = timing?.status === "COMPLETED" || status === "COMPLETED";

  const elapsedMin =
    isLive && timing?.startedAt
      ? Math.max(0, Math.floor((Date.now() - timing.startedAt) / 60_000))
      : 0;

  if (isDone) {
    return (
      <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between text-[10px] text-emerald-700 font-bold">
        <span>Completed{timing?.durationMinutes ? ` · ${timing.durationMinutes}m` : ""}</span>
        <span>Logged to AI pace ✓</span>
      </div>
    );
  }

  return (
    <div className="pt-2 border-t border-slate-100 space-y-1.5">
      <div className="flex items-center justify-between text-[10px]">
        {isLive ? (
          <span className="inline-flex items-center gap-1 font-bold text-rose-600">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
            Live · {elapsedMin}m elapsed
          </span>
        ) : prediction ? (
          <span className="inline-flex items-center gap-1 font-semibold text-slate-600">
            <Clock className="h-3 w-3 text-coral" />
            AI Est: {prediction.formattedTime} (~{prediction.etaMinutes}m)
          </span>
        ) : (
          <span className="text-slate-400">Queued</span>
        )}

        {alert && (
          <span className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700">
            Alert sent ✓
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        {!isLive ? (
          <button
            type="button"
            onClick={onStart}
            className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2 py-1 text-[10px] font-bold text-white transition-colors cursor-pointer"
          >
            <Play className="h-2.5 w-2.5 fill-current" />
            <span>Start Match</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onEnd}
            className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-rose-600 hover:bg-rose-700 px-2 py-1 text-[10px] font-bold text-white transition-colors cursor-pointer"
          >
            <Square className="h-2.5 w-2.5 fill-current" />
            <span>End Match</span>
          </button>
        )}

        {!isLive && (
          <button
            type="button"
            onClick={onNotify}
            title="Notify players to report in 5–10 mins"
            className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-coral/40 bg-coral/10 hover:bg-coral hover:text-white px-2 py-1 text-[10px] font-bold text-coral transition-colors cursor-pointer"
          >
            <Bell className="h-2.5 w-2.5" />
            <span>{alert ? "Re-notify (5-10m)" : "Notify (5-10m)"}</span>
          </button>
        )}
      </div>
    </div>
  );
}
