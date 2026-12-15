"use client";

import React, { useMemo, useState } from "react";
import { Edit3, QrCode, Shield, Trophy, X } from "lucide-react";
import { BracketTreeView } from "./BracketTreeView";
import { MatchQrModal } from "./MatchQrModal";

export interface PoolGroup {
  name: string;
  teams: Array<{ id: string; name: string; seed: number }>;
}

export interface FixtureMatchItem {
  id: string;
  round: string;
  poolName?: string;
  matchNumber: number;
  team1: string;
  team2: string;
  seed1?: number;
  seed2?: number;
  score: string;
  court: string;
  time: string;
  status: "UPCOMING" | "LIVE" | "COMPLETED";
  winner?: string;
  qrToken?: string;
  qrCode?: string;
  qrExpired?: boolean;
  qrClaimed?: boolean;
  assignedUmpireName?: string;
  pointsPerSet?: number;
  bestOfSets?: number;
  umpireHistory?: Array<{
    umpireName: string;
    action: "CLAIMED" | "TRANSFERRED" | "COMPLETED";
    at: string;
  }>;
}

export function PoolsAndBracketView({
  tournamentId,
  category,
  pools,
  matches,
  onUpdateMatch,
  onAssignUmpireQr,
  onTransferReferee,
}: {
  tournamentId: string;
  category: string;
  pools: PoolGroup[];
  matches: FixtureMatchItem[];
  onUpdateMatch: (
    matchId: string,
    payload: { score: string; winner?: string; status: "UPCOMING" | "LIVE" | "COMPLETED"; court: string }
  ) => void;
  onAssignUmpireQr: (matchId: string, umpireName: string) => Promise<void>;
  onTransferReferee: (matchId: string, newUmpireName: string) => Promise<void>;
}) {
  const [qrMatchId, setQrMatchId] = useState<string | null>(null);
  const [editingMatch, setEditingMatch] = useState<FixtureMatchItem | null>(null);
  const [scoreInput, setScoreInput] = useState("");
  const [courtInput, setCourtInput] = useState("");
  const [winnerInput, setWinnerInput] = useState("");

  const groupMatches = useMemo(
    () => matches.filter((m) => Boolean(m.poolName) || m.round.includes("League") || m.round.includes("Swiss")),
    [matches]
  );
  const knockoutMatches = useMemo(
    () => matches.filter((m) => !m.poolName && !m.round.includes("League") && !m.round.includes("Swiss")),
    [matches]
  );

  const rounds = useMemo(() => Array.from(new Set(groupMatches.map((m) => m.round))), [groupMatches]);
  const [selectedRound, setSelectedRound] = useState<string>("ALL");
  const activeRound = selectedRound === "ALL" || rounds.includes(selectedRound) ? selectedRound : "ALL";
  const visibleRounds = activeRound === "ALL" ? rounds : [activeRound];

  // Compute live standings (P, W, L, Pts) per Pool/League
  const standingsByPool = useMemo(() => {
    const map = new Map<string, Array<{ name: string; seed: number; p: number; w: number; l: number; pts: number }>>();
    for (const pool of pools) {
      const rows = pool.teams.map((t) => ({ name: t.name, seed: t.seed, p: 0, w: 0, l: 0, pts: 0 }));
      for (const m of groupMatches) {
        const belongsToPool =
          m.poolName === pool.name ||
          (pool.name === "League Standings" && m.poolName === "League Table");
        if (!belongsToPool || m.status !== "COMPLETED" || !m.winner) continue;
        const r1 = rows.find((r) => r.name === m.team1);
        const r2 = rows.find((r) => r.name === m.team2);
        if (r1) {
          r1.p += 1;
          if (m.winner === m.team1) { r1.w += 1; r1.pts += 2; } else { r1.l += 1; }
        }
        if (r2) {
          r2.p += 1;
          if (m.winner === m.team2) { r2.w += 1; r2.pts += 2; } else { r2.l += 1; }
        }
      }
      rows.sort((a, b) => b.pts - a.pts || b.w - a.w || a.seed - b.seed);
      map.set(pool.name, rows);
    }
    return map;
  }, [pools, groupMatches]);

  const openEditor = (m: FixtureMatchItem) => {
    setEditingMatch(m);
    setScoreInput(m.score === "—" ? "" : m.score);
    setCourtInput(m.court);
    setWinnerInput(m.winner || m.team1);
  };

  if (matches.length === 0 && pools.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[#E2E8E5] bg-white p-10 text-center space-y-2">
        <Trophy className="w-8 h-8 text-[#059669]/60 mx-auto" />
        <p className="text-sm font-bold text-[#0F172A]">No fixtures generated yet</p>
        <p className="text-xs text-slate-500">
          Choose your seeding logic &amp; format above, then click <strong>Generate Impartial Fixtures</strong>.
        </p>
      </div>
    );
  }

  const qrMatch = qrMatchId ? matches.find((m) => m.id === qrMatchId) ?? null : null;
  const liveCount = matches.filter((m) => m.status === "LIVE").length;
  const doneCount = matches.filter((m) => m.status === "COMPLETED").length;

  return (
    <div className="space-y-6">
      {/* Live Sports Command Telemetry Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#14212D] via-[#182735] to-[#101C26] text-white p-5 sm:p-6 shadow-[0_18px_45px_rgba(20,33,45,0.2)] border border-white/10">
        <div aria-hidden="true" className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-coral/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 left-10 h-44 w-44 rounded-full bg-emerald-400/15 blur-3xl" />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {pools.length > 0 && (
              <>
                <span className="rounded-full bg-white/10 border border-white/15 px-3.5 py-1.5 font-extrabold text-white">
                  1. {pools.length} {pools.length === 1 ? "League Table" : "Pools"} ({groupMatches.length})
                </span>
                <span className="text-emerald-300 font-black">→</span>
                <span className="rounded-full bg-emerald-500/20 border border-emerald-400/35 px-3.5 py-1.5 font-extrabold text-emerald-300">
                  2. Top {pools.length === 1 ? "4" : "2 per Pool"} Qualify
                </span>
                <span className="text-emerald-300 font-black">→</span>
              </>
            )}
            <span className="rounded-full bg-coral px-3.5 py-1.5 font-extrabold text-white shadow-sm">
              {pools.length > 0 ? "3. Semi-Finals & Final" : "Knockout Bracket"} ({knockoutMatches.length})
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-extrabold">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 text-emerald-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              {liveCount} Live
            </span>
            <span className="rounded-full bg-white/10 px-3 py-1 text-white/85">
              {doneCount}/{matches.length} Completed
            </span>
          </div>
        </div>
      </div>

      {/* 1. Standings Tables (Pools / League / Swiss) */}
      {pools.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-black text-[#0F172A] flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#059669]" />
            Standings &amp; Pools ({pools.length} {pools.length === 1 ? "Table" : "Pools"})
          </h3>
          <div className={`grid grid-cols-1 ${pools.length > 1 ? "lg:grid-cols-2" : ""} gap-4`}>
            {pools.map((pool) => {
              const rows = standingsByPool.get(pool.name) || [];
              return (
                <div key={pool.name} className="rounded-3xl border border-[#E2E8E5] bg-white overflow-hidden shadow-xs hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between px-4 py-3 bg-[#14212D] text-white">
                    <span className="text-xs font-black tracking-wide">{pool.name}</span>
                    <span className="rounded-full bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-300">
                      {rows.length} Teams
                    </span>
                  </div>
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E2E8E5] text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        <th className="py-2 pl-4">#</th>
                        <th className="py-2">Player / Pair</th>
                        <th className="py-2 text-center">P</th>
                        <th className="py-2 text-center">W</th>
                        <th className="py-2 text-center">L</th>
                        <th className="py-2 pr-4 text-right">Pts</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8E5]">
                      {rows.map((r, i) => {
                        const qualifies = i < (pools.length === 1 ? 4 : 2);
                        return (
                          <tr
                            key={`${pool.name}-${r.name}-${i}`}
                            className={qualifies ? "bg-[#ECFDF5]/45 hover:bg-[#ECFDF5]/70" : "hover:bg-[#F5F7F6]/60"}
                          >
                            <td className="py-2 pl-4 font-mono text-[11px] font-bold text-slate-400">
                              {i + 1}
                            </td>
                            <td className="py-2 font-bold text-[#0F172A]">
                              {r.name}{" "}
                              <span className="font-mono text-[10px] text-[#059669] ml-1">#{r.seed}</span>
                              {qualifies && (
                                <span className="ml-1.5 rounded bg-[#ECFDF5] border border-[#A7F3D0] px-1.5 py-0.5 text-[9px] font-black text-[#047857]">
                                  Q
                                </span>
                              )}
                            </td>
                            <td className="py-2 text-center font-mono">{r.p}</td>
                            <td className="py-2 text-center font-mono text-[#059669] font-bold">{r.w}</td>
                            <td className="py-2 text-center font-mono text-slate-500">{r.l}</td>
                            <td className="py-2 pr-4 text-right font-mono font-black text-[#0F172A]">{r.pts}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 2. Knockout Bracket Tree (Semi-Finals & Final / Full Bracket) */}
      {knockoutMatches.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-black text-[#0F172A] flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#059669]" />
            Knockout Stage ({pools.length > 0 ? "Semi-Finals & Championship Final" : "Full Bracket Tree"})
          </h3>
          <BracketTreeView
            matches={knockoutMatches}
            onOpenQr={(m) => setQrMatchId(m.id)}
            onOpenEdit={openEditor}
          />
        </section>
      )}

      {/* 3. Full Round-by-Round Group / League Schedule */}
      {groupMatches.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-sm font-black text-[#0F172A]">
              Full Round-by-Round Schedule ({groupMatches.length} Matches across {rounds.length} Rounds)
            </h3>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedRound("ALL")}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                  activeRound === "ALL"
                    ? "bg-[#0F1722] text-white"
                    : "bg-white border border-[#E2E8E5] text-slate-600 hover:bg-slate-50"
                }`}
              >
                All Rounds ({rounds.length})
              </button>
              {rounds.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setSelectedRound(r)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                    activeRound === r
                      ? "bg-[#0F1722] text-white"
                      : "bg-white border border-[#E2E8E5] text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {visibleRounds.map((roundTitle) => {
              const roundRows = groupMatches.filter((m) => m.round === roundTitle);
              return (
                <div key={roundTitle} className="rounded-2xl border border-[#E2E8E5] bg-white overflow-hidden shadow-xs">
                  <div className="flex items-center justify-between px-4 py-2.5 bg-[#F5F7F6] border-b border-[#E2E8E5]">
                    <span className="text-xs font-black text-[#0F172A]">{roundTitle}</span>
                    <span className="text-[11px] font-semibold text-slate-500">{roundRows.length} Matches</span>
                  </div>
                  <div className="divide-y divide-[#E2E8E5]">
                    {roundRows.map((m) => {
                      const isDone = m.status === "COMPLETED";
                      const isLive = m.status === "LIVE";
                      return (
                        <div key={m.id} className="p-3.5 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-[#F5F7F6]/50">
                          <div className="flex flex-wrap items-center gap-3 min-w-0">
                            <span className="font-mono text-[11px] font-bold text-slate-400 w-10">M#{m.matchNumber}</span>
                            <span className="rounded-full bg-[#F5F7F6] border border-[#E2E8E5] px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                              {m.court}
                            </span>
                            {m.pointsPerSet && (
                              <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                                {m.pointsPerSet}×{m.bestOfSets || 3}
                              </span>
                            )}
                            <div className="text-xs font-bold text-[#0F172A] flex flex-wrap items-center gap-1.5">
                              <span className={m.winner === m.team1 ? "text-[#059669] underline underline-offset-2" : ""}>
                                {m.team1}
                              </span>
                              <span className="text-slate-400 font-normal">vs</span>
                              <span className={m.winner === m.team2 ? "text-[#059669] underline underline-offset-2" : ""}>
                                {m.team2}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                isLive
                                  ? "bg-[#10B981] text-white animate-pulse"
                                  : isDone
                                  ? "bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {isLive ? "LIVE" : isDone ? `FINAL · ${m.score}` : "UPCOMING"}
                            </span>

                            <button
                              type="button"
                              onClick={() => setQrMatchId(m.id)}
                              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold cursor-pointer ${
                                m.qrExpired || isDone
                                  ? "bg-slate-100 text-slate-400 border border-slate-200"
                                  : "bg-[#0F1722] hover:bg-[#1E293B] text-white"
                              }`}
                            >
                              <QrCode className="w-3 h-3 text-[#34D399]" />
                              <span>
                                {m.qrExpired || isDone
                                  ? "QR Expired"
                                  : m.assignedUmpireName
                                  ? `QR · ${m.assignedUmpireName}`
                                  : "Umpire QR"}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => openEditor(m)}
                              className="inline-flex items-center gap-1 rounded-full border border-[#E2E8E5] bg-white hover:bg-slate-50 px-3 py-1 text-[11px] font-bold text-[#0F172A] cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>Override</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {qrMatch && (
        <MatchQrModal
          tournamentId={tournamentId}
          category={category}
          match={qrMatch}
          onAssignUmpire={onAssignUmpireQr}
          onTransferReferee={onTransferReferee}
          onClose={() => setQrMatchId(null)}
        />
      )}

      {editingMatch && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditingMatch(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white border border-[#E2E8E5] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-[#0F172A]">
                Host Override · Match #{editingMatch.matchNumber}
              </h3>
              <button type="button" onClick={() => setEditingMatch(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Score</label>
                <input
                  type="text"
                  value={scoreInput}
                  onChange={(e) => setScoreInput(e.target.value)}
                  placeholder="21-15, 21-18"
                  className="w-full h-9 px-3 rounded-xl border border-[#E2E8E5]"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Court</label>
                <input
                  type="text"
                  value={courtInput}
                  onChange={(e) => setCourtInput(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-[#E2E8E5]"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Winner (Auto-Expires Umpire QR)</label>
                <select
                  value={winnerInput}
                  onChange={(e) => setWinnerInput(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-[#E2E8E5] bg-white"
                >
                  <option value={editingMatch.team1}>{editingMatch.team1}</option>
                  <option value={editingMatch.team2}>{editingMatch.team2}</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setEditingMatch(null)} className="rounded-full border border-[#E2E8E5] px-4 py-2 text-xs font-bold cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateMatch(editingMatch.id, {
                    score: scoreInput.trim() || "21-15, 21-18",
                    winner: winnerInput,
                    status: "COMPLETED",
                    court: courtInput.trim() || editingMatch.court,
                  });
                  setEditingMatch(null);
                }}
                className="rounded-full bg-[#059669] text-white px-5 py-2 text-xs font-bold cursor-pointer"
              >
                Save &amp; Complete Match
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
