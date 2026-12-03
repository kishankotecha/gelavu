// Adaptive AI Match Timing Predictor & Court Ready Alert Store
// Learns from live tournament match durations + historical tournament data
import { backendApi } from "@/lib/api";

export interface MatchTimingRecord {
  matchId: string;
  tournamentId: string;
  court: string;
  status: "SCHEDULED" | "LIVE" | "COMPLETED";
  startedAt?: number;
  endedAt?: number;
  durationMinutes?: number;
}

export interface HistoricalMatchSample {
  tournamentId: string;
  matchId: string;
  durationMinutes: number;
  completedAt: number;
}

export interface CourtReadyAlert {
  id: string;
  tournamentId: string;
  matchId: string;
  team1: string;
  team2: string;
  court: string;
  venueName: string;
  etaWindow: string;
  message: string;
  sentAt: number;
}

export interface MatchPrediction {
  matchId: string;
  etaMinutes: number;
  predictedStartAt: number;
  formattedTime: string;
}

export interface PaceSummary {
  avgMinutes: number;
  currentTournamentSamples: number;
  historicalSamples: number;
  confidenceLabel: string;
  confidenceLevel: "high" | "medium" | "baseline";
}

const TIMING_KEY = "gelavu_match_timings_v1";
const HISTORY_KEY = "gelavu_match_duration_history_v1";
const ALERTS_KEY = "gelavu_court_ready_alerts_v1";
const BASELINE_MINUTES = 22;

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T, eventName?: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    if (eventName) {
      window.dispatchEvent(new CustomEvent(eventName));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function getTournamentTimings(tournamentId: string): Record<string, MatchTimingRecord> {
  const all = readJson<Record<string, Record<string, MatchTimingRecord>>>(TIMING_KEY, {});
  return all[tournamentId] ?? {};
}

export function startMatchTimer(tournamentId: string, matchId: string, court: string): MatchTimingRecord {
  const all = readJson<Record<string, Record<string, MatchTimingRecord>>>(TIMING_KEY, {});
  const tourMap = all[tournamentId] ?? {};
  const record: MatchTimingRecord = {
    matchId,
    tournamentId,
    court,
    status: "LIVE",
    startedAt: Date.now(),
  };
  tourMap[matchId] = record;
  all[tournamentId] = tourMap;
  writeJson(TIMING_KEY, all, "gelavu_match_timing_updated");
  void backendApi.startMatch(matchId, { tournamentId, court });
  return record;
}

export function endMatchTimer(
  tournamentId: string,
  matchId: string,
  court: string,
  fallbackMinutes = BASELINE_MINUTES
): MatchTimingRecord {
  const all = readJson<Record<string, Record<string, MatchTimingRecord>>>(TIMING_KEY, {});
  const tourMap = all[tournamentId] ?? {};
  const existing = tourMap[matchId];
  const endedAt = Date.now();
  const startedAt = existing?.startedAt ?? endedAt - fallbackMinutes * 60_000;
  const rawMinutes = Math.round((endedAt - startedAt) / 60_000);
  const durationMinutes = Math.max(8, Math.min(90, rawMinutes || fallbackMinutes));

  const record: MatchTimingRecord = {
    matchId,
    tournamentId,
    court: existing?.court ?? court,
    status: "COMPLETED",
    startedAt,
    endedAt,
    durationMinutes,
  };
  tourMap[matchId] = record;
  all[tournamentId] = tourMap;
  writeJson(TIMING_KEY, all, "gelavu_match_timing_updated");

  // Persist into cross-tournament historical learning store
  const history = readJson<HistoricalMatchSample[]>(HISTORY_KEY, []);
  const filtered = history.filter(
    (h) => !(h.tournamentId === tournamentId && h.matchId === matchId)
  );
  filtered.push({
    tournamentId,
    matchId,
    durationMinutes,
    completedAt: endedAt,
  });
  writeJson(HISTORY_KEY, filtered.slice(-200), "gelavu_match_timing_updated");
  void backendApi.endMatch(matchId, {
    tournamentId,
    court: existing?.court ?? court,
    fallbackMinutes: durationMinutes,
  });

  return record;
}

export function getAdaptivePace(tournamentId: string): PaceSummary {
  const history = readJson<HistoricalMatchSample[]>(HISTORY_KEY, []);
  const currentSamples = history.filter((h) => h.tournamentId === tournamentId);
  const pastSamples = history.filter((h) => h.tournamentId !== tournamentId);

  const avg = (arr: HistoricalMatchSample[]) =>
    arr.reduce((sum, s) => sum + s.durationMinutes, 0) / arr.length;

  // Blend current tournament live pace with cross-tournament history and baseline
  if (currentSamples.length >= 3) {
    const liveAvg = avg(currentSamples);
    const histAvg = pastSamples.length > 0 ? avg(pastSamples) : liveAvg;
    const blended = Math.round(liveAvg * 0.8 + histAvg * 0.2);
    return {
      avgMinutes: blended,
      currentTournamentSamples: currentSamples.length,
      historicalSamples: pastSamples.length,
      confidenceLabel: "High · Live tournament pace",
      confidenceLevel: "high",
    };
  }

  if (currentSamples.length > 0 || pastSamples.length >= 3) {
    const livePart = currentSamples.length > 0 ? avg(currentSamples) : BASELINE_MINUTES;
    const histPart = pastSamples.length > 0 ? avg(pastSamples) : BASELINE_MINUTES;
    const blended = Math.round(
      currentSamples.length > 0
        ? livePart * 0.55 + histPart * 0.3 + BASELINE_MINUTES * 0.15
        : histPart * 0.75 + BASELINE_MINUTES * 0.25
    );
    return {
      avgMinutes: blended,
      currentTournamentSamples: currentSamples.length,
      historicalSamples: pastSamples.length,
      confidenceLabel:
        currentSamples.length > 0
          ? "Adapting · Early matches + history"
          : "Historical · Past tournaments",
      confidenceLevel: "medium",
    };
  }

  return {
    avgMinutes: BASELINE_MINUTES,
    currentTournamentSamples: 0,
    historicalSamples: pastSamples.length,
    confidenceLabel: "Baseline · 22m BWF avg",
    confidenceLevel: "baseline",
  };
}

export function predictScheduleETAs(
  tournamentId: string,
  matches: Array<{ id: string; court: string; status: string }>,
  courtsCount = 4
): { pace: PaceSummary; predictions: Record<string, MatchPrediction> } {
  const pace = getAdaptivePace(tournamentId);
  const timings = getTournamentTimings(tournamentId);
  const now = Date.now();
  const courtCount = Math.max(1, courtsCount);

  // Track when each court slot becomes free (in minutes from now)
  const courtFreeInMin = new Array<number>(courtCount).fill(0);

  const liveMatches = matches.filter(
    (m) => timings[m.id]?.status === "LIVE" || m.status === "LIVE"
  );

  liveMatches.forEach((m, idx) => {
    const courtNum = parseInt(m.court.replace(/\D/g, ""), 10);
    const slot = Number.isFinite(courtNum) && courtNum >= 1 && courtNum <= courtCount
      ? courtNum - 1
      : idx % courtCount;
    const startedAt = timings[m.id]?.startedAt;
    const elapsedMin = startedAt ? Math.max(0, (now - startedAt) / 60_000) : pace.avgMinutes * 0.45;
    const remainingMin = Math.max(4, Math.round(pace.avgMinutes - elapsedMin));
    courtFreeInMin[slot] = Math.max(courtFreeInMin[slot], remainingMin);
  });

  const predictions: Record<string, MatchPrediction> = {};
  const scheduled = matches.filter(
    (m) => timings[m.id]?.status !== "LIVE" && timings[m.id]?.status !== "COMPLETED" && m.status !== "COMPLETED" && m.status !== "LIVE"
  );

  scheduled.forEach((m) => {
    // Assign to the earliest available court
    let bestSlot = 0;
    for (let i = 1; i < courtFreeInMin.length; i++) {
      if (courtFreeInMin[i] < courtFreeInMin[bestSlot]) bestSlot = i;
    }
    const etaMinutes = Math.max(2, Math.round(courtFreeInMin[bestSlot]));
    const predictedStartAt = now + etaMinutes * 60_000;
    const formattedTime = new Date(predictedStartAt).toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
    });

    predictions[m.id] = {
      matchId: m.id,
      etaMinutes,
      predictedStartAt,
      formattedTime,
    };

    courtFreeInMin[bestSlot] += pace.avgMinutes;
  });

  return { pace, predictions };
}

