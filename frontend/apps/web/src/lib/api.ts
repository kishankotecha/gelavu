import { env } from "@/lib/env";
import type { CourtReadyAlert } from "@/lib/matchTimingStore";

function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("gelavu_auth_token");
}

let redirectingToLogin = false;

function handleUnauthorized(path: string, hadToken: boolean) {
  if (typeof window === "undefined" || !hadToken || redirectingToLogin) return;
  if (path.startsWith("/auth/login") || path.startsWith("/auth/register")) return;

  localStorage.removeItem("gelavu_auth_token");
  localStorage.removeItem("gelavu_refresh_token");
  localStorage.removeItem("gelavu_auth_user");

  const currentPath = window.location.pathname;
  if (currentPath.startsWith("/login") || currentPath.startsWith("/umpire")) return;

  redirectingToLogin = true;
  const roleParam = currentPath.startsWith("/boss")
    ? "?role=admin"
    : currentPath.startsWith("/host")
      ? "?role=host"
      : "";
  window.location.replace(`/login${roleParam}`);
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
      signal: init?.signal ?? AbortSignal.timeout(6000),
    });
    if (res.status === 401) {
      handleUnauthorized(path, Boolean(token));
      return null;
    }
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
      if (res.status === 401) {
        handleUnauthorized(path, Boolean(token));
      }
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

  activateHostPayment: (payload: {
    planCode?: "STARTER_2" | "MONTHLY_PRO" | "ANNUAL_PRO";
    organizationName: string;
    contactPhone: string;
    paymentMethod?: string;
    razorpayPaymentId?: string;
    razorpayOrderId?: string;
    razorpaySignature?: string;
  }) =>
    authRequest<Record<string, unknown>>("/users/me/host-profile/activate-payment", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  submitHostKyc: (payload: {
    organization_name: string;
    contact_phone: string;
    city_id?: string;
    city_name?: string;
    pan_number: string;
    gstin?: string | null;
    bank_account_number: string;
    bank_ifsc: string;
    bank_beneficiary_name: string;
    pan_doc_image?: string | null;
    bank_doc_image?: string | null;
  }) =>
    authRequest<Record<string, unknown>>("/users/me/host-profile/kyc", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};

export const partnerFinderApi = {
  findMatches: (tournamentId?: string, category?: string) => {
    const qs = new URLSearchParams();
    if (tournamentId) qs.set("tournamentId", tournamentId);
    if (category) qs.set("category", category);
    return apiRequest<Record<string, unknown>>(`/partner-finder/matches?${qs.toString()}`, {
      signal: AbortSignal.timeout(14000),
    });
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
    message?: string;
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

  cancelRequest: (id: string) =>
    apiRequest<Record<string, unknown>>(`/partner-finder/requests/${encodeURIComponent(id)}/cancel`, {
      method: "POST",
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
  listTournaments: (filters?: { city?: string; search?: string; sort?: string; sport?: string; lat?: number; lng?: number }) => {
    const params = new URLSearchParams();
    if (filters?.city) params.set("city", filters.city);
    if (filters?.search) params.set("search", filters.search);
    if (filters?.sort) params.set("sort", filters.sort);
    if (filters?.sport && filters.sport !== "ALL") params.set("sport", filters.sport);
    if (typeof filters?.lat === "number" && Number.isFinite(filters.lat)) params.set("lat", String(filters.lat));
    if (typeof filters?.lng === "number" && Number.isFinite(filters.lng)) params.set("lng", String(filters.lng));
    const qs = params.toString();
    return apiRequest<Array<Record<string, unknown>>>(`/tournaments${qs ? `?${qs}` : ""}`);
  },

  listHostTournaments: () =>
    apiRequest<Array<Record<string, unknown>>>("/tournaments?scope=host"),

  getHostPayouts: () =>
    apiRequest<{
      summary: {
        grossCollected: number;
        platformFees: number;
        netPayable: number;
        settledAmount: number;
        escrowRemaining: number;
      };
      byTournament: Array<{
        tournamentId: string;
        tournamentTitle: string;
        status: string;
        grossCollected: number;
        platformFees: number;
        netPayable: number;
        settledAmount: number;
        escrowRemaining: number;
      }>;
      payouts: Array<{
        id: string;
        tournamentTitle: string;
        grossAmount: number;
        platformFeeTotal: number;
        netAmount: number;
        referenceId: string | null;
        status: string;
        processedAt: string | null;
        createdAt: string;
      }>;
    }>("/tournaments/host/payouts"),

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

  getPublicRoster: (idOrSlug: string) =>
    apiRequest<Array<{ id: string; name: string; partnerName?: string | null; category: string }>>(
      `/tournaments/${encodeURIComponent(idOrSlug)}/entries/public-roster`,
    ),

  confirmPlayerRegistration: (
    idOrSlug: string,
    payload: {
      category: string;
      partnerName?: string;
      partnerPhone?: string;
      paymentMethod: "RAZORPAY" | "WALLET";
      razorpayPaymentId?: string;
      razorpayOrderId?: string;
      razorpaySignature?: string;
      walletTransactionId?: string;
    },
  ) =>
    authRequest<{
      registered: boolean;
      registrationId: string | null;
      status?: string;
      quotedTotal: number;
    }>(`/tournaments/${encodeURIComponent(idOrSlug)}/register`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  createTournament: (payload: Record<string, unknown>) =>
    apiRequest<{ id: string; slug: string }>("/tournaments", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  createTournamentDetailed: (payload: Record<string, unknown>) =>
    authRequest<{ id: string; slug: string }>("/tournaments", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  payRoomPass: (
    id: string,
    payload?: {
      paymentMethod?: string;
      razorpayPaymentId?: string;
      razorpayOrderId?: string;
      razorpaySignature?: string;
    },
  ) =>
    authRequest<{
      id: string;
      commercial_mode: string;
      room_pass_paid: boolean;
      room_pass_payment_id: string | null;
      amount: number;
    }>(`/tournaments/${encodeURIComponent(id)}/room-pass`, {
      method: "POST",
      body: JSON.stringify(payload ?? { paymentMethod: "UPI" }),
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

  getTournamentSlots: (idOrSlug: string) =>
    apiRequest<{
      categories: Array<{
        categoryId: string;
        categoryName: string;
        categoryType: string;
        slotUnit: "TEAM" | "PLAYER";
        maxSlots: number;
        filledSlots: number;
        remainingSlots: number;
        waitlistCount: number;
        playersCount: number;
      }>;
      slotRequests: Array<{
        id: string;
        categoryId: string;
        categoryName: string;
        slotUnit: "TEAM" | "PLAYER";
        currentMaxSlots: number;
        requestedMaxSlots: number;
        reason: string;
        status: "PENDING" | "APPROVED" | "REJECTED";
        requestedAt: string;
        bossNote?: string;
      }>;
    }>(`/tournaments/${encodeURIComponent(idOrSlug)}/entries/slots`),

  requestSlotExpansion: (
    idOrSlug: string,
    payload: { categoryId: string; requestedMaxSlots: number; reason: string }
  ) =>
    authRequest<{ requested: boolean; request: Record<string, unknown> }>(
      `/tournaments/${encodeURIComponent(idOrSlug)}/entries/slot-request`,
      { method: "POST", body: JSON.stringify(payload) }
    ),

  addTournamentEntry: (idOrSlug: string, payload: Record<string, unknown>) =>
    authRequest<Record<string, unknown>>(
      `/tournaments/${encodeURIComponent(idOrSlug)}/entries`,
      { method: "POST", body: JSON.stringify(payload) }
    ),

  bulkAddTournamentEntries: (
    idOrSlug: string,
    entries: Array<Record<string, unknown>>
  ) =>
    authRequest<Array<Record<string, unknown>>>(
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
      pairs: Array<{ id: string; name: string; players: string; skillNote?: string }>;
      verifiableSeed: string;
      proofHash: string;
      pairingMode?: string;
      pairingNote?: string;
      llmUsed?: boolean;
    }>(`/tournaments/${encodeURIComponent(idOrSlug)}/fixtures/picker-wheel`, {
      method: "POST",
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(14000),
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

export interface BossOverviewData {
  tournaments: {
    total: number;
    pendingApproval: number;
    liveOrOpen: number;
    completed: number;
    recentPending: Array<{
      id: string;
      title: string;
      venue_name: string | null;
      city: string | null;
      hostName: string;
      prize_pool: number;
      starts_at: string | null;
      status: string;
    }>;
  };
  players: {
    total: number;
    verified: number;
    active: number;
    suspended: number;
    totalRegistrations: number;
  };
  hosts: {
    total: number;
    kycPending: number;
    kycVerified: number;
    kycRejected: number;
  };
  finance: {
    grossCollected: number;
    platformFees: number;
    hostShareHeld: number;
    payoutsProcessed: number;
    payoutsPending: number;
  };
  operations: {
    activeCourts: number;
    liveMatches: number;
    flaggedIssues: number;
  };
}

export interface BossPlayerItem {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  city: string | null;
  roles: string[];
  isActive: boolean;
  createdAt: string;
  registrationsCount: number;
  playerProfile: {
    rating: number;
    playingLevel: string;
    playStyle: string | null;
    dominantHand: string;
    area: string | null;
    matchesPlayed: number;
    matchesWon: number;
    titlesWon: number;
    reliabilityScore: number;
    isVerified: boolean;
  } | null;
}

export interface BossHostItem {
  userId: string;
  organizationName: string;
  contactName: string;
  email: string;
  contactPhone: string;
  city: string | null;
  panNumber: string | null;
  gstin: string | null;
  bankIfsc: string | null;
  bankBeneficiaryName: string | null;
  razorpayAccountId: string | null;
  kycStatus: "PENDING" | "VERIFIED" | "REJECTED";
  panDocImage?: string | null;
  bankDocImage?: string | null;
  isActive: boolean;
  tournamentsCount: number;
  liveTournamentsCount: number;
  createdAt: string;
}

export interface BossSettlementItem {
  tournamentId: string;
  tournamentTitle: string;
  tournamentStatus: string;
  hostId: string;
  hostName: string;
  hostKycStatus: "PENDING" | "VERIFIED" | "REJECTED";
  paymentsCount: number;
  grossCollected: number;
  platformFeeTotal: number;
  netPayableToHost: number;
  alreadySettled: number;
  remainingToSettle: number;
  stage: "COLLECTING" | "READY_TO_SETTLE" | "KYC_BLOCKED" | "SETTLED";
}

export interface BossPaymentsData {
  summary: {
    grossCollected: number;
    platformFees: number;
    netPayableToHosts?: number;
    escrowHeld: number;
    payoutsReleased: number;
  };
  settlements?: BossSettlementItem[];
  payments: Array<{
    id: string;
    orderId: string;
    paymentId: string | null;
    gateway: string;
    share: string;
    amount: number;
    platformFee: number;
    hostShare: number;
    status: string;
    payerName: string;
    payerEmail: string;
    tournamentTitle: string;
    createdAt: string;
  }>;
  payouts: Array<{
    id: string;
    hostName: string;
    tournamentTitle: string;
    grossAmount: number;
    platformFeeTotal: number;
    refundsTotal: number;
    netAmount: number;
    referenceId: string | null;
    status: string;
    processedAt: string | null;
    createdAt: string;
  }>;
}

export interface BossDisputeItem {
  fixtureId: string;
  tournamentId: string;
  tournamentTitle: string;
  category: string;
  matchId: string;
  matchNumber: number;
  round: string;
  team1: string;
  team2: string;
  score: string;
  status: string;
  issueReason: string;
  umpireName: string | null;
  court: string;
}

export const bossApi = {
  getOverview: () => apiRequest<BossOverviewData>("/boss/overview"),

  listPlayers: (q = "", status: "ALL" | "ACTIVE" | "SUSPENDED" = "ALL") =>
    apiRequest<BossPlayerItem[]>(
      `/boss/players?q=${encodeURIComponent(q)}&status=${encodeURIComponent(status)}`
    ),

  updatePlayer: (
    userId: string,
    payload: { isActive?: boolean; isVerified?: boolean; rating?: number; playingLevel?: string }
  ) =>
    apiRequest<{ updated: boolean; id: string; isActive: boolean; isVerified: boolean; rating: number }>(
      `/boss/players/${encodeURIComponent(userId)}`,
      { method: "PATCH", body: JSON.stringify(payload) }
    ),

  listHosts: () => apiRequest<BossHostItem[]>("/boss/hosts"),

  updateHostKyc: (
    userId: string,
    payload: { kycStatus?: "PENDING" | "VERIFIED" | "REJECTED"; isActive?: boolean }
  ) =>
    apiRequest<{ updated: boolean; userId: string; kycStatus: string; isActive: boolean }>(
      `/boss/hosts/${encodeURIComponent(userId)}/kyc`,
      { method: "PATCH", body: JSON.stringify(payload) }
    ),

  listPayments: () => apiRequest<BossPaymentsData>("/boss/payments"),

  settleTournamentEscrow: (
    tournamentId: string,
    payload: { amount: number; referenceId: string }
  ) =>
    authRequest<{ settled: boolean; payoutId: string; amount: number; referenceId: string; remainingAfter: number }>(
      `/boss/payments/tournaments/${encodeURIComponent(tournamentId)}/settle`,
      { method: "POST", body: JSON.stringify(payload) }
    ),

  releasePayout: (payoutId: string, referenceId?: string) =>
    authRequest<{ released: boolean; id: string; referenceId: string }>(
      `/boss/payments/payouts/${encodeURIComponent(payoutId)}/release`,
      { method: "POST", body: JSON.stringify({ referenceId }) }
    ),

  listDisputes: () => apiRequest<BossDisputeItem[]>("/boss/disputes"),

  resolveDispute: (
    tournamentId: string,
    matchId: string,
    payload: { winner?: string; score?: string }
  ) =>
    apiRequest<{ resolved: boolean; matchId: string }>(
      `/boss/disputes/${encodeURIComponent(tournamentId)}/${encodeURIComponent(matchId)}/resolve`,
      { method: "POST", body: JSON.stringify(payload) }
    ),

  listSlotRequests: () =>
    apiRequest<
      Array<{
        id: string;
        tournamentId: string;
        tournamentTitle: string;
        hostName: string;
        categoryId: string;
        categoryName: string;
        slotUnit: "TEAM" | "PLAYER";
        currentMaxSlots: number;
        requestedMaxSlots: number;
        reason: string;
        status: "PENDING" | "APPROVED" | "REJECTED";
        requestedAt: string;
        bossNote?: string;
      }>
    >("/boss/slot-requests"),

  decideSlotRequest: (
    tournamentId: string,
    requestId: string,
    payload: { action: "APPROVE" | "REJECT"; note?: string }
  ) =>
    authRequest<{ decided: boolean; status: string; requestedMaxSlots: number }>(
      `/boss/slot-requests/${encodeURIComponent(tournamentId)}/${encodeURIComponent(requestId)}/decide`,
      { method: "POST", body: JSON.stringify(payload) }
    ),

  getAnalytics: (days = 14, months = 6) =>
    authRequest<BossAnalyticsData>(`/boss/analytics?days=${days}&months=${months}`),

  listFeedback: (filters?: {
    role?: string;
    sentiment?: string;
    category?: string;
    tournamentId?: string;
  }) => {
    const params = new URLSearchParams();
    if (filters?.role && filters.role !== "ALL") params.set("role", filters.role);
    if (filters?.sentiment && filters.sentiment !== "ALL") params.set("sentiment", filters.sentiment);
    if (filters?.category && filters.category !== "ALL") params.set("category", filters.category);
    if (filters?.tournamentId) params.set("tournamentId", filters.tournamentId);
    const qs = params.toString();
    return authRequest<BossFeedbackResponse>(`/boss/feedback${qs ? `?${qs}` : ""}`);
  },

  updateFeedback: (
    feedbackId: string,
    payload: { bossStatus?: "OPEN" | "ACKNOWLEDGED" | "RESOLVED"; bossNote?: string }
  ) =>
    authRequest<{ updated: boolean; id: string; bossStatus: string; bossNote: string | null }>(
      `/boss/feedback/${encodeURIComponent(feedbackId)}`,
      { method: "PATCH", body: JSON.stringify(payload) }
    ),

  getWallets: () =>
    authRequest<BossWalletsOverview>("/boss/wallets"),

  adjustWallet: (
    userId: string,
    payload: { action: "CREDIT" | "DEBIT"; amount: number; reason: string }
  ) =>
    authRequest<{ credited?: boolean; debited?: boolean; balance: number }>(
      `/boss/wallets/${encodeURIComponent(userId)}/adjust`,
      { method: "POST", body: JSON.stringify(payload) }
    ),

  getPricingSettings: () =>
    authRequest<BossPricingSettings>("/boss/pricing/settings"),

  updatePricingSettings: (payload: Partial<BossPricingSettings>) =>
    authRequest<BossPricingSettings>("/boss/pricing/settings", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  listPricingTournaments: () =>
    authRequest<BossPricingTournament[]>("/boss/pricing/tournaments"),

  updatePricingTournament: (
    id: string,
    payload: { playerFeeOverride?: number | null; categories?: Array<{ id: string; entryFee: number }> }
  ) =>
    authRequest<BossPricingTournament>(`/boss/pricing/tournaments/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  listPricingOffers: () => authRequest<BossPricingOffer[]>("/boss/pricing/offers"),

  createPricingOffer: (payload: Partial<BossPricingOffer>) =>
    authRequest<BossPricingOffer>("/boss/pricing/offers", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updatePricingOffer: (id: string, payload: Partial<BossPricingOffer>) =>
    authRequest<BossPricingOffer>(`/boss/pricing/offers/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  listPricingExceptions: (tournamentId?: string) =>
    authRequest<BossPricingException[]>(
      `/boss/pricing/exceptions${tournamentId ? `?tournamentId=${encodeURIComponent(tournamentId)}` : ""}`
    ),

  createPricingException: (payload: Partial<BossPricingException>) =>
    authRequest<BossPricingException>("/boss/pricing/exceptions", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updatePricingException: (id: string, payload: Partial<BossPricingException>) =>
    authRequest<BossPricingException>(`/boss/pricing/exceptions/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  getPricingCases: () => authRequest<BossPricingCases>("/boss/pricing/cases"),

  previewPricingQuote: (query: { slug?: string; category?: string; email?: string }) => {
    const params = new URLSearchParams();
    if (query.slug) params.set("slug", query.slug);
    if (query.category) params.set("category", query.category);
    if (query.email) params.set("email", query.email);
    return authRequest<PlayerPriceQuote>(`/boss/pricing/quote?${params.toString()}`);
  },
};

export interface PlayerPriceQuote {
  entryFee: number;
  platformFee: number;
  discount: number;
  total: number;
  hostShare: number;
  offer: {
    id: string;
    name: string;
    badgeLabel: string;
    badgeTone: string;
    startsAt: string;
    endsAt: string;
  } | null;
  exceptionApplied: boolean;
  lockedPaidAmount: number | null;
  notes: string[];
}

export interface BossPricingSettings {
  id: string;
  band1_max_entry: number;
  band1_fee: number;
  band2_max_entry: number;
  band2_fee: number;
  band3_fee: number;
  host_studio_fee: number;
  private_room_pass: number;
  featured_listing: number;
}

export interface BossPricingTournament {
  id: string;
  title: string;
  slug: string;
  status: string;
  commercial_mode: string;
  player_fee_override: number | null;
  default_platform_fee: number;
  categories: Array<{ id: string; name: string; entry_fee: number; platform_fee: number }>;
}

export interface BossPricingOffer {
  id: string;
  name: string;
  badge_label: string;
  badge_tone: string;
  scope: "PLATFORM" | "TOURNAMENT";
  tournament_id: string | null;
  product: "HOST_STUDIO" | "PRIVATE_ROOM_PASS" | "FEATURED_LISTING" | "ALL_GELAVU_PLANS";
  discount_type: string;
  discount_value: number;
  starts_at: string;
  ends_at: string;
  status: "DRAFT" | "LIVE" | "PAUSED" | "EXPIRED";
  internal_note: string | null;
}

export interface BossPricingException {
  id: string;
  tournament_id: string;
  player_user_id: string | null;
  player_email: string | null;
  exception_type: "COMP" | "WAIVE_PLATFORM_FEE" | "CUSTOM_TOTAL" | "PERCENT_OFF";
  amount: number;
  reason: string;
  expires_at: string | null;
  is_active: boolean;
}

export interface BossPricingCases {
  playbook: Array<{ case: string; handling: string }>;
  incidents: {
    expiredOffers: number;
    pausedOffers: number;
    overlappingTournaments: Array<{ tournamentId: string; title: string; liveCount: number }>;
    activeExceptions: number;
    privateRooms: number;
  };
}

export interface HostPlanQuote {
  product: "HOST_STUDIO" | "PRIVATE_ROOM_PASS" | "FEATURED_LISTING";
  listPrice: number;
  discount: number;
  payable: number;
  offer: {
    id: string;
    name: string;
    badgeLabel: string;
    badgeTone: string;
    startsAt: string;
    endsAt: string;
  } | null;
}

export const pricingApi = {
  quote: (query: { slug?: string; tournamentId?: string; category?: string }) => {
    const params = new URLSearchParams();
    if (query.slug) params.set("slug", query.slug);
    if (query.tournamentId) params.set("tournamentId", query.tournamentId);
    if (query.category) params.set("category", query.category);
    return apiRequest<PlayerPriceQuote>(`/pricing/quote?${params.toString()}`);
  },
  hostQuote: (query: {
    product: HostPlanQuote["product"];
    tournamentId?: string;
  }) => {
    const params = new URLSearchParams();
    params.set("product", query.product);
    if (query.tournamentId) params.set("tournamentId", query.tournamentId);
    return apiRequest<HostPlanQuote>(`/pricing/host-quote?${params.toString()}`);
  },
};

export interface WalletTxItem {
  id: string;
  type: "REFUND_CREDIT" | "ENTRY_DEBIT" | "BOSS_CREDIT" | "BOSS_DEBIT";
  amount: number;
  description: string;
  referenceId: string | null;
  createdAt: string;
}

export interface WalletMeResponse {
  balance: number;
  totalCredited: number;
  totalSpent: number;
  transactions: WalletTxItem[];
}

export interface BossWalletsOverview {
  summary: {
    totalFloat: number;
    totalRefundedToWallets: number;
    totalSpentViaWallets: number;
    activeWallets: number;
  };
  wallets: Array<{
    userId: string;
    name: string;
    email: string;
    balance: number;
    credited: number;
    spent: number;
  }>;
  recentTransactions: Array<WalletTxItem & { userId: string; userName: string }>;
}

export const walletApi = {
  getMe: () => authRequest<WalletMeResponse>("/wallet/me"),
  payEntry: (payload: {
    amount: number;
    tournamentSlug: string;
    category?: string;
    partnerName?: string;
    partnerPhone?: string;
    idempotencyKey?: string;
  }) =>
    authRequest<{
      debited: boolean;
      duplicate?: boolean;
      transactionId: string;
      balance: number;
      registrationId?: string | null;
    }>("/wallet/pay-entry", { method: "POST", body: JSON.stringify(payload) }),
  verifyRazorpay: (payload: {
    razorpay_payment_id: string;
    razorpay_order_id?: string;
    razorpay_signature?: string;
  }) =>
    authRequest<{ verified: boolean; paymentId: string; mode: "TEST" | "LIVE" }>(
      "/payments/verify-razorpay",
      { method: "POST", body: JSON.stringify(payload) }
    ),
};

export interface SupportMessageEntry {
  id: string;
  senderRole: "PLAYER" | "HOST" | "BOT" | "BOSS";
  senderName: string;
  text: string;
  createdAt: string;
}

export interface SupportTicketItem {
  id: string;
  userId?: string;
  userName?: string;
  userEmail?: string;
  roleSource: "PLAYER" | "HOST";
  targetChannel: "GELAVU_SUPPORT" | "HOST_SUPPORT";
  tournamentId: string | null;
  tournamentTitle?: string | null;
  hostName?: string | null;
  category: string;
  subject: string;
  messages: SupportMessageEntry[];
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  createdAt: string;
  updatedAt: string;
}

export const supportApi = {
  askBot: (question: string, roleSource: "PLAYER" | "HOST") =>
    authRequest<{
      matched: boolean;
      category: string;
      reply: string;
      quickActions?: string[];
      canEscalate: boolean;
    }>("/support/bot", {
      method: "POST",
      body: JSON.stringify({ question, roleSource }),
    }),

  createTicket: (payload: {
    roleSource: "PLAYER" | "HOST";
    targetChannel: "GELAVU_SUPPORT" | "HOST_SUPPORT";
    tournamentId?: string | null;
    category?: string;
    subject: string;
    message: string;
  }) =>
    authRequest<SupportTicketItem>("/support/tickets", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  mine: () => authRequest<SupportTicketItem[]>("/support/tickets/mine"),

  hostTickets: () => authRequest<SupportTicketItem[]>("/support/tickets/host"),

  bossList: (filters?: { role?: string; channel?: string; status?: string }) => {
    const params = new URLSearchParams();
    if (filters?.role && filters.role !== "ALL") params.set("role", filters.role);
    if (filters?.channel && filters.channel !== "ALL") params.set("channel", filters.channel);
    if (filters?.status && filters.status !== "ALL") params.set("status", filters.status);
    const qs = params.toString();
    return authRequest<SupportTicketItem[]>(`/support/boss/tickets${qs ? `?${qs}` : ""}`);
  },

  reply: (id: string, payload: { text: string; status?: "OPEN" | "IN_PROGRESS" | "RESOLVED" }) =>
    authRequest<SupportTicketItem>(`/support/tickets/${encodeURIComponent(id)}/reply`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  aiDraft: (id: string) =>
    authRequest<{ draft: string }>(`/support/boss/tickets/${encodeURIComponent(id)}/ai-draft`),
};

export type FeedbackProblemCategory =
  | "COURTS_SCHEDULING"
  | "UMPIRING_SCORING"
  | "PAYMENTS_REFUNDS"
  | "MATCHMAKING_PARTNERS"
  | "REGISTRATION_UX"
  | "PRAISE_NONE";

export interface BossAnalyticsData {
  summary: {
    totalUsers: number;
    newUsers30d: number;
    activeUsers30d: number;
    happyRatePct: number;
    avgRating: number;
    totalFeedback: number;
    happyUsersCount: number;
    neutralUsersCount: number;
    unhappyUsersCount: number;
    openProblemsCount: number;
  };
  daily: Array<{
    date: string;
    label: string;
    newUsers: number;
    activeUsers: number;
    happyCount: number;
    feedbackCount: number;
  }>;
  monthly: Array<{
    monthKey: string;
    label: string;
    newUsers: number;
    activeUsers: number;
    happyCount: number;
    feedbackCount: number;
    happyRatePct: number;
    revenue: number;
  }>;
}

export interface BossFeedbackItem {
  id: string;
  userId: string | null;
  userName: string;
  userEmail: string;
  userAvatar?: string | null;
  userCity?: string | null;
  userState?: string | null;
  tournamentId: string | null;
  tournamentTitle: string | null;
  hostId: string | null;
  hostName: string | null;
  roleSource: "PLAYER" | "HOST";
  scope: "TOURNAMENT" | "PLATFORM";
  rating: number;
  sentiment: "HAPPY" | "NEUTRAL" | "UNHAPPY";
  problemCategory: FeedbackProblemCategory;
  tags: string[];
  comment: string;
  bossStatus: "OPEN" | "ACKNOWLEDGED" | "RESOLVED";
  bossNote: string | null;
  createdAt: string;
}

export interface BossFeedbackResponse {
  items: BossFeedbackItem[];
  problemBreakdown: Array<{
    category: FeedbackProblemCategory;
    count: number;
    unhappyCount: number;
  }>;
  tournamentScorecards: Array<{
    tournamentId: string;
    tournamentTitle: string;
    city: string;
    hostId: string;
    hostName: string;
    playerCount: number;
    playerAvgRating: number | null;
    hostCount: number;
    hostAvgRating: number | null;
    happyPct: number;
    totalCount: number;
    topProblem: FeedbackProblemCategory | null;
  }>;
  roleSplit: {
    playerCount: number;
    playerHappyPct: number;
    playerAvgRating: number;
    hostCount: number;
    hostHappyPct: number;
    hostAvgRating: number;
  };
}

export const ratingsApi = {
  hostBoard: (idOrSlug: string) =>
    authRequest<{
      canRate: boolean;
      prompt: { show: boolean; title: string; body: string };
      ratedCount: number;
      playerCount: number;
      players: Array<{
        userId: string;
        name: string;
        category: string;
        hostAvg: number | null;
        hostCount: number;
        skillLabel: string;
        myScore: number | null;
      }>;
    }>(`/tournaments/${encodeURIComponent(idOrSlug)}/ratings/board`),

  submitHost: (
    idOrSlug: string,
    ratings: Array<{ subjectUserId: string; skillScore: number }>,
  ) =>
    authRequest<{
      canRate: boolean;
      prompt: { show: boolean; title: string; body: string };
      ratedCount: number;
      playerCount: number;
      players: Array<{
        userId: string;
        name: string;
        category: string;
        hostAvg: number | null;
        hostCount: number;
        skillLabel: string;
        myScore: number | null;
      }>;
    }>(`/tournaments/${encodeURIComponent(idOrSlug)}/ratings/host`, {
      method: "POST",
      body: JSON.stringify({ ratings }),
    }),

  partnerBoard: (idOrSlug: string) =>
    authRequest<{
      eligible: boolean;
      canRate?: boolean;
      partner: { userId: string; name: string } | null;
      myScore: number | null;
      prompt: { show: boolean; body: string };
    }>(`/tournaments/${encodeURIComponent(idOrSlug)}/ratings/partner-board`),

  submitPartner: (
    idOrSlug: string,
    payload: { subjectUserId: string; skillScore: number; pairScore?: number },
  ) =>
    authRequest<Record<string, unknown>>(
      `/tournaments/${encodeURIComponent(idOrSlug)}/ratings/partner`,
      { method: "POST", body: JSON.stringify(payload) },
    ),

  aiStatus: () =>
    apiRequest<{ configured: boolean; provider: string; model: string }>("/ai/status"),
};

export const feedbackApi = {
  submit: (payload: {
    tournamentId?: string | null;
    roleSource: "PLAYER" | "HOST";
    scope: "TOURNAMENT" | "PLATFORM";
    rating: number;
    problemCategory: FeedbackProblemCategory;
    tags: string[];
    comment: string;
  }) =>
    authRequest<{
      submitted: boolean;
      id: string;
      rating: number;
      sentiment: string;
      problemCategory: string;
      createdAt: string;
    }>("/feedback", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  mine: () =>
    authRequest<
      Array<{
        id: string;
        tournamentId: string | null;
        tournamentTitle: string | null;
        roleSource: "PLAYER" | "HOST";
        scope: "TOURNAMENT" | "PLATFORM";
        rating: number;
        sentiment: string;
        problemCategory: FeedbackProblemCategory;
        tags: string[];
        comment: string;
        bossStatus: string;
        bossNote: string | null;
        createdAt: string;
      }>
    >("/feedback/mine"),
};
