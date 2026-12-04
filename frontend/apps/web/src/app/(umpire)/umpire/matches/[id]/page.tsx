"use client";

import React, { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Flag, RotateCcw, Octagon, Play, ShieldAlert } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { endMatchTimer, startMatchTimer } from "@/lib/matchTimingStore";
import { backendApi } from "@/lib/api";

function getUmpireDeviceId(): string {
  if (typeof window === "undefined") return "dev-ssr";
  const existing = localStorage.getItem("gelavu_umpire_device_id");
  if (existing) return existing;
  const created = `dev-${Math.random().toString(36).slice(2, 10)}`;
  localStorage.setItem("gelavu_umpire_device_id", created);
  return created;
}

function UmpireScorecardInner({ matchId }: { matchId: string }) {
  const searchParams = useSearchParams();
  const tournamentId = searchParams.get("tournamentId") || "tour-1";
  const category = searchParams.get("category") || "Men's Doubles (BYOP)";
  const token = searchParams.get("token") || "";
  const { showToast } = useToast();

  const [deviceId] = useState(() => getUmpireDeviceId());
  const [team1, setTeam1] = useState("Team 1");
  const [team2, setTeam2] = useState("Team 2");
  const [courtLabel, setCourtLabel] = useState("Court 2");
  const [roundLabel, setRoundLabel] = useState("Match");
  const [assignedUmpire, setAssignedUmpire] = useState("");
  const [refereeNameInput, setRefereeNameInput] = useState("");
  const [qrExpired, setQrExpired] = useState(false);
  const [blockedReason, setBlockedReason] = useState<string | null>(null);
  const [needsAcceptance, setNeedsAcceptance] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [t1Score, setT1Score] = useState(0);
  const [t2Score, setT2Score] = useState(0);
  const [servingSide, setServingSide] = useState<1 | 2>(1);
  const [history, setHistory] = useState<{ t1: number; t2: number; server: 1 | 2 }[]>([]);
  const [matchStarted, setMatchStarted] = useState(false);
  const [matchEnded, setMatchEnded] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    backendApi.verifyUmpireQr(token, deviceId).then((res) => {
      if (cancelled || !res) return;
      if (res.expired) setQrExpired(true);
      if (!res.valid && res.reason) setBlockedReason(res.reason);
      if (res.valid && !res.alreadyAccepted) setNeedsAcceptance(true);

      if (res.match) {
        const m = res.match as Record<string, unknown>;
        if (m.team1) setTeam1(String(m.team1));
        if (m.team2) setTeam2(String(m.team2));
        if (m.court) setCourtLabel(String(m.court));
        if (m.round) setRoundLabel(String(m.round));
        if (m.assignedUmpireName) {
          setAssignedUmpire(String(m.assignedUmpireName));
          setRefereeNameInput(String(m.assignedUmpireName));
        }
        if (typeof m.t1Score === "number") setT1Score(m.t1Score);
        if (typeof m.t2Score === "number") setT2Score(m.t2Score);
        if (m.servingSide === 1 || m.servingSide === 2) setServingSide(m.servingSide);
        if (Array.isArray(m.pointHistory)) {
          setHistory(m.pointHistory as { t1: number; t2: number; server: 1 | 2 }[]);
        }
        if (m.status === "COMPLETED") setMatchEnded(true);
        if (m.status === "LIVE") setMatchStarted(true);
      }
    });
    return () => { cancelled = true; };
  }, [token, deviceId]);

  const handleAcceptAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setAccepting(true);
    const res = await backendApi.acceptMatchQr(tournamentId, matchId, {
      category,
      token,
      deviceId,
      umpireName: refereeNameInput.trim() || assignedUmpire || undefined,
    });
    setAccepting(false);
    if (!res?.accepted) {
      showToast("Could not claim match QR — it may already be active on another device.", "error");
      return;
    }
    if (refereeNameInput.trim()) setAssignedUmpire(refereeNameInput.trim());
    setNeedsAcceptance(false);
    showToast("Match accepted & locked to your device!", "success");
  };

  const syncScoreToFixture = (
    nextT1: number,
    nextT2: number,
    nextServer: 1 | 2,
    nextHistory: { t1: number; t2: number; server: 1 | 2 }[],
    status: "LIVE" | "COMPLETED"
  ) => {
    if (!token || qrExpired) return;
    const winner = status === "COMPLETED" ? (nextT1 >= nextT2 ? team1 : team2) : undefined;
    void backendApi
      .updateFixtureMatch(tournamentId, matchId, {
        category,
        token,
        deviceId,
        t1Score: nextT1,
        t2Score: nextT2,
        servingSide: nextServer,
        pointHistory: nextHistory,
        score: `${nextT1}-${nextT2}`,
        status,
        ...(winner ? { winner } : {}),
      })
      .then((res) => {
        if (res === null) {
          setBlockedReason("This match was transferred to another referee by the Host or expired.");
        }
      });
  };

  useEffect(() => {
    if (!matchStarted || matchEnded) return;
    const timer = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [matchStarted, matchEnded]);

  const formattedClock = `${String(Math.floor(elapsedSeconds / 60)).padStart(2, "0")}:${String(
    elapsedSeconds % 60
  ).padStart(2, "0")}`;

  const addPoint = (team: 1 | 2) => {
    if (matchEnded || qrExpired || needsAcceptance || blockedReason) return;

    const nextHistory = [...history, { t1: t1Score, t2: t2Score, server: servingSide }];
    setHistory(nextHistory);
    const nextT1 = team === 1 ? t1Score + 1 : t1Score;
    const nextT2 = team === 2 ? t2Score + 1 : t2Score;
    setT1Score(nextT1);
    setT2Score(nextT2);
    setServingSide(team);
    if (!matchStarted) setMatchStarted(true);
    syncScoreToFixture(nextT1, nextT2, team, nextHistory, "LIVE");
  };

  const handleUndo = () => {
    if (history.length === 0 || matchEnded || qrExpired) {
      showToast("No point history to undo", "info");
      return;
    }
    const last = history[history.length - 1];
    const nextHistory = history.slice(0, history.length - 1);
    setHistory(nextHistory);
    setT1Score(last.t1);
    setT2Score(last.t2);
    setServingSide(last.server);
    syncScoreToFixture(last.t1, last.t2, last.server, nextHistory, "LIVE");
    showToast("Last point undone", "info");
  };

  const handleWalkover = () => {
    showToast("Walkover recorded. Advancing team by default.", "info");
  };

  const handleStartMatch = () => {
    setMatchStarted(true);
    setMatchEnded(false);
    startMatchTimer(tournamentId, matchId, courtLabel);
    syncScoreToFixture(t1Score, t2Score, servingSide, history, "LIVE");
    showToast("Match started! Live score synced with host fixtures.", "success");
  };

  const handleEndMatch = () => {
    setMatchEnded(true);
    setQrExpired(true);
    syncScoreToFixture(t1Score, t2Score, servingSide, history, "COMPLETED");
    const rec = endMatchTimer(tournamentId, matchId, courtLabel, Math.max(8, Math.round(elapsedSeconds / 60) || 20));
    showToast(`Match finished (${rec.durationMinutes}m)! QR expired & fixtures updated.`, "success");
  };

  if (blockedReason) {
    return (
      <div className="min-h-screen bg-[#14212D] text-white flex flex-col items-center justify-center p-6 text-center space-y-4 max-w-md mx-auto">
        <ShieldAlert className="w-12 h-12 text-amber-400" />
        <h1 className="text-xl font-black">Session Locked</h1>
        <p className="text-xs text-gray-300 leading-relaxed">{blockedReason}</p>
        <Link href="/umpire" className="rounded-full bg-white text-black px-5 py-2.5 text-xs font-black">
          Return to QR Scanner
        </Link>
      </div>
    );
  }

  if (qrExpired && matchEnded) {
    return (
      <div className="min-h-screen bg-[#14212D] text-white flex flex-col items-center justify-center p-6 text-center space-y-4 max-w-md mx-auto">
        <ShieldAlert className="w-12 h-12 text-rose-400" />
        <h1 className="text-xl font-black">Match Completed · QR Expired</h1>
        <p className="text-xs text-gray-400 leading-relaxed">
          Final score ({team1} {t1Score} – {t2Score} {team2}) has been synced to the tournament fixtures. This match QR code is now permanently expired.
        </p>
        <Link href="/umpire" className="rounded-full bg-white text-black px-5 py-2.5 text-xs font-black">
          Scan Next Match QR
        </Link>
      </div>
    );
  }

  if (needsAcceptance) {
    return (
      <div className="min-h-screen bg-[#14212D] text-white flex items-center justify-center p-5 max-w-md mx-auto">
        <form
          onSubmit={handleAcceptAssignment}
          className="w-full rounded-3xl bg-[#192634] border border-white/15 p-6 shadow-2xl space-y-4"
        >
          <span className="inline-block rounded-full bg-[#10B981]/20 border border-[#10B981]/30 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-[#34D399]">
            Match Assignment Request
          </span>
          <h1 className="text-lg font-black">
            {team1} vs {team2}
          </h1>
          <p className="text-xs text-gray-300 leading-relaxed">
            {courtLabel} · {roundLabel} ({category}). Accepting locks this QR to your device so no duplicate scans can alter the score.
            {(t1Score > 0 || t2Score > 0) && (
              <span className="block mt-1.5 font-bold text-[#D4FF00]">
                Resuming live match at {t1Score}–{t2Score} (all points preserved).
              </span>
            )}
          </p>
          <div>
            <label className="text-[10px] font-bold uppercase text-gray-400 block mb-1">
              Your Referee Name
            </label>
            <input
              type="text"
              value={refereeNameInput}
              onChange={(e) => setRefereeNameInput(e.target.value)}
              placeholder="Enter your name"
              required
              className="w-full h-10 px-3 rounded-xl bg-[#0F1722] border border-white/15 text-xs font-semibold text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <Link
              href="/umpire"
              className="rounded-full border border-white/20 py-2.5 text-center text-xs font-bold text-gray-300"
            >
              Decline
            </Link>
            <button
              type="submit"
              disabled={accepting}
              className="rounded-full bg-[#D4FF00] hover:bg-[#c6f500] py-2.5 text-xs font-black text-black cursor-pointer disabled:opacity-50"
            >
              {accepting ? "Locking..." : "Accept & Officiate"}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#14212D] text-white flex flex-col justify-between p-4 sm:p-6 select-none max-w-md mx-auto">
      {/* Top Header */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Link
            href="/umpire"
            className="p-2 -ml-2 rounded-xl text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>

          <div className="text-center">
            <span className="text-[11px] font-semibold text-gray-400 block">
              {courtLabel} • {roundLabel}
            </span>
            <h1 className="text-sm font-black text-white">
              {category}
            </h1>
          </div>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black border ${
              matchStarted && !matchEnded
                ? "bg-rose-500/15 border-rose-500/30 text-rose-400"
                : matchEnded
                ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                : "bg-white/10 border-white/20 text-gray-300"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                matchStarted && !matchEnded
                  ? "bg-rose-500 animate-pulse"
                  : matchEnded
                  ? "bg-emerald-400"
                  : "bg-gray-400"
              }`}
            />
            {matchEnded ? "DONE" : matchStarted ? `LIVE ${formattedClock}` : "READY"}
          </span>
        </div>

        {/* Green Signed in via QR Banner */}
        <div className="rounded-xl bg-[#12261A] border border-[#86EFAC]/20 py-2 px-3 text-center text-xs font-bold text-[#86EFAC] flex items-center justify-center gap-2">
          <span>⛶ Signed in via QR • {courtLabel}{assignedUmpire ? ` · ${assignedUmpire}` : ""}</span>
        </div>

        {/* Rule Chips Row */}
        <div className="flex items-center justify-center gap-2 overflow-x-auto py-1">
          {["21 pts", "Best of 3", "Win by 2 • cap 30", "Interval 11"].map((chip) => (
            <span
              key={chip}
              className="rounded-full bg-[#161F30] border border-gray-800 px-2.5 py-1 text-[10px] font-bold text-gray-300 shrink-0"
            >
              {chip}
            </span>
          ))}
        </div>

        {/* Game Chips Tracker */}
        <div className="grid grid-cols-3 gap-2 text-center pt-1">
          {/* Game 1 */}
          <div className="p-2 rounded-xl bg-[#141A28] border border-gray-800/80">
            <span className="text-[10px] font-bold text-gray-500 block">Game 1</span>
            <span className="text-xs font-black text-white mt-0.5 block">21–17</span>
          </div>

          {/* Game 2 (Live - Neon Lime) */}
          <div className="p-2 rounded-xl bg-[#D4FF00] text-black shadow-sm flex flex-col justify-center items-center">
            <span className="text-[10px] font-black uppercase tracking-wider block">Game 2</span>
            <span className="text-xs font-black mt-0.5 block">Live</span>
          </div>

          {/* Game 3 */}
          <div className="p-2 rounded-xl bg-[#141A28] border border-gray-800/80">
            <span className="text-[10px] font-bold text-gray-500 block">Game 3</span>
            <span className="text-xs font-black text-gray-600 mt-0.5 block">—</span>
          </div>
        </div>
      </div>

      {/* Scoring Pads Center */}
      <div className="space-y-4 my-auto py-4">
        {/* Team 1 Card */}
        <div className="rounded-3xl bg-[#141A28] border border-gray-800/90 p-5 space-y-3 shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
                {team1}
              </h2>
              <span className="text-xs text-gray-400 font-semibold block mt-0.5">
                Seed 2 • Games won 1
              </span>
            </div>

            {servingSide === 1 && (
              <span className="rounded-full bg-[#D4FF00] px-3 py-1 text-[10px] font-black text-black flex items-center gap-1 shadow-xs">
                🏸 Serving
              </span>
            )}
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-7xl sm:text-8xl font-black font-mono text-white tracking-tight">
              {t1Score}
            </span>

            <button
              type="button"
              onClick={() => addPoint(1)}
              className="w-24 h-24 rounded-2xl bg-[#D4FF00] hover:bg-[#c6f500] text-black font-black text-4xl flex items-center justify-center shadow-lg active:scale-95 transition-transform cursor-pointer"
            >
              +1
            </button>
          </div>
        </div>

        {/* Team 2 Card */}
        <div className="rounded-3xl bg-[#141A28] border border-gray-800/90 p-5 space-y-3 shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
                {team2}
              </h2>
              <span className="text-xs text-gray-400 font-semibold block mt-0.5">
                Seed 7 • Games won 0
              </span>
            </div>

            {servingSide === 2 && (
              <span className="rounded-full bg-[#D4FF00] px-3 py-1 text-[10px] font-black text-black flex items-center gap-1 shadow-xs">
                🏸 Serving
              </span>
            )}
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-7xl sm:text-8xl font-black font-mono text-white tracking-tight">
              {t2Score}
            </span>

            <button
              type="button"
              onClick={() => addPoint(2)}
              className="w-24 h-24 rounded-2xl bg-white hover:bg-gray-100 text-black font-black text-4xl flex items-center justify-center shadow-lg active:scale-95 transition-transform cursor-pointer"
            >
              +1
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Actions Row & Footer */}
      <div className="space-y-4 pt-2">
        <div className="grid grid-cols-3 gap-2">
          {/* Undo */}
          <button
            type="button"
            onClick={handleUndo}
            className="rounded-2xl bg-[#1E2538] hover:bg-[#28324a] text-white py-3 px-2 flex flex-col items-center justify-center gap-1 text-xs font-bold transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-gray-300" />
            <span>Undo</span>
          </button>

          {/* Walkover */}
          <button
            type="button"
            onClick={handleWalkover}
            className="rounded-2xl bg-[#1E2538] hover:bg-[#28324a] text-white py-3 px-2 flex flex-col items-center justify-center gap-1 text-xs font-bold transition-colors cursor-pointer"
          >
            <Flag className="w-4 h-4 text-gray-300" />
            <span>Walkover</span>
          </button>

          {/* Start / End Match */}
          {!matchStarted ? (
            <button
              type="button"
              onClick={handleStartMatch}
              className="rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white py-3 px-2 flex flex-col items-center justify-center gap-1 text-xs font-black transition-colors cursor-pointer shadow-md"
            >
              <Play className="w-4 h-4 text-white fill-current" />
              <span>Start match</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleEndMatch}
              disabled={matchEnded}
              className="rounded-2xl bg-[#E11D48] hover:bg-[#be123c] disabled:opacity-50 text-white py-3 px-2 flex flex-col items-center justify-center gap-1 text-xs font-black transition-colors cursor-pointer shadow-md shadow-rose-950/40"
            >
              <Octagon className="w-4 h-4 text-white" />
              <span>{matchEnded ? "Ended" : "End match"}</span>
            </button>
          )}
        </div>

        <p className="text-center text-[10px] text-gray-500 font-medium">
          ☁ Auto-saved • syncs when online
        </p>
      </div>
    </div>
  );
}

export default function UmpireMatchScoringConsolePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#14212D]" />}>
      <UmpireScorecardInner matchId={id} />
    </Suspense>
  );
}
