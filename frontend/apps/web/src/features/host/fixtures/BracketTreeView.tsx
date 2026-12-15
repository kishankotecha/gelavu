"use client";

import React, { useState } from "react";
import { CheckCircle2, Crown, Edit3, Mic, QrCode, Sparkles, Trophy } from "lucide-react";
import type { FixtureMatchItem } from "./PoolsAndBracketView";

const SLOT_BASE_HEIGHT = 122;

export function BracketTreeView({
  matches,
  onOpenQr,
  onOpenEdit,
}: {
  matches: FixtureMatchItem[];
  onOpenQr: (m: FixtureMatchItem) => void;
  onOpenEdit: (m: FixtureMatchItem) => void;
}) {
  const eastMatches = matches.filter((m) => !m.round.startsWith("West"));
  const westMatches = matches.filter((m) => m.round.startsWith("West"));
  const [compassTab, setCompassTab] = useState<"east" | "west">("east");

  const activeMatches = westMatches.length > 0 && compassTab === "west" ? westMatches : eastMatches;

  return (
    <div className="space-y-3">
      {westMatches.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCompassTab("east")}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              compassTab === "east"
                ? "bg-[#0F1722] text-white"
                : "bg-white border border-[#E2E8E5] text-slate-600 hover:bg-slate-50"
            }`}
          >
            East · Main Bracket ({eastMatches.length})
          </button>
          <button
            type="button"
            onClick={() => setCompassTab("west")}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              compassTab === "west"
                ? "bg-[#0F1722] text-white"
                : "bg-white border border-[#E2E8E5] text-slate-600 hover:bg-slate-50"
            }`}
          >
            West · Consolation Bracket ({westMatches.length})
          </button>
        </div>
      )}

      <SingleBracketDiagram
        matches={activeMatches}
        onOpenQr={onOpenQr}
        onOpenEdit={onOpenEdit}
      />
    </div>
  );
}

