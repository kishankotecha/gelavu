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
