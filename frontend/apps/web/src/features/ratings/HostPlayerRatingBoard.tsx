"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, Loader2, Star } from "lucide-react";
import { ratingsApi } from "@/lib/api";

const LEVELS = [
  { score: 1, label: "Beginner" },
  { score: 2, label: "Amateur" },
  { score: 3, label: "Intermediate" },
  { score: 4, label: "Advanced" },
  { score: 5, label: "Pro" },
] as const;

interface BoardPlayer {
  userId: string;
  name: string;
  category: string;
  hostAvg: number | null;
  hostCount: number;
  genuineScore?: number;
  genuineSource?: string;
  skillLabel: string;
  myScore: number | null;
}

interface BoardState {
  canRate: boolean;
  prompt: { show: boolean; title: string; body: string };
  ratedCount: number;
  playerCount: number;
  players: BoardPlayer[];
}

export function HostPlayerRatingBoard({
  tournamentId,
  compact = false,
}: {
  tournamentId: string;
  compact?: boolean;
}) {
  const [board, setBoard] = useState<BoardState | null>(null);
  const [draft, setDraft] = useState<Record<string, number>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(!compact);
  const [query, setQuery] = useState("");
  const skipKey = `gelavu_skip_host_rating_${tournamentId}`;

  const load = useCallback(async () => {
    const res = await ratingsApi.hostBoard(tournamentId);
    if (!res.ok || !res.data) return;
    setBoard(res.data);
    const next: Record<string, number> = {};
    for (const p of res.data.players) {
      if (p.myScore) next[p.userId] = p.myScore;
    }
    setDraft(next);
  }, [tournamentId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(skipKey) === "1") setDismissed(true);
    } catch {
      /* ignore private-mode storage */
    }
  }, [skipKey]);

  const skip = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(skipKey, "1");
    } catch {
      /* ignore */
    }
  };

  if (!board || dismissed) return null;
  if (!board.prompt.show && compact) return null;

  if (compact && !expanded) {
    return (
      <section className="rounded-2xl border border-[#E2E6DD] bg-white px-4 py-3 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-sm font-black text-[#14212D]">{board.prompt.title}</p>
          <p className="text-xs text-slate-500 mt-0.5">
            Optional. This updates the player’s career rating for every later tournament.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={skip}
            className="rounded-full border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-500 hover:bg-slate-50 cursor-pointer"
          >
            Skip
          </button>
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="rounded-full bg-[#14212D] px-3.5 py-1.5 text-[11px] font-bold text-white cursor-pointer"
          >
            Rate players I watched
          </button>
        </div>
      </section>
    );
  }

  const visiblePlayers = board.players.filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
  });

  const saveOne = async (userId: string, skillScore: number) => {
    setSavingId(userId);
    setError(null);
    setDraft((prev) => ({ ...prev, [userId]: skillScore }));
    const res = await ratingsApi.submitHost(tournamentId, [
      { subjectUserId: userId, skillScore },
    ]);
    setSavingId(null);
    if (!res.ok) {
      setError(res.error || "Could not save that rating. You can skip and continue.");
      return;
    }
    if (res.data) setBoard(res.data);
  };

  return (
    <section className="rounded-2xl border border-[#E2E6DD] bg-white p-4 sm:p-5 shadow-xs space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-[#059669]">
            <Star className="w-3.5 h-3.5" />
            Optional player skill
          </span>
          <h2 className="text-base font-black text-[#14212D] mt-1">{board.prompt.title}</h2>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">{board.prompt.body}</p>
        </div>
        <button
          type="button"
          onClick={skip}
          className="shrink-0 rounded-full border border-slate-200 px-3 py-1 text-[11px] font-bold text-slate-500 hover:bg-slate-50 cursor-pointer"
        >
          Skip for now
        </button>
      </div>

      <p className="text-[11px] font-bold text-slate-500">
        {board.ratedCount} of {board.playerCount} rated · skipping never blocks fixtures, lock, or payouts
      </p>

      {error && (
        <p className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-800">
          {error}
        </p>
      )}

      {!board.canRate ? (
        <p className="text-xs text-slate-500">
          Roster already shows any earlier host averages. Come back after you have watched matches.
        </p>
      ) : (
        <>
          {board.players.length > 8 && (
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search the players you watched"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-[#14212D]"
            />
          )}
        <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
          {visiblePlayers.length === 0 ? (
            <p className="text-xs text-slate-500 px-1">No players match that search. Skip anyone you did not watch.</p>
          ) : visiblePlayers.map((p) => (
            <div
              key={p.userId}
              className="rounded-xl border border-slate-200 bg-[#F8FAF8] px-3 py-2.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{p.name}</p>
                  <p className="text-[11px] text-slate-500">
                    {p.category}
                    {p.hostCount > 0 && p.hostAvg != null
                      ? ` · Career host avg ${p.hostAvg.toFixed(1)} from ${p.hostCount}`
                      : p.genuineSource && p.genuineSource !== "SELF"
                        ? ` · Career rating ${Number(p.genuineScore).toFixed(1)} carried in`
                        : " · No career host average yet"}
                  </p>
                </div>
                {savingId === p.userId ? (
                  <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
                ) : draft[p.userId] ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : null}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {LEVELS.map((lvl) => {
                  const active = draft[p.userId] === lvl.score;
                  return (
                    <button
                      key={lvl.score}
                      type="button"
                      disabled={!board.canRate || savingId === p.userId}
                      onClick={() => void saveOne(p.userId, lvl.score)}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold cursor-pointer disabled:opacity-50 ${
                        active
                          ? "bg-[#14212D] text-white"
                          : "bg-white border border-slate-200 text-slate-600 hover:border-[#14212D]"
                      }`}
                    >
                      {lvl.score} · {lvl.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        </>
      )}
    </section>
  );
}
