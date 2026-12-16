import { env } from "@/lib/env";
import type { CourtReadyAlert } from "@/lib/matchTimingStore";

function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("gelavu_auth_token");
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T | null> {
  try {
    const token = getAuthToken();
    const res = await fetch(`${env.API_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers ?? {}),
      },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    // Backend may not be running locally in frontend-only mode; callers keep local state in sync
    return null;
  }
}

export interface AuthApiResponse {
  success: boolean;
  message?: string;
  accessToken: string;
  refreshToken: string;
  user: Record<string, unknown>;
}

async function authRequest<T>(
  path: string,
  init?: RequestInit
): Promise<{ ok: boolean; data: T | null; error?: string }> {
  try {
    const token = getAuthToken();
    const res = await fetch(`${env.API_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers ?? {}),
      },
      signal: AbortSignal.timeout(8000),
    });
    const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (!res.ok) {
      const msg = Array.isArray(json?.message)
        ? json.message.join(", ")
        : typeof json?.message === "string"
        ? json.message
        : `Request failed (${res.status})`;
      return { ok: false, data: null, error: msg };
    }
    return { ok: true, data: json as T };
  } catch {
    return { ok: false, data: null, error: "Could not reach server. Please check backend connection." };
  }
}

export const authApi = {
  register: (payload: {
    email: string;
    name: string;
    password: string;
    mode?: "PLAY" | "HOST";
  }) =>
    authRequest<AuthApiResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    authRequest<AuthApiResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  googleLogin: (payload: {
    credential?: string;
    accessToken?: string;
    email?: string;
    name?: string;
    googleId?: string;
    avatarUrl?: string;
    mode?: "PLAY" | "HOST";
  }) =>
    authRequest<AuthApiResponse>("/auth/google", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  switchMode: (mode: "PLAY" | "HOST", tokenOverride?: string) =>
    authRequest<{ success: boolean; activeMode: "PLAY" | "HOST"; user: Record<string, unknown> }>(
      "/auth/switch-mode",
      {
        method: "POST",
        headers: tokenOverride ? { Authorization: `Bearer ${tokenOverride}` } : undefined,
        body: JSON.stringify({ mode }),
      }
    ),

  getMe: () => authRequest<{ user: Record<string, unknown> }>("/auth/me"),

  logout: () => authRequest<{ success: boolean }>("/auth/logout", { method: "POST" }),
};

export const profileApi = {
  getMe: () => apiRequest<Record<string, unknown>>("/users/me"),

  updateMe: (payload: {
    name?: string;
    email?: string;
    avatar_url?: string | null;
    city_id?: string | null;
    preferred_language?: string;
    privacy_settings?: Record<string, unknown> | null;
  }) =>
    apiRequest<Record<string, unknown>>("/users/me", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  updatePlayerProfile: (payload: {
    playing_level?: "BEGINNER" | "AMATEUR" | "INTERMEDIATE" | "ADVANCED" | "PRO";
    play_style?: string | null;
    dominant_hand?: "RIGHT" | "LEFT";
    area?: string | null;
    preferred_categories?: string[] | null;
    bio?: string | null;
  }) =>
    apiRequest<Record<string, unknown>>("/users/me/player-profile", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  listCities: () =>
    apiRequest<Array<{ id: string; name: string; slug: string; state: string }>>("/cities"),

  getMyMatches: () =>
    apiRequest<{
      registrations: Array<Record<string, unknown>>;
      matches: Array<Record<string, unknown>>;
    }>("/users/me/matches"),
};

export const partnerFinderApi = {
  findMatches: (tournamentId?: string, category?: string) => {
    const qs = new URLSearchParams();
    if (tournamentId) qs.set("tournamentId", tournamentId);
    if (category) qs.set("category", category);
    return apiRequest<Record<string, unknown>>(`/partner-finder/matches?${qs.toString()}`);
  },

  listRequests: () =>
    apiRequest<{ incoming: Array<Record<string, unknown>>; outgoing: Array<Record<string, unknown>> }>(
      "/partner-finder/requests"
    ),

  sendRequest: (payload: {
    recipientId: string;
    tournamentId?: string;
    category?: string;
    courtRole?: "FRONT_NET" | "BACK_SMASH" | "LEFT_COURT" | "RIGHT_COURT";
  }) =>
    apiRequest<Record<string, unknown>>("/partner-finder/requests", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  respondToRequest: (id: string, action: "ACCEPTED" | "DECLINED") =>
    apiRequest<Record<string, unknown>>(`/partner-finder/requests/${encodeURIComponent(id)}/respond`, {
      method: "PATCH",
      body: JSON.stringify({ action }),
    }),

  payPartnerShare: (id: string, mode: "HALF" | "COVER_REMAINING" = "HALF") =>
    apiRequest<Record<string, unknown>>(`/partner-finder/requests/${encodeURIComponent(id)}/pay-share`, {
      method: "POST",
      body: JSON.stringify({ mode }),
    }),

  refundOrRematchPartner: (id: string, choice: "REMATCH_CREDIT" | "INSTANT_REFUND") =>
    apiRequest<Record<string, unknown>>(
      `/partner-finder/requests/${encodeURIComponent(id)}/refund-or-rematch`,
      {
        method: "POST",
        body: JSON.stringify({ choice }),
      }
    ),
};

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

  updateRoundRules: (
    idOrSlug: string,
    payload: { category: string; round: string; pointsPerSet: 11 | 15 | 21; bestOfSets: 1 | 3 }
  ) =>
    apiRequest<{ matches: Array<Record<string, unknown>>; roundRules: Record<string, unknown> }>(
      `/tournaments/${encodeURIComponent(idOrSlug)}/fixtures/round-rules`,
      { method: "PATCH", body: JSON.stringify(payload) }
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
    payload: {
      category: string;
      token: string;
      deviceId: string;
      umpireName?: string;
      umpireUserId?: string;
    }
  ) =>
    apiRequest<{ accepted: boolean; match: Record<string, unknown> }>(
      `/tournaments/${encodeURIComponent(idOrSlug)}/fixtures/match/${encodeURIComponent(matchId)}/accept-qr`,
      { method: "POST", body: JSON.stringify(payload) }
    ),

  verifyUmpireCandidate: (idOrSlug: string, query: string) =>
    apiRequest<{
      candidates: Array<{
        id: string;
        name: string;
        emailMasked: string;
        city: string | null;
        isTournamentPlayer: boolean;
      }>;
    }>(`/tournaments/${encodeURIComponent(idOrSlug)}/courts/verify-umpire?q=${encodeURIComponent(query)}`),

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
      matches?: Array<Record<string, unknown>>;
    }>(`/tournaments/${encodeURIComponent(idOrSlug)}/courts`),

  syncCourtSchedule: (
    idOrSlug: string,
    payload: { courtCount: number; consolidate?: boolean }
  ) =>
    apiRequest<{
      courts: Array<Record<string, unknown>>;
      matches?: Array<Record<string, unknown>>;
      activeCourts: number;
      consolidated: boolean;
    }>(`/tournaments/${encodeURIComponent(idOrSlug)}/courts/sync-schedule`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  assignMatchCourt: (
    idOrSlug: string,
    payload: { category: string; matchId: string; court: string }
  ) =>
    apiRequest<{ updated: boolean; matchId: string; court: string }>(
      `/tournaments/${encodeURIComponent(idOrSlug)}/courts/match-court`,
      { method: "PATCH", body: JSON.stringify(payload) }
    ),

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
