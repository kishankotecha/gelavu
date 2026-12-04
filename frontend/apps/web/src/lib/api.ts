import { env } from "@/lib/env";
import type { CourtReadyAlert } from "@/lib/matchTimingStore";

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(`${env.API_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    // Backend may not be running locally in frontend-only mode; callers keep local state in sync
    return null;
  }
}

export const backendApi = {
  listTournaments: () =>
    apiRequest<Array<Record<string, unknown>>>("/tournaments"),

  listHostTournaments: () =>
    apiRequest<Array<Record<string, unknown>>>("/tournaments?scope=host"),

  listAdminTournaments: () =>
    apiRequest<Array<Record<string, unknown>>>("/tournaments?scope=admin"),

  listArchivedTournaments: () =>
    apiRequest<Array<Record<string, unknown>>>("/tournaments?archived=1"),

  approveTournament: (id: string) =>
    apiRequest<{ id: string; approved: boolean; status: string }>(
      `/tournaments/${encodeURIComponent(id)}/approve`,
      { method: "POST" }
    ),

  rejectTournament: (id: string, reason?: string) =>
    apiRequest<{ id: string; rejected: boolean; status: string }>(
      `/tournaments/${encodeURIComponent(id)}/reject`,
      { method: "POST", body: JSON.stringify({ reason }) }
    ),

  getTournament: (idOrSlug: string) =>
    apiRequest<Record<string, unknown>>(`/tournaments/${encodeURIComponent(idOrSlug)}`),

  createTournament: (payload: Record<string, unknown>) =>
    apiRequest<{ id: string; slug: string }>("/tournaments", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateTournament: (id: string, payload: Record<string, unknown>) =>
    apiRequest<Record<string, unknown>>(`/tournaments/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteTournament: (id: string) =>
    apiRequest<{ id: string; deleted: boolean; status: string }>(
      `/tournaments/${encodeURIComponent(id)}`,
      { method: "DELETE" }
    ),

  restoreTournament: (id: string) =>
    apiRequest<{ id: string; restored: boolean; status: string }>(
      `/tournaments/${encodeURIComponent(id)}/restore`,
      { method: "POST" }
    ),

  listTournamentEntries: (idOrSlug: string) =>
    apiRequest<Array<Record<string, unknown>>>(
      `/tournaments/${encodeURIComponent(idOrSlug)}/entries`
    ),

  addTournamentEntry: (idOrSlug: string, payload: Record<string, unknown>) =>
    apiRequest<Record<string, unknown>>(
      `/tournaments/${encodeURIComponent(idOrSlug)}/entries`,
      { method: "POST", body: JSON.stringify(payload) }
    ),

  bulkAddTournamentEntries: (
    idOrSlug: string,
    entries: Array<Record<string, unknown>>
  ) =>
    apiRequest<Array<Record<string, unknown>>>(
      `/tournaments/${encodeURIComponent(idOrSlug)}/entries/bulk`,
      { method: "POST", body: JSON.stringify({ entries }) }
    ),

  updateTournamentEntry: (
    idOrSlug: string,
    entryId: string,
    payload: Record<string, unknown>
  ) =>
    apiRequest<Record<string, unknown>>(
      `/tournaments/${encodeURIComponent(idOrSlug)}/entries/${encodeURIComponent(entryId)}`,
      { method: "PATCH", body: JSON.stringify(payload) }
    ),

  deleteTournamentEntry: (idOrSlug: string, entryId: string) =>
    apiRequest<{ id: string; deleted: boolean }>(
      `/tournaments/${encodeURIComponent(idOrSlug)}/entries/${encodeURIComponent(entryId)}`,
      { method: "DELETE" }
    ),

  resetTournamentEntries: (idOrSlug: string) =>
    apiRequest<{ reset: boolean }>(
      `/tournaments/${encodeURIComponent(idOrSlug)}/entries/reset`,
      { method: "POST" }
    ),

  getTournamentFixtures: (idOrSlug: string, category: string) =>
    apiRequest<Record<string, unknown>>(
      `/tournaments/${encodeURIComponent(idOrSlug)}/fixtures?category=${encodeURIComponent(category)}`
    ),

  runPickerWheelDraw: (idOrSlug: string, payload: Record<string, unknown>) =>
    apiRequest<{
      pairs: Array<{ id: string; name: string; players: string }>;
      verifiableSeed: string;
      proofHash: string;
    }>(`/tournaments/${encodeURIComponent(idOrSlug)}/fixtures/picker-wheel`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  generateTournamentFixtures: (idOrSlug: string, payload: Record<string, unknown>) =>
    apiRequest<Record<string, unknown>>(
      `/tournaments/${encodeURIComponent(idOrSlug)}/fixtures/generate`,
      { method: "POST", body: JSON.stringify(payload) }
    ),

  lockTournamentFixtures: (idOrSlug: string, category: string, locked: boolean) =>
    apiRequest<{ isLocked: boolean }>(
      `/tournaments/${encodeURIComponent(idOrSlug)}/fixtures/lock`,
      { method: "PATCH", body: JSON.stringify({ category, locked }) }
    ),

  updateFixtureMatch: (
    idOrSlug: string,
    matchId: string,
    payload: Record<string, unknown>
  ) =>
    apiRequest<Record<string, unknown>>(
      `/tournaments/${encodeURIComponent(idOrSlug)}/fixtures/match/${encodeURIComponent(matchId)}`,
      { method: "PATCH", body: JSON.stringify(payload) }
    ),

  generateMatchQr: (
    idOrSlug: string,
    matchId: string,
    payload: { category: string; umpireName?: string }
  ) =>
    apiRequest<{
      tournamentId: string;
      category: string;
      match: Record<string, unknown>;
    }>(
      `/tournaments/${encodeURIComponent(idOrSlug)}/fixtures/match/${encodeURIComponent(matchId)}/qr`,
      { method: "POST", body: JSON.stringify(payload) }
    ),

  verifyUmpireQr: (tokenOrCode: string, deviceId?: string) =>
    apiRequest<{
      valid: boolean;
      expired: boolean;
      claimed?: boolean;
      alreadyAccepted?: boolean;
      reason?: string;
      tournamentId?: string;
      category?: string;
      match?: Record<string, unknown>;
    }>(`/tournaments/umpire/verify-qr`, {
      method: "POST",
      body: JSON.stringify({ tokenOrCode, deviceId }),
    }),

  acceptMatchQr: (
    idOrSlug: string,
    matchId: string,
    payload: { category: string; token: string; deviceId: string; umpireName?: string }
  ) =>
    apiRequest<{ accepted: boolean; match: Record<string, unknown> }>(
      `/tournaments/${encodeURIComponent(idOrSlug)}/fixtures/match/${encodeURIComponent(matchId)}/accept-qr`,
      { method: "POST", body: JSON.stringify(payload) }
    ),

  transferMatchReferee: (
    idOrSlug: string,
    matchId: string,
    payload: { category: string; newUmpireName: string }
  ) =>
    apiRequest<{ transferred: boolean; match: Record<string, unknown> }>(
      `/tournaments/${encodeURIComponent(idOrSlug)}/fixtures/match/${encodeURIComponent(matchId)}/transfer-referee`,
      { method: "POST", body: JSON.stringify(payload) }
    ),

  listTournamentCourts: (idOrSlug: string) =>
    apiRequest<{
      tournamentId: string;
      tournamentTitle: string;
      courts: Array<Record<string, unknown>>;
    }>(`/tournaments/${encodeURIComponent(idOrSlug)}/courts`),

  addTournamentCourt: (
    idOrSlug: string,
    payload: { courtNumber: string; surfaceType?: string }
  ) =>
    apiRequest<Record<string, unknown>>(
      `/tournaments/${encodeURIComponent(idOrSlug)}/courts`,
      { method: "POST", body: JSON.stringify(payload) }
    ),

  renewCourtToken: (idOrSlug: string, courtId: string) =>
    apiRequest<Record<string, unknown>>(
      `/tournaments/${encodeURIComponent(idOrSlug)}/courts/${encodeURIComponent(courtId)}/renew`,
      { method: "POST" }
    ),

  revokeCourtToken: (idOrSlug: string, courtId: string) =>
    apiRequest<Record<string, unknown>>(
      `/tournaments/${encodeURIComponent(idOrSlug)}/courts/${encodeURIComponent(courtId)}/revoke`,
      { method: "POST" }
    ),

  startMatch: (matchId: string, payload: { tournamentId?: string; court?: string }) =>
    apiRequest(`/matches/${encodeURIComponent(matchId)}/start`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  endMatch: (
    matchId: string,
    payload: { tournamentId?: string; court?: string; fallbackMinutes?: number }
  ) =>
    apiRequest(`/matches/${encodeURIComponent(matchId)}/end`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  notifyPlayers: (
    matchId: string,
    payload: {
      tournamentId: string;
      team1: string;
      team2: string;
      court: string;
      venueName?: string;
    }
  ) =>
    apiRequest<CourtReadyAlert>(`/matches/${encodeURIComponent(matchId)}/notify`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getCourtAlerts: (tournamentId?: string) =>
    apiRequest<CourtReadyAlert[]>(
      `/matches/alerts${tournamentId ? `?tournamentId=${encodeURIComponent(tournamentId)}` : ""}`
    ),
};
