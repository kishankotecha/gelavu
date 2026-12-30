"use client";

import React, { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Flag, Mic, MicOff, Octagon, Play, RotateCcw, ShieldAlert, Sparkles, UserCheck, Volume2, VolumeX } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { endMatchTimer, startMatchTimer } from "@/lib/matchTimingStore";
import { backendApi, profileApi } from "@/lib/api";
import { speakScoreCall, useAiVoiceScoring } from "@/features/umpire/useAiVoiceScoring";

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
  const [verifiedUmpire, setVerifiedUmpire] = useState<{
    id: string;
    name: string;
    emailMasked?: string;
    city?: string | null;
    isTournamentPlayer?: boolean;
  } | null>(null);
  const [umpireCandidates, setUmpireCandidates] = useState<
    Array<{
      id: string;
      name: string;
      emailMasked: string;
      city: string | null;
      isTournamentPlayer: boolean;
    }>
  >([]);
  const [searchingUmpire, setSearchingUmpire] = useState(false);
  const [qrExpired, setQrExpired] = useState(false);
  const [blockedReason, setBlockedReason] = useState<string | null>(null);
  const [needsAcceptance, setNeedsAcceptance] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [t1Score, setT1Score] = useState(0);
  const [t2Score, setT2Score] = useState(0);
  const [pointsPerSet, setPointsPerSet] = useState<number>(21);
  const [bestOfSets, setBestOfSets] = useState<number>(3);
  const [servingSide, setServingSide] = useState<1 | 2>(1);
  const [gameScores, setGameScores] = useState<{ t1: number; t2: number; winner: 1 | 2 }[]>([]);
  const [history, setHistory] = useState<
    { t1: number; t2: number; server: 1 | 2; gameScores?: { t1: number; t2: number; winner: 1 | 2 }[] }[]
  >([]);
  const [matchStarted, setMatchStarted] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [queuedSyncCount, setQueuedSyncCount] = useState(0);
  const [matchEnded, setMatchEnded] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [aiVoiceEnabled, setAiVoiceEnabled] = useState(false);
  const [aiAnnounceEnabled, setAiAnnounceEnabled] = useState(true);
  const [walkoverOpen, setWalkoverOpen] = useState(false);
  const [sportCode, setSportCode] = useState<string>(() => (searchParams.get("sport") || "BADMINTON").toUpperCase());

  const isCricket = sportCode === "BOX_CRICKET";
  const isFutsal = sportCode === "FUTSAL";
  const isGamesSport = sportCode === "PADEL" || sportCode === "TENNIS";
  const unitLabel = isCricket ? "Runs" : isFutsal ? "Goals" : isGamesSport ? "Games" : "Points";
  const periodLabel = isCricket ? "Innings" : isFutsal ? "Half" : isGamesSport ? "Set" : "Game";
  const actionBtnLabel = isCricket ? "+1 Run" : isFutsal ? "+ Goal" : isGamesSport ? "+ Game" : "+ Point";

  const capPoints = pointsPerSet === 21 ? 30 : pointsPerSet === 15 ? 21 : pointsPerSet === 11 ? 15 : pointsPerSet + 9;
  const setsToWin = Math.ceil(bestOfSets / 2);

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
        if (m.sport) setSportCode(String(m.sport).toUpperCase());
        if (m.assignedUmpireName) {
          setAssignedUmpire(String(m.assignedUmpireName));
          setRefereeNameInput(String(m.assignedUmpireName));
        }
        if (typeof m.t1Score === "number") setT1Score(m.t1Score);
        if (typeof m.t2Score === "number") setT2Score(m.t2Score);
        if (typeof m.pointsPerSet === "number") setPointsPerSet(m.pointsPerSet);
        if (typeof m.bestOfSets === "number") setBestOfSets(m.bestOfSets);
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

  // Auto-verify if the user is already signed in to Gelavu on this device
  useEffect(() => {
    if (!needsAcceptance) return;
    let cancelled = false;
    profileApi.getMe().then((me) => {
      if (cancelled || !me?.id || !me?.name) return;
      const name = String(me.name);
      const email = typeof me.email === "string" ? me.email : undefined;
      const cityObj = me.city as { name?: string } | string | null | undefined;
      const city = typeof cityObj === "string" ? cityObj : cityObj?.name || null;
      setVerifiedUmpire((prev) =>
        prev ?? {
          id: String(me.id),
          name,
          emailMasked: email,
          city,
        }
      );
      setRefereeNameInput((prev) => prev || name);
    });
    return () => { cancelled = true; };
  }, [needsAcceptance]);

  // Live verify typed referee name/email against registered Gelavu players
  useEffect(() => {
    if (!needsAcceptance) return;
    const q = refereeNameInput.trim();
    if (verifiedUmpire && verifiedUmpire.name.toLowerCase() === q.toLowerCase()) {
      setUmpireCandidates([]);
      return;
    }
    if (q.length < 2) {
      setUmpireCandidates([]);
      setSearchingUmpire(false);
      return;
    }
    let cancelled = false;
    setSearchingUmpire(true);
    const timer = setTimeout(() => {
      backendApi.verifyUmpireCandidate(tournamentId, q).then((res) => {
        if (cancelled) return;
        setSearchingUmpire(false);
        const list = res?.candidates || [];
        setUmpireCandidates(list);
      });
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [needsAcceptance, refereeNameInput, tournamentId, verifiedUmpire]);

  const handleAcceptAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (!verifiedUmpire) {
      showToast("Please select your verified Gelavu player profile first.", "error");
      return;
    }
    setAccepting(true);
    const res = await backendApi.acceptMatchQr(tournamentId, matchId, {
      category,
      token,
      deviceId,
      umpireName: verifiedUmpire.name,
      umpireUserId: verifiedUmpire.id,
    });
    setAccepting(false);
    if (!res?.accepted) {
      showToast("Could not claim match QR — ensure you are registered or not already claimed.", "error");
      return;
    }
    setAssignedUmpire(verifiedUmpire.name);
    setNeedsAcceptance(false);
    setAiVoiceEnabled(true);
    showToast("Match accepted & AI Voice Scoring ready!", "success");
  };

  // Local-first offline scoring queue: persists rallies locally when hall Wi-Fi drops and auto-flushes on reconnect
  useEffect(() => {
    if (typeof window === "undefined") return;
    setIsOnline(navigator.onLine);
    const storageKey = `gelavu_offline_score:${matchId}`;

    const flushQueued = async () => {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return;
      try {
        const queued = JSON.parse(raw);
        const res = await backendApi.updateFixtureMatch(
          queued.tournamentId,
          queued.matchId,
          queued.payload
        );
        if (res !== null) {
          localStorage.removeItem(storageKey);
          setQueuedSyncCount(0);
          showToast("Offline scores synced to tournament!", "success");
        }
      } catch {
        // Retry on next online event
      }
    };

    const onOnline = () => {
      setIsOnline(true);
      void flushQueued();
    };
    const onOffline = () => setIsOnline(false);

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    if (navigator.onLine) {
      void flushQueued();
    }
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [matchId, showToast]);

  const syncScoreToFixture = (
    nextT1: number,
    nextT2: number,
    nextServer: 1 | 2,
    nextHistory: { t1: number; t2: number; server: 1 | 2; gameScores?: { t1: number; t2: number; winner: 1 | 2 }[] }[],
    status: "LIVE" | "COMPLETED",
    completedGames: { t1: number; t2: number; winner: 1 | 2 }[] = gameScores,
    explicitWinner?: string
  ) => {
    if (!token || qrExpired) return;
    const g1Wins = completedGames.filter((g) => g.winner === 1).length;
    const g2Wins = completedGames.filter((g) => g.winner === 2).length;
    const winner =
      status === "COMPLETED"
        ? explicitWinner ||
          (g1Wins !== g2Wins
            ? g1Wins > g2Wins
              ? team1
              : team2
            : nextT1 >= nextT2
            ? team1
            : team2)
        : undefined;
    const scoreStr = explicitWinner
      ? `W/O (${nextT1}-${nextT2})`
      : status === "COMPLETED" && completedGames.length > 0
      ? completedGames.map((g) => `${g.t1}-${g.t2}`).join(", ")
      : `${nextT1}-${nextT2}`;
    const payload = {
      category,
      token,
      deviceId,
      t1Score: nextT1,
      t2Score: nextT2,
      servingSide: nextServer,
      pointHistory: nextHistory,
      score: scoreStr,
      status,
      ...(winner ? { winner } : {}),
    };

    const storageKey = `gelavu_offline_score:${matchId}`;
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(
          storageKey,
          JSON.stringify({ tournamentId, matchId, payload })
        );
      } catch {
        // Storage quota fallback
      }
    }

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setQueuedSyncCount((c) => c + 1);
      return;
    }

    void backendApi
      .updateFixtureMatch(tournamentId, matchId, payload)
      .then((res) => {
        if (res === null) {
          if (typeof navigator !== "undefined" && !navigator.onLine) {
            setQueuedSyncCount((c) => c + 1);
          } else {
            setBlockedReason("This match was transferred to another referee by the Host or expired.");
          }
        } else if (typeof window !== "undefined") {
          localStorage.removeItem(storageKey);
          setQueuedSyncCount(0);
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

    const nextHistory = [
      ...history,
      { t1: t1Score, t2: t2Score, server: servingSide, gameScores },
    ];
    const nextT1 = team === 1 ? t1Score + 1 : t1Score;
    const nextT2 = team === 2 ? t2Score + 1 : t2Score;

    const s1Won = (nextT1 >= pointsPerSet && nextT1 - nextT2 >= 2) || nextT1 >= capPoints;
    const s2Won = (nextT2 >= pointsPerSet && nextT2 - nextT1 >= 2) || nextT2 >= capPoints;
    const gameWinner: 1 | 2 | null = s1Won ? 1 : s2Won ? 2 : null;

    setHistory(nextHistory);
    setServingSide(team);
    if (!matchStarted) setMatchStarted(true);

    if (gameWinner) {
      const nextGames = [...gameScores, { t1: nextT1, t2: nextT2, winner: gameWinner }];
      const wins1 = nextGames.filter((g) => g.winner === 1).length;
      const wins2 = nextGames.filter((g) => g.winner === 2).length;
      setGameScores(nextGames);

      if (wins1 >= setsToWin || wins2 >= setsToWin) {
        setT1Score(nextT1);
        setT2Score(nextT2);
        setMatchEnded(true);
        setQrExpired(true);
        syncScoreToFixture(nextT1, nextT2, team, nextHistory, "COMPLETED", nextGames);
        const rec = endMatchTimer(
          tournamentId,
          matchId,
          courtLabel,
          Math.max(8, Math.round(elapsedSeconds / 60) || 20)
        );
        const winnerName = gameWinner === 1 ? team1 : team2;
        if (aiAnnounceEnabled) {
          speakScoreCall(`Game and match, ${winnerName}, ${nextT1} to ${nextT2}`);
        }
        showToast(`${winnerName} won the match (${rec.durationMinutes}m)! QR expired.`, "success");
      } else {
        // Advance to next game and reset points to 0-0
        setT1Score(0);
        setT2Score(0);
        syncScoreToFixture(0, 0, gameWinner, nextHistory, "LIVE", nextGames);
        const winnerName = gameWinner === 1 ? team1 : team2;
        if (aiAnnounceEnabled) {
          speakScoreCall(`Game ${nextGames.length}, ${winnerName}, ${nextT1} to ${nextT2}. Love all, play.`);
        }
        showToast(
          `Game ${String(nextGames.length).padStart(2, "0")} won (${nextT1}–${nextT2}). Starting Game ${String(nextGames.length + 1).padStart(2, "0")}.`,
          "success"
        );
      }
      return;
    }

    setT1Score(nextT1);
    setT2Score(nextT2);
    syncScoreToFixture(nextT1, nextT2, team, nextHistory, "LIVE", gameScores);

    if (aiAnnounceEnabled) {
      const serverScore = team === 1 ? nextT1 : nextT2;
      const receiverScore = team === 1 ? nextT2 : nextT1;
      const serviceOver = servingSide !== team ? "Service over. " : "";
      const isGamePoint =
        (serverScore === pointsPerSet - 1 && serverScore > receiverScore) ||
        (receiverScore === pointsPerSet - 1 && receiverScore > serverScore);
      const callPrefix = isGamePoint ? "Game point. " : "";
      const call =
        nextT1 === nextT2
          ? `${nextT1} all`
          : `${serverScore} ${receiverScore === 0 ? "love" : receiverScore}`;
      speakScoreCall(`${serviceOver}${callPrefix}${call}`);
    }
  };

  const handleUndo = () => {
    if (history.length === 0 || matchEnded || qrExpired) {
      showToast("No point history to undo", "info");
      return;
    }
    const last = history[history.length - 1];
    const nextHistory = history.slice(0, history.length - 1);
    const restoredGames = last.gameScores ?? gameScores;
    setHistory(nextHistory);
    setGameScores(restoredGames);
    setT1Score(last.t1);
    setT2Score(last.t2);
    setServingSide(last.server);
    syncScoreToFixture(last.t1, last.t2, last.server, nextHistory, "LIVE", restoredGames);
    showToast("Last point undone", "info");
  };

  const handleWalkover = () => {
    if (!canScore) return;
    setWalkoverOpen(true);
  };

  const confirmWalkover = (winnerSide: 1 | 2) => {
    const winnerName = winnerSide === 1 ? team1 : team2;
    setWalkoverOpen(false);
    setMatchEnded(true);
    setQrExpired(true);
    syncScoreToFixture(t1Score, t2Score, servingSide, history, "COMPLETED", gameScores, winnerName);
    endMatchTimer(tournamentId, matchId, courtLabel, Math.max(1, Math.round(elapsedSeconds / 60) || 1));
    if (aiAnnounceEnabled) {
      speakScoreCall(`Walkover awarded to ${winnerName}.`);
    }
    showToast(`Walkover awarded to ${winnerName}. Match completed.`, "success");
  };

  const handleStartMatch = () => {
    setMatchStarted(true);
    setMatchEnded(false);
    setAiVoiceEnabled(true);
    startMatchTimer(tournamentId, matchId, courtLabel);
    syncScoreToFixture(t1Score, t2Score, servingSide, history, "LIVE");
    if (aiAnnounceEnabled) {
      speakScoreCall("Love all. Play.");
    }
    showToast("Match started! AI live scoring active.", "success");
  };

  const handleEndMatch = () => {
    setMatchEnded(true);
    setQrExpired(true);
    syncScoreToFixture(t1Score, t2Score, servingSide, history, "COMPLETED");
    const rec = endMatchTimer(tournamentId, matchId, courtLabel, Math.max(8, Math.round(elapsedSeconds / 60) || 20));
    showToast(`Match finished (${rec.durationMinutes}m)! QR expired & fixtures updated.`, "success");
  };

  const currentGameNum = Math.min(gameScores.length + 1, bestOfSets);
  const wins1 = gameScores.filter((g) => g.winner === 1).length;
  const wins2 = gameScores.filter((g) => g.winner === 2).length;
  const canScore = !matchEnded && !qrExpired && !needsAcceptance && !blockedReason;

  const aiVoice = useAiVoiceScoring({
    enabled: aiVoiceEnabled && canScore,
    canScore,
    team1,
    team2,
    t1Score,
    t2Score,
    servingSide,
    onPoint: addPoint,
    onUndo: handleUndo,
    onStart: handleStartMatch,
  });
  const currentGameHistory = history.filter(
    (h) => (h.gameScores?.length ?? 0) === gameScores.length
  );
  const rallies = currentGameHistory.map((prev, idx) => {
    const next =
      idx + 1 < currentGameHistory.length
        ? currentGameHistory[idx + 1]
        : { t1: t1Score, t2: t2Score };
    const scorer: 1 | 2 = next.t1 > prev.t1 ? 1 : 2;
    return { rally: idx + 1, scorer, t1: next.t1, t2: next.t2 };
  });
  const t1Pts = rallies.filter((r) => r.scorer === 1).length;
  const t1Pct = rallies.length ? Math.round((t1Pts / rallies.length) * 100) : 0;

  if (blockedReason) {
    return (
      <main className="min-h-screen bg-[#F4F4F5] text-[#0A0A0A] flex items-center justify-center p-6">
        <section className="w-full max-w-md rounded-[28px] border-2 border-[#E4E4E7] bg-white p-8 text-center">
          <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-[#FF5A47]/10 text-[#FF5A47]"><ShieldAlert className="h-7 w-7" /></div>
          <p className="text-[11px] font-black uppercase tracking-[.2em] text-[#FF5A47]">Access restricted</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight">Session locked</h1>
          <p className="mt-3 text-sm leading-6 text-[#6B6B70]">{blockedReason}</p>
          <Link href="/umpire" className="mt-7 inline-flex h-12 items-center justify-center rounded-xl bg-[#FF5A47] px-6 text-sm font-extrabold text-white">Return to QR scanner</Link>
        </section>
      </main>
    );
  }

  if (qrExpired && matchEnded) {
    return (
      <main className="min-h-screen bg-[#F4F4F5] text-[#0A0A0A] flex items-center justify-center p-6">
        <section className="w-full max-w-lg rounded-[28px] border-2 border-[#E4E4E7] bg-white p-8 text-center">
          <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-[#3BF0B0]/20 text-[#087A58]"><ShieldAlert className="h-7 w-7" /></div>
          <p className="text-[11px] font-black uppercase tracking-[.2em] text-[#087A58]">Official result synced</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight">Match completed</h1>
          <div className="my-7 grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-2xl bg-[#F4F4F5] p-5">
            <span className="text-sm font-bold">{team1}</span><strong className="font-mono text-3xl">{t1Score}–{t2Score}</strong><span className="text-sm font-bold">{team2}</span>
          </div>
          <p className="text-sm leading-6 text-[#6B6B70]">The final score has been synced to the tournament fixtures. This match QR code is now expired.</p>
          <Link href="/umpire" className="mt-7 inline-flex h-12 items-center justify-center rounded-xl bg-[#FF5A47] px-6 text-sm font-extrabold text-white">Scan next match</Link>
        </section>
      </main>
    );
  }

  if (needsAcceptance) {
    return (
      <main className="min-h-screen bg-[#F4F4F5] px-4 py-8 text-[#0A0A0A] sm:grid sm:place-items-center">
        <form onSubmit={handleAcceptAssignment} className="mx-auto w-full max-w-xl overflow-hidden rounded-[28px] border-2 border-[#E4E4E7] bg-white">
          <div className="bg-[#FF5A47] px-6 py-7 text-white sm:px-8">
            <p className="text-[11px] font-black uppercase tracking-[.2em]">Umpire assignment · verification</p>
            <h1 className="mt-3 text-3xl font-black tracking-tight">You’re on the court.</h1>
            <p className="mt-2 text-sm font-semibold text-white/85">{courtLabel} <span className="px-1">/</span> {roundLabel}</p>
          </div>
          <div className="space-y-6 p-6 sm:p-8">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-2xl bg-[#F4F4F5] p-5">
              <strong className="min-w-0 text-sm sm:text-base">{team1}</strong><span className="text-xs font-black text-[#6B6B70]">VS</span><strong className="min-w-0 text-right text-sm sm:text-base">{team2}</strong>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-bold text-[#6B6B70]"><span className="rounded-lg bg-[#F4F4F5] px-3 py-2">{category}</span><span className="rounded-lg bg-[#F4F4F5] px-3 py-2">{pointsPerSet} points</span><span className="rounded-lg bg-[#F4F4F5] px-3 py-2">Best of {bestOfSets}</span></div>
            {(t1Score > 0 || t2Score > 0) && <p className="rounded-xl border border-[#3BF0B0] bg-[#E9FFF7] px-4 py-3 text-sm font-bold text-[#087A58]">Resuming match at {t1Score}–{t2Score}. Previous points are preserved.</p>}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="referee-lookup"
                  className="block text-[11px] font-black uppercase tracking-widest text-[#6B6B70]"
                >
                  Registered Gelavu Player / Referee
                </label>
                {verifiedUmpire && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#3BF0B0]/25 px-2.5 py-0.5 text-[10px] font-extrabold text-[#087A58]">
                    <CheckCircle2 className="h-3 w-3" />
                    Verified
                  </span>
                )}
              </div>

              <input
                id="referee-lookup"
                type="text"
                value={refereeNameInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setRefereeNameInput(val);
                  if (verifiedUmpire && val.trim().toLowerCase() !== verifiedUmpire.name.toLowerCase()) {
                    setVerifiedUmpire(null);
                  }
                }}
                placeholder="Type your registered name or email"
                required
                autoComplete="off"
                className={`h-12 w-full rounded-xl border-2 bg-white px-4 text-sm font-semibold outline-none transition ${
                  verifiedUmpire
                    ? "border-[#3BF0B0] focus:border-[#087A58]"
                    : "border-[#E4E4E7] focus:border-[#FF5A47]"
                }`}
              />

              {searchingUmpire && (
                <p className="text-[11px] font-medium text-[#6B6B70]">Checking registered players…</p>
              )}

              {!verifiedUmpire && umpireCandidates.length > 0 && (
                <div className="divide-y divide-[#E4E4E7] overflow-hidden rounded-xl border-2 border-[#E4E4E7] bg-white">
                  {umpireCandidates.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setVerifiedUmpire(c);
                        setRefereeNameInput(c.name);
                        setUmpireCandidates([]);
                      }}
                      className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition hover:bg-[#F4F4F5]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold text-[#0A0A0A]">{c.name}</p>
                        <p className="truncate text-[11px] text-[#6B6B70]">
                          {c.emailMasked}
                          {c.city ? ` · ${c.city}` : ""}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          c.isTournamentPlayer
                            ? "bg-[#3BF0B0]/25 text-[#087A58]"
                            : "bg-[#F4F4F5] text-[#6B6B70]"
                        }`}
                      >
                        {c.isTournamentPlayer ? "Tournament Player" : "Gelavu Member"}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {!verifiedUmpire &&
                !searchingUmpire &&
                refereeNameInput.trim().length >= 2 &&
                umpireCandidates.length === 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FF5A47]/30 bg-[#FFF7F5] px-3.5 py-2.5 text-xs">
                    <span className="font-semibold text-[#0A0A0A]">
                      No registered Gelavu player found for “{refereeNameInput.trim()}”.
                    </span>
                    <Link
                      href={`/login?redirect=${encodeURIComponent(
                        typeof window !== "undefined" ? window.location.pathname + window.location.search : "/umpire"
                      )}`}
                      className="inline-flex items-center gap-1 font-extrabold text-[#FF5A47] hover:underline"
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      Register / Sign in
                    </Link>
                  </div>
                )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Link href="/umpire" className="flex h-12 items-center justify-center rounded-xl border-2 border-[#E4E4E7] text-sm font-extrabold">
                Decline
              </Link>
              <button
                type="submit"
                disabled={accepting || !verifiedUmpire}
                className="h-12 rounded-xl bg-[#FF5A47] text-sm font-extrabold text-white transition hover:bg-[#e94b39] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {accepting ? "Securing assignment…" : "Accept assignment"}
              </button>
            </div>
            <p className="text-center text-xs leading-5 text-[#6B6B70]">Accepting locks this match QR to your device to prevent duplicate scoring sessions.</p>
          </div>
        </form>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white text-[#0A0A0A] selection:bg-[#FF5A47] selection:text-white">
      <div className="mx-auto flex min-h-screen w-full max-w-[1160px] flex-col px-4 pb-8 sm:px-6 lg:px-8">
        <header className="border-b-2 border-[#E4E4E7] pb-5 pt-5 sm:pb-7">
          <div className="flex items-center justify-between gap-3">
            <Link href="/umpire" aria-label="Back to scanner" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-[#0A0A0A] transition hover:bg-[#0A0A0A] hover:text-white"><ArrowLeft className="h-5 w-5" /></Link>
            <div className="min-w-0 flex-1 text-center"><p className="truncate text-[10px] font-black uppercase tracking-[.2em] text-[#6B6B70]">{courtLabel} · {roundLabel}</p><p className="mt-1 truncate text-xs font-extrabold sm:text-sm">{category}</p></div>
            <span className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-full border-2 px-3 text-[10px] font-black uppercase tracking-wider ${matchEnded ? "border-[#087A58] text-[#087A58]" : matchStarted ? "border-[#FF5A47] text-[#FF5A47]" : "border-[#E4E4E7] text-[#6B6B70]"}`}><i className={`h-2 w-2 rounded-full ${matchEnded ? "bg-[#087A58]" : matchStarted ? "animate-pulse bg-[#FF5A47]" : "bg-[#A1A1AA]"}`} />{matchEnded ? "Done" : matchStarted ? `Live · ${formattedClock}` : "Ready"}</span>
          </div>
          <div className="mt-7 flex flex-wrap items-end justify-between gap-4">
            <div><p className="text-[11px] font-black uppercase tracking-[.22em] text-[#FF5A47]">Official match scoring</p><h1 className="mt-1 text-5xl font-black leading-[.95] tracking-[-.07em] sm:text-7xl">Match<br className="sm:hidden" /> control.</h1></div>
            <div className="flex items-center gap-2 rounded-xl bg-[#F4F4F5] px-3 py-2 text-xs font-bold text-[#3F3F46]"><span className="h-2 w-2 rounded-full bg-[#3BF0B0]" /> QR verified <span className="text-[#A1A1AA]">/</span> {assignedUmpire || "Umpire"}</div>
          </div>
          <div className="mt-6 flex flex-wrap gap-2">{[`${pointsPerSet} points`, `Best of ${bestOfSets}`, `Win by 2 · cap ${pointsPerSet === 21 ? 30 : pointsPerSet === 15 ? 21 : 15}`, `${history.length} rallies`].map((chip) => <span key={chip} className="rounded-lg border border-[#E4E4E7] px-3 py-2 text-[10px] font-extrabold uppercase tracking-wide text-[#6B6B70]">{chip}</span>)}</div>
        </header>

        {/* AI Live Scoring & Voice Console */}
        <section className="mt-5">
          <div className={`flex flex-col gap-3 rounded-2xl border-2 p-3.5 transition-all sm:flex-row sm:items-center sm:justify-between sm:px-5 ${
            aiVoice.listening
              ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
              : "border-[#E4E4E7] bg-[#F4F4F5] text-[#0A0A0A]"
          }`}>
            <div className="flex items-center gap-3 min-w-0">
              <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                aiVoice.listening ? "bg-[#3BF0B0] text-[#0A0A0A]" : "bg-white text-[#FF5A47]"
              }`}>
                {aiVoice.listening ? (
                  <div className="flex items-end gap-0.5 h-4">
                    <span className="w-1 h-2 rounded-full bg-current animate-pulse" />
                    <span className="w-1 h-4 rounded-full bg-current animate-pulse [animation-delay:150ms]" />
                    <span className="w-1 h-3 rounded-full bg-current animate-pulse [animation-delay:300ms]" />
                    <span className="w-1 h-4 rounded-full bg-current animate-pulse [animation-delay:75ms]" />
                  </div>
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-xs font-extrabold tracking-tight">
                    {aiVoice.listening ? "AI Voice Scoring · Listening" : "AI Voice Scoring"}
                  </p>
                  {aiVoice.lastAction && (
                    <span className="rounded-full bg-[#3BF0B0]/20 px-2 py-0.5 text-[10px] font-bold text-[#3BF0B0]">
                      {aiVoice.lastAction}
                    </span>
                  )}
                </div>
                <p className={`truncate text-[11px] ${aiVoice.listening ? "text-white/70" : "text-[#6B6B70]"}`}>
                  {aiVoice.micError
                    ? aiVoice.micError
                    : !aiVoice.supported
                    ? "Voice recognition requires Chrome or Safari"
                    : aiVoice.lastHeard
                    ? `Heard: “${aiVoice.lastHeard}”`
                    : `Say player name, “Side A/B”, “15–12”, or “Undo”`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setAiAnnounceEnabled((v) => !v)}
                aria-label="Toggle voice callouts"
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-[11px] font-bold transition ${
                  aiVoice.listening
                    ? aiAnnounceEnabled
                      ? "border-white/25 bg-white/10 text-white"
                      : "border-white/10 text-white/50"
                    : aiAnnounceEnabled
                    ? "border-[#0A0A0A] bg-white text-[#0A0A0A]"
                    : "border-[#E4E4E7] bg-white text-[#6B6B70]"
                }`}
              >
                {aiAnnounceEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                <span>Callouts</span>
              </button>

              <button
                type="button"
                disabled={!aiVoice.supported}
                onClick={() => setAiVoiceEnabled((v) => !v)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-[11px] font-extrabold transition disabled:opacity-40 ${
                  aiVoiceEnabled
                    ? "bg-[#FF5A47] text-white"
                    : "bg-[#0A0A0A] text-white"
                }`}
              >
                {aiVoiceEnabled ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
                <span>{aiVoiceEnabled ? "Mic On" : "Enable AI Mic"}</span>
              </button>
            </div>
          </div>
        </section>

        <section className="py-5 sm:py-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-black tracking-tight sm:text-xl">Live scoreboard</h2>
            <span className="text-[10px] font-black uppercase tracking-[.18em] text-[#6B6B70]">
              {periodLabel} {String(currentGameNum).padStart(2, "0")} / {bestOfSets} · {isCricket ? "Innings" : "Sets"} {wins1}–{wins2}
            </span>
          </div>
          <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr] md:items-stretch">
            <button
              type="button"
              onClick={() => addPoint(1)}
              disabled={!canScore}
              aria-label={`Add point to ${team1}`}
              className={`group relative flex min-h-[210px] flex-col justify-between overflow-hidden rounded-[26px] border-2 p-5 text-left transition-all active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[250px] sm:p-6 ${
                servingSide === 1
                  ? "border-[#FF5A47] bg-[#FFF7F5] shadow-[0_10px_30px_-12px_rgba(255,90,71,0.3)]"
                  : "border-[#E4E4E7] bg-[#F4F4F5] hover:border-[#0A0A0A]/30"
              }`}
            >
              <div className="flex w-full items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-[.2em] text-[#6B6B70]">
                    Side A · {isCricket ? (servingSide === 1 ? "Batting" : "Bowling") : isFutsal ? "Home / Side A" : servingSide === 1 ? (t1Score % 2 === 0 ? "Right Box (Even)" : "Left Box (Odd)") : "Receiving"}
                  </p>
                  <h3 className="mt-1.5 text-lg font-black leading-snug tracking-tight sm:text-2xl">{team1}</h3>
                </div>
                {servingSide === 1 && (
                  <span className="shrink-0 rounded-full bg-[#FF5A47] px-3 py-1 text-[9px] font-black uppercase tracking-wider text-white">
                    {isCricket ? "Batting" : isFutsal ? "Active" : "Serving"}
                  </span>
                )}
              </div>
              <div className="mt-6 flex w-full items-end justify-between gap-3">
                <span className="font-mono text-7xl font-black leading-[.82] tracking-[-.08em] tabular-nums sm:text-[104px]">
                  {String(t1Score).padStart(2, "0")}
                </span>
                <span className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#FF5A47] px-5 text-xs font-extrabold text-white shadow-sm transition group-hover:bg-[#ed4d3b]">
                  {actionBtnLabel}
                </span>
              </div>
            </button>

            <div className="flex items-center justify-center py-0.5 md:px-1">
              <span className="text-xs font-black tracking-[.18em] text-[#A1A1AA]">VS</span>
            </div>

            <button
              type="button"
              onClick={() => addPoint(2)}
              disabled={!canScore}
              aria-label={`Add point to ${team2}`}
              className={`group relative flex min-h-[210px] flex-col justify-between overflow-hidden rounded-[26px] border-2 p-5 text-left transition-all active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[250px] sm:p-6 ${
                servingSide === 2
                  ? "border-[#FF5A47] bg-[#FFF7F5] shadow-[0_10px_30px_-12px_rgba(255,90,71,0.3)]"
                  : "border-[#E4E4E7] bg-[#F4F4F5] hover:border-[#0A0A0A]/30"
              }`}
            >
              <div className="flex w-full items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-[.2em] text-[#6B6B70]">
                    Side B · {isCricket ? (servingSide === 2 ? "Batting" : "Bowling") : isFutsal ? "Away / Side B" : servingSide === 2 ? (t2Score % 2 === 0 ? "Right Box (Even)" : "Left Box (Odd)") : "Receiving"}
                  </p>
                  <h3 className="mt-1.5 text-lg font-black leading-snug tracking-tight sm:text-2xl">{team2}</h3>
                </div>
                {servingSide === 2 && (
                  <span className="shrink-0 rounded-full bg-[#FF5A47] px-3 py-1 text-[9px] font-black uppercase tracking-wider text-white">
                    {isCricket ? "Batting" : isFutsal ? "Active" : "Serving"}
                  </span>
                )}
              </div>
              <div className="mt-6 flex w-full items-end justify-between gap-3">
                <span className="font-mono text-7xl font-black leading-[.82] tracking-[-.08em] tabular-nums sm:text-[104px]">
                  {String(t2Score).padStart(2, "0")}
                </span>
                <span className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#0A0A0A] px-5 text-xs font-extrabold text-white shadow-sm transition group-hover:bg-[#27272a]">
                  {actionBtnLabel}
                </span>
              </div>
            </button>
          </div>
        </section>

        <section className="border-y-2 border-[#E4E4E7] py-5">
          <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-black tracking-tight">Game progression</h2><span className="text-[10px] font-black uppercase tracking-[.16em] text-[#6B6B70]">Match format</span></div>
          <div className={`grid gap-2 ${bestOfSets === 1 ? "grid-cols-1" : bestOfSets === 3 ? "grid-cols-3" : "grid-cols-5"}`}>
            {Array.from({ length: bestOfSets }).map((_, idx) => {
              const completed = gameScores[idx];
              const isActive = !completed && idx === gameScores.length && !matchEnded;
              const scoreText = completed
                ? `${completed.t1} – ${completed.t2}`
                : isActive
                ? `${t1Score} – ${t2Score}`
                : "— : —";
              const statusText = completed
                ? `Won · ${(completed.winner === 1 ? team1 : team2).split(" ")[0]}`
                : isActive
                ? "In progress"
                : "Upcoming";
              return (
                <div
                  key={idx}
                  className={`rounded-xl border-2 p-3 ${
                    isActive
                      ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
                      : completed
                      ? "border-[#3BF0B0] bg-[#E9FFF7] text-[#087A58]"
                      : "border-[#E4E4E7] bg-white text-[#A1A1AA]"
                  }`}
                >
                  <p className="text-[9px] font-black uppercase tracking-[.16em]">
                    {periodLabel} {String(idx + 1).padStart(2, "0")}
                  </p>
                  <p className="mt-2 font-mono text-xl font-black tabular-nums">{scoreText}</p>
                  <p className="mt-1 truncate text-[9px] font-bold uppercase tracking-wider opacity-75">
                    {statusText}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {rallies.length > 0 && (
          <section className="py-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-black tracking-tight">Rally timeline</h2>
              <span className="text-[10px] font-black uppercase tracking-[.16em] text-[#6B6B70]">{rallies.length} points recorded</span>
            </div>
            <div className="rounded-[22px] border-2 border-[#E4E4E7] p-4 sm:p-5">
              <div className="mb-4 flex h-2 overflow-hidden rounded-full bg-[#E4E4E7]">
                <div className="bg-[#FF5A47] transition-all" style={{ width: `${t1Pct}%` }} />
                <div className="flex-1 bg-[#0A0A0A]" />
              </div>
              <div className="mb-4 flex justify-between gap-3 text-[10px] font-extrabold">
                <span className="text-[#FF5A47]">{team1} · {t1Pct}%</span>
                <span className="text-right">{team2} · {100 - t1Pct}%</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {rallies.map((r) => (
                  <div key={r.rally} className="flex w-[34px] flex-col items-center gap-1.5">
                      <span className="font-mono text-[9px] text-[#6B6B70]">#{r.rally}</span>
                      <span
                        className={`grid h-7 w-7 place-items-center rounded-lg font-mono text-[11px] font-black ${r.scorer === 1
                            ? "bg-[#FF5A47] text-white"
                            : "bg-[#F4F4F5] text-[#A1A1AA]"
                          }`}
                      >
                        {r.scorer === 1 ? r.t1 : "·"}
                      </span>
                      <span
                        className={`grid h-7 w-7 place-items-center rounded-lg font-mono text-[11px] font-black ${r.scorer === 2
                            ? "bg-[#0A0A0A] text-white"
                            : "bg-[#F4F4F5] text-[#A1A1AA]"
                          }`}
                      >
                        {r.scorer === 2 ? r.t2 : "·"}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          </section>
        )}

        <section className="mt-auto pt-5">
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0 || matchEnded || qrExpired}
              className="flex min-h-[58px] items-center justify-center gap-2 rounded-xl border-2 border-[#E4E4E7] bg-white px-2 text-xs font-extrabold transition hover:border-[#0A0A0A] disabled:opacity-40 sm:text-sm"
            >
              <RotateCcw className="h-4 w-4" />
              Undo
            </button>
            <button
              type="button"
              onClick={handleWalkover}
              disabled={!canScore}
              className="flex min-h-[58px] items-center justify-center gap-2 rounded-xl border-2 border-[#E4E4E7] bg-white px-2 text-xs font-extrabold transition hover:border-[#0A0A0A] disabled:opacity-40 sm:text-sm"
            >
              <Flag className="h-4 w-4" />
              Walkover
            </button>
            {!matchStarted ? (
              <button
                type="button"
                onClick={handleStartMatch}
                disabled={!canScore}
                className="flex min-h-[58px] items-center justify-center gap-2 rounded-xl bg-[#FF5A47] px-2 text-xs font-black text-white transition hover:bg-[#e94b39] disabled:opacity-40 sm:text-sm"
              >
                <Play className="h-4 w-4 fill-current" />
                Start match
              </button>
            ) : (
              <button
                type="button"
                onClick={handleEndMatch}
                disabled={matchEnded || qrExpired}
                className="flex min-h-[58px] items-center justify-center gap-2 rounded-xl bg-[#0A0A0A] px-2 text-xs font-black text-white transition hover:bg-[#27272a] disabled:opacity-40 sm:text-sm"
              >
                <Octagon className="h-4 w-4" />
                {matchEnded ? "Ended" : "End match"}
              </button>
            )}
          </div>
        </section>
      </div>

      {walkoverOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Award walkover"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center"
          onClick={() => setWalkoverOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-[24px] border-2 border-[#E4E4E7] bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-[10px] font-black uppercase tracking-[.2em] text-[#FF5A47]">
              Walkover
            </p>
            <h3 className="mt-1 text-lg font-black text-[#0A0A0A]">
              Which side advances?
            </h3>
            <p className="mt-1 text-xs text-[#6B6B70]">
              This will end the match, record a walkover result, and expire the QR code.
            </p>
            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={() => confirmWalkover(1)}
                className="flex w-full items-center justify-between rounded-xl border-2 border-[#E4E4E7] bg-[#F4F4F5] px-4 py-3 text-left text-sm font-bold text-[#0A0A0A] transition hover:border-[#FF5A47] hover:bg-[#FFF7F5]"
              >
                <span>{team1}</span>
                <span className="text-[11px] font-extrabold text-[#FF5A47]">Side A wins</span>
              </button>
              <button
                type="button"
                onClick={() => confirmWalkover(2)}
                className="flex w-full items-center justify-between rounded-xl border-2 border-[#E4E4E7] bg-[#F4F4F5] px-4 py-3 text-left text-sm font-bold text-[#0A0A0A] transition hover:border-[#0A0A0A]"
              >
                <span>{team2}</span>
                <span className="text-[11px] font-extrabold text-[#0A0A0A]">Side B wins</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setWalkoverOpen(false)}
              className="mt-3 h-10 w-full rounded-xl border border-[#E4E4E7] text-xs font-bold text-[#6B6B70] hover:bg-[#F4F4F5]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

export default function UmpireMatchScoringConsolePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <Suspense fallback={<div className="min-h-screen bg-[#F4F4F5]" />}><UmpireScorecardInner matchId={id} /></Suspense>;
}
