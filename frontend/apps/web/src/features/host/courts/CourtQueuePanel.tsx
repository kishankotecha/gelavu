"use client";

import React, { useState } from "react";
import { Layers, Sparkles } from "lucide-react";

export interface QueueMatchRow {
  id: string;
  matchNumber?: number;
  round: string;
  category: string;
  team1: string;
  team2: string;
  court: string;
  status: "UPCOMING" | "LIVE" | "COMPLETED";
}

export function CourtQueuePanel({
  courtNames,
  matches,
  onSyncSchedule,
  onChangeMatchCourt,
}: {
  courtNames: string[];
  matches: QueueMatchRow[];
  onSyncSchedule: (courtCount: number, consolidate: boolean) => Promise<void>;
  onChangeMatchCourt: (category: string, matchId: string, court: string) => Promise<void>;
}) {
  const [courtCount, setCourtCount] = useState(Math.max(2, courtNames.length || 4));
  const [consolidate, setConsolidate] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const handleSync = async () => {
    setSyncing(true);
    await onSyncSchedule(courtCount, consolidate);
    setSyncing(false);
  };

  return (
    <div className="rounded-3xl bg-white border border-[#E2E8E5] p-5 sm:p-6 space-y-5 shadow-2xs">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-emerald-700">
            <Layers className="w-3.5 h-3.5" />
            <span>Back-to-Back Court Scheduler</span>
          </span>
          <h2 className="text-base sm:text-lg font-black text-slate-900 mt-0.5">
            Court Availability &amp; Match Queue
          </h2>
          <p className="text-xs text-slate-500">
            Set available courts to generate QRs and distribute upcoming matches back-to-back, or override any single match below.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5">
            <span className="text-[11px] font-bold text-slate-600">Courts:</span>
            <input
              type="number"
              min={1}
              max={20}
              value={courtCount}
              onChange={(e) => setCourtCount(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
              className="w-12 bg-transparent text-xs font-black text-slate-900 text-center focus:outline-none"
            />
          </div>

          <label className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/70 px-3.5 py-1.5 text-[11px] font-bold text-emerald-800 cursor-pointer">
            <input
              type="checkbox"
              checked={consolidate}
              onChange={(e) => setConsolidate(e.target.checked)}
              className="accent-emerald-600 cursor-pointer"
            />
            <Sparkles className="w-3 h-3" />
            <span>Smart Consolidation (Add-on)</span>
          </label>

          <button
            type="button"
            disabled={syncing}
            onClick={handleSync}
            className="h-9 rounded-full bg-coral hover:bg-[#f05648] disabled:opacity-50 text-white px-4 text-xs font-extrabold cursor-pointer"
          >
            {syncing ? "Syncing..." : "Generate Courts & Queue"}
          </button>
        </div>
      </div>

      {matches.length > 0 && (
        <div className="rounded-2xl border border-[#E2E8E5] overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-[#E2E8E5] text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-2.5 px-3 text-left">Match</th>
                <th className="py-2.5 px-3 text-left">Round</th>
                <th className="py-2.5 px-3 text-left">Teams</th>
                <th className="py-2.5 px-3 text-left">Status</th>
                <th className="py-2.5 px-3 text-right">Assigned Court</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {matches.map((m) => (
                <tr key={`${m.category}-${m.id}`} className="hover:bg-slate-50/60">
                  <td className="py-2.5 px-3 font-black text-slate-700">
                    M#{m.matchNumber || "-"}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-slate-600">{m.round}</td>
                  <td className="py-2.5 px-3 font-bold text-slate-900">
                    {m.team1} <span className="text-coral">vs</span> {m.team2}
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                        m.status === "LIVE"
                          ? "bg-emerald-50 text-emerald-700"
                          : m.status === "COMPLETED"
                          ? "bg-slate-100 text-slate-500"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {m.status}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <select
                      value={m.court || courtNames[0] || "Court 1"}
                      disabled={m.status === "COMPLETED"}
                      onChange={(e) => void onChangeMatchCourt(m.category, m.id, e.target.value)}
                      className="h-8 rounded-full border border-slate-200 bg-white px-3 text-[11px] font-bold text-slate-800 disabled:opacity-50"
                    >
                      {courtNames.map((cn) => (
                        <option key={cn} value={cn}>
                          {cn}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