function SingleBracketDiagram({
  matches,
  onOpenQr,
  onOpenEdit,
}: {
  matches: FixtureMatchItem[];
  onOpenQr: (m: FixtureMatchItem) => void;
  onOpenEdit: (m: FixtureMatchItem) => void;
}) {
  const roundOrder: string[] = [];
  const byRound = new Map<string, FixtureMatchItem[]>();
  for (const m of matches) {
    if (!byRound.has(m.round)) {
      roundOrder.push(m.round);
      byRound.set(m.round, []);
    }
    byRound.get(m.round)!.push(m);
  }

  if (roundOrder.length === 0) return null;

  const finalRound = byRound.get(roundOrder[roundOrder.length - 1]) || [];
  const finalMatch = finalRound[0];
  const championName = finalMatch?.status === "COMPLETED" ? finalMatch.winner : undefined;

  return (
    <div className="rounded-3xl border border-[#E2E8E5] bg-gradient-to-br from-[#FAFBFB] via-white to-[#F4F9F6] p-5 sm:p-6 shadow-sm overflow-x-auto">
      <div className="flex items-stretch min-w-max">
        {roundOrder.map((roundName, colIdx) => {
          const roundMatches = byRound.get(roundName) || [];
          const slotHeight = SLOT_BASE_HEIGHT * Math.pow(2, colIdx);
          const hasNextRound = colIdx < roundOrder.length - 1;

          return (
            <React.Fragment key={roundName}>
              <div className="w-[240px] sm:w-[258px] shrink-0 flex flex-col">
                <div className="flex items-center justify-between px-1 pb-2.5 mb-2 border-b border-[#E2E8E5]">
                  <span className="text-[11px] font-black uppercase tracking-wider text-[#0F172A] truncate">
                    {roundName}
                  </span>
                  <span className="rounded-full bg-white border border-[#E2E8E5] px-2 py-0.5 text-[10px] font-bold text-slate-500 shrink-0">
                    {roundMatches.length}
                  </span>
                </div>

                <div className="flex flex-col">
                  {roundMatches.map((m) => (
                    <div
                      key={m.id}
                      style={{ height: `${slotHeight}px` }}
                      className="flex items-center"
                    >
                      <BracketMatchNode
                        match={m}
                        onOpenQr={() => onOpenQr(m)}
                        onOpenEdit={() => onOpenEdit(m)}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {hasNextRound && (
                <div className="w-8 sm:w-10 shrink-0 flex flex-col pt-[35px]">
                  {Array.from({ length: Math.ceil(roundMatches.length / 2) }).map((_, pairIdx) => {
                    const pairHeight = slotHeight * 2;
                    const topMatch = roundMatches[pairIdx * 2];
                    const botMatch = roundMatches[pairIdx * 2 + 1];
                    const topDone = Boolean(topMatch?.winner);
                    const botDone = Boolean(botMatch?.winner);
                    return (
                      <div
                        key={pairIdx}
                        style={{ height: `${pairHeight}px` }}
                        className="relative flex items-center"
                      >
                        {botMatch ? (
                          <>
                            <div
                              className={`absolute left-0 right-1/2 top-1/4 bottom-1/2 border-t-2 border-r-2 rounded-tr-lg transition-all duration-500 ${
                                topDone ? "border-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.45)]" : "border-[#CBD5E1]"
                              }`}
                            />
                            <div
                              className={`absolute left-0 right-1/2 top-1/2 bottom-1/4 border-b-2 border-r-2 rounded-br-lg transition-all duration-500 ${
                                botDone ? "border-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.45)]" : "border-[#CBD5E1]"
                              }`}
                            />
                            <div
                              className={`absolute left-1/2 right-0 top-1/2 border-t-2 transition-all duration-500 ${
                                topDone || botDone ? "border-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.45)]" : "border-[#CBD5E1]"
                              }`}
                            />
                          </>
                        ) : (
                          <div
                            className={`w-full border-t-2 ${
                              topDone ? "border-[#10B981]" : "border-[#CBD5E1]"
                            }`}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </React.Fragment>
          );
        })}

        {finalMatch && (
          <>
            <div className="w-7 sm:w-8 shrink-0 flex items-center pt-[35px]">
              <div
                className={`w-full border-t-2 ${
                  championName ? "border-[#10B981]" : "border-[#CBD5E1]"
                }`}
              />
            </div>

            <div className="w-48 sm:w-52 shrink-0 flex flex-col">
              <div className="px-1 pb-2.5 mb-2 border-b border-[#E2E8E5]">
                <span className="text-[11px] font-black uppercase tracking-wider text-[#059669]">
                  Champion
                </span>
              </div>
              <div
                style={{
                  height: `${SLOT_BASE_HEIGHT * Math.pow(2, roundOrder.length - 1)}px`,
                }}
                className="flex items-center"
              >
                <div
                  className={`relative overflow-hidden w-full rounded-3xl border p-4 text-center space-y-2 transition-all duration-500 ${
                    championName
                      ? "border-emerald-400 bg-gradient-to-br from-[#14212D] via-[#1B2C3B] to-[#0F1722] text-white shadow-[0_16px_40px_rgba(16,185,129,0.25)] scale-[1.02]"
                      : "border-[#E2E8E5] bg-white shadow-xs"
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center mx-auto ${
                      championName
                        ? "bg-gradient-to-br from-coral to-amber-400 text-white shadow-lg animate-bounce"
                        : "bg-[#0F1722] text-[#34D399]"
                    }`}
                  >
                    {championName ? <Crown className="w-5 h-5" /> : <Trophy className="w-4 h-4" />}
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest ${
                      championName ? "text-emerald-300" : "text-slate-400"
                    }`}
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Champion</span>
                  </span>
                  <p
                    className={`text-xs sm:text-sm font-black truncate ${
                      championName ? "text-white" : "text-[#0F172A]"
                    }`}
                  >
                    {championName || "Awaiting Final"}
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function BracketMatchNode({
  match: m,
  onOpenQr,
  onOpenEdit,
}: {
  match: FixtureMatchItem;
  onOpenQr: () => void;
  onOpenEdit: () => void;
}) {
  const isLive = m.status === "LIVE";
  const isDone = m.status === "COMPLETED";

  return (
    <div
      className={`w-full rounded-2xl border p-2.5 space-y-1.5 bg-white shadow-xs hover:-translate-y-0.5 hover:shadow-md transition-all duration-300 ${
        isLive
          ? "border-[#10B981] ring-2 ring-[#10B981]/20 shadow-[0_8px_24px_rgba(16,185,129,0.12)]"
          : isDone
          ? "border-slate-200 hover:border-emerald-300"
          : "border-[#E2E8E5] hover:border-coral/40"
      }`}
    >
      <div className="flex items-center justify-between text-[10px]">
        <span className="font-bold text-slate-500">
          M#{m.matchNumber} · {m.court}
          {m.pointsPerSet ? ` · ${m.pointsPerSet}×${m.bestOfSets || 3}` : ""}
        </span>
        <span
          className={`rounded-full px-2 py-0.5 font-extrabold ${
            isLive
              ? "bg-[#10B981] text-white animate-pulse"
              : isDone
              ? "bg-[#ECFDF5] text-[#047857]"
              : "bg-slate-100 text-slate-500"
          }`}
        >
          {isLive ? "LIVE" : isDone ? m.score : "UPCOMING"}
        </span>
      </div>
      {(m.assignedUmpireName || (m.umpireHistory && m.umpireHistory.length > 0)) && (
        <div className="flex items-center gap-1 text-[9px] font-bold text-slate-400 truncate">
          <Mic className="w-2.5 h-2.5 text-coral shrink-0" />
          <span className="truncate">
            Ref: {m.assignedUmpireName || m.umpireHistory?.[m.umpireHistory.length - 1]?.umpireName}
            {m.umpireHistory && m.umpireHistory.length > 1
              ? ` (${m.umpireHistory.length} logs)`
              : ""}
          </span>
        </div>
      )}

      <div className="space-y-1 text-[11px]">
        {[
          { name: m.team1, seed: m.seed1 },
          { name: m.team2, seed: m.seed2 },
        ].map((side, idx) => {
          const isWinner = m.winner === side.name;
          return (
            <div
              key={idx}
              className={`flex items-center justify-between rounded-lg px-2 py-1 border ${
                isWinner
                  ? "border-[#A7F3D0] bg-[#ECFDF5]/60 font-extrabold text-[#047857]"
                  : "border-[#E2E8E5] bg-[#FAFBFB] font-semibold text-[#0F172A]"
              }`}
            >
              <span className="truncate">{side.name}</span>
              <span className="flex items-center gap-1 shrink-0 ml-1.5">
                {side.seed && (
                  <span className="font-mono text-[10px] text-slate-400">#{side.seed}</span>
                )}
                {isWinner && <CheckCircle2 className="w-3 h-3 text-[#059669]" />}
              </span>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between pt-0.5 text-[10px]">
        <button
          type="button"
          onClick={onOpenQr}
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold cursor-pointer ${
            m.qrExpired || isDone
              ? "bg-slate-100 text-slate-400"
              : "bg-[#0F1722] text-white hover:bg-[#1E293B]"
          }`}
        >
          <QrCode className="w-2.5 h-2.5 text-[#34D399]" />
          <span>{m.qrExpired || isDone ? "QR Expired" : "Umpire QR"}</span>
        </button>
        <button
          type="button"
          onClick={onOpenEdit}
          className="inline-flex items-center gap-1 text-slate-500 hover:text-[#0F172A] font-bold cursor-pointer"
        >
          <Edit3 className="w-2.5 h-2.5" />
          <span>Override</span>
        </button>
      </div>
    </div>
  );
}