export function sendCourtReadyAlert(params: {
  tournamentId: string;
  matchId: string;
  team1: string;
  team2: string;
  court: string;
  venueName: string;
}): CourtReadyAlert {
  const alerts = readJson<CourtReadyAlert[]>(ALERTS_KEY, []);
  const alert: CourtReadyAlert = {
    id: `alert-${Date.now()}`,
    tournamentId: params.tournamentId,
    matchId: params.matchId,
    team1: params.team1,
    team2: params.team2,
    court: params.court || "Court 1",
    venueName: params.venueName || "Tournament Venue",
    etaWindow: "5–10 mins",
    message: `Be ready! Your match (${params.team1} vs ${params.team2}) starts in 5–10 mins on ${
      params.court || "Court 1"
    } at ${params.venueName || "the venue"}. Please report to the court.`,
    sentAt: Date.now(),
  };

  const next = [
    alert,
    ...alerts.filter(
      (a) => !(a.tournamentId === params.tournamentId && a.matchId === params.matchId)
    ),
  ].slice(0, 50);
  writeJson(ALERTS_KEY, next, "gelavu_court_alerts_updated");
  void backendApi.notifyPlayers(params.matchId, {
    tournamentId: params.tournamentId,
    team1: params.team1,
    team2: params.team2,
    court: params.court,
    venueName: params.venueName,
  });
  return alert;
}

export function getCourtReadyAlerts(tournamentId?: string): CourtReadyAlert[] {
  const alerts = readJson<CourtReadyAlert[]>(ALERTS_KEY, []);
  if (!tournamentId) return alerts;
  return alerts.filter((a) => a.tournamentId === tournamentId);
}
