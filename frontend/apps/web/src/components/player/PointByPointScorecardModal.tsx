"use client";

import React from "react";
import { Award, Trophy, X } from "lucide-react";

export interface ScorecardMatch {
  id: string;
  tournamentTitle?: string;
  category?: string;
  round: string;
  court?: string;
  team1: string;
  team2: string;
  score: string;
  winner?: string;
  status: string;
  t1Score?: number;
  t2Score?: number;
  pointsPerSet?: number;
  bestOfSets?: number;
  assignedUmpireName?: string;
  umpireHistory?: Array<{ umpireName: string; action: string; at: string }>;
  pointHistory?: Array<{ t1: number; t2: number; server: 1 | 2 }>;
}

interface RallyStep {
  rally: number;
  scorer: 1 | 2;
  t1: number;
  t2: number;
  server: 1 | 2;
}

function buildRallyProgression(
  history: Array<{ t1: number; t2: number; server: 1 | 2 }> = [],
  finalT1 = 0,
  finalT2 = 0
): RallyStep[] {
  if (history.length === 0) return [];
  const steps: RallyStep[] = [];
  for (let i = 0; i < history.length; i++) {
    const prev = history[i];
    const next = i + 1 < history.length ? history[i + 1] : { t1: finalT1, t2: finalT2 };
    const scorer: 1 | 2 = next.t1 > prev.t1 ? 1 : 2;
    steps.push({
      rally: i + 1,
      scorer,
      t1: next.t1,
      t2: next.t2,
      server: prev.server,
    });
  }
  return steps;
}

export function PointByPointScorecardModal({
  match,
  onClose,
}: {
  match: ScorecardMatch | null;
  onClose: () => void;
}) {
  if (!match) return null;

  const rallies = buildRallyProgression(
    match.pointHistory || [],
    match.t1Score ?? 0,
    match.t2Score ?? 0
  );

  return (
    <div
      className="fixed inset-0 z-[110] bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-3xl bg-white border border-[#E8E2D8] shadow-2xl overflow-hidden text-slate-900"
      >
        <div className="bg-[#14212D] text-white p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-emerald-300">
              {match.tournamentTitle || "Match"} • {match.round} • {match.court || "Court"}
            </p>
            <h3 className="text-base sm:text-lg font-black mt-1">
              {match.team1} <span className="text-coral">vs</span> {match.team2}
            </h3>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-white/75">
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-bold">
                Format: {match.pointsPerSet || 21} pts × Best of {match.bestOfSets || 3}
              </span>
              {match.score && (
                <span className="rounded-full bg-coral/20 text-coral px-2.5 py-0.5 font-black">
                  Score: {match.score}
                </span>
              )}
              {match.winner && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 text-emerald-300 px-2.5 py-0.5 font-bold">
                  <Trophy className="w-3 h-3" /> Winner: {match.winner}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-white/60 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-coral" />
              <span>Point-by-Point Rally Sheet ({rallies.length} rallies)</span>
            </h4>
            {(match.assignedUmpireName || (match.umpireHistory && match.umpireHistory.length > 0)) && (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                Umpire: {match.assignedUmpireName || match.umpireHistory?.[match.umpireHistory.length - 1]?.umpireName}
              </span>
            )}
          </div>

          {match.umpireHistory && match.umpireHistory.length > 0 && (
            <div className="rounded-2xl bg-[#FAF8F4] border border-[#E8E2D8] p-3 space-y-1">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Official Umpire Log
              </p>
              <div className="flex flex-wrap gap-1.5">
                {match.umpireHistory.map((h, idx) => (
                  <span
                    key={idx}
                    className="rounded-full bg-white border border-[#E8E2D8] px-2.5 py-0.5 text-[10px] font-bold text-slate-700"
                  >
                    {h.umpireName} ({h.action})
                  </span>
                ))}
              </div>
            </div>
          )}

          {rallies.length === 0 ? (
            <div className="rounded-2xl bg-[#FAF8F4] border border-[#E8E2D8] p-6 text-center text-xs text-slate-500">
              Point-by-point rally tape will appear here once scored live by the Court Umpire.
            </div>
          ) : (
            <div className="rounded-2xl border border-[#E8E2D8] overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-[#FAF8F4] border-b border-[#E8E2D8] text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="py-2.5 px-3 text-left">Pt #</th>
                    <th className="py-2.5 px-3 text-left">{match.team1}</th>
                    <th className="py-2.5 px-3 text-left">{match.team2}</th>
                    <th className="py-2.5 px-3 text-right">Running Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAE1]">
                  {rallies.map((r) => (
                    <tr key={r.rally} className="hover:bg-[#FAF8F4]/70">
                      <td className="py-2 px-3 font-bold text-slate-400">#{r.rally}</td>
                      <td className="py-2 px-3">
                        {r.scorer === 1 ? (
                          <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-black text-emerald-700">
                            +1 ({r.t1})
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="py-2 px-3">
                        {r.scorer === 2 ? (
                          <span className="inline-flex items-center rounded-full bg-coral/10 border border-coral/25 px-2.5 py-0.5 text-[11px] font-black text-coral">
                            +1 ({r.t2})
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="py-2 px-3 text-right font-black tabular-nums text-slate-800">
                        {r.t1} - {r.t2}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
