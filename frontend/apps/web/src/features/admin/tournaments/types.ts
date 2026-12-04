export interface CategoryInfo {
  id: string;
  name: string;
  entryFee: number;
  maxTeams: number;
  format?: string;
}

export interface AdminTournamentRecord {
  id: string;
  slug: string;
  title: string;
  hostName: string;
  tier: string;
  venueName: string;
  address: string;
  area: string;
  city: string;
  placeId: string;
  lat: number;
  lng: number;
  startDate: string;
  endDate: string;
  registrationClosesAt: string;
  createdAt: string;
  prizePool: number;
  prizeBreakdown?: {
    champion?: number;
    runnerUp?: number;
    semiFinalists?: number;
  };
  categories: CategoryInfo[];
  rulesSummary: string;
  status: string;
  suspensionReason?: string | null;
}

export function mapAdminTournament(r: Record<string, unknown>): AdminTournamentRecord {
  const cityObj = r.city as { name?: string } | undefined;
  const hostObj = r.host as { name?: string } | undefined;
  const rawCats = Array.isArray(r.categories) ? r.categories : [];

  const categories: CategoryInfo[] = rawCats.map(
    (c: Record<string, unknown>, idx: number) => ({
      id: String(c.id ?? idx),
      name: String(c.name ?? c.category_code ?? "Division"),
      entryFee: Number(c.entry_fee ?? 0),
      maxTeams: Number(c.max_teams ?? 32),
      format: c.draw_format ? String(c.draw_format) : undefined,
    })
  );

  return {
    id: String(r.id ?? ""),
    slug: String(r.slug ?? ""),
    title: String(r.title ?? "Untitled Tournament"),
    hostName: hostObj?.name || String(r.host_name ?? "Apex Badminton Academy"),
    tier: String(r.series ?? "Open"),
    venueName: String(r.venue_name ?? "Venue"),
    address: String(r.address ?? ""),
    area: String(r.area ?? ""),
    city: cityObj?.name || String(r.area ?? "India"),
    placeId: r.google_place_id ? String(r.google_place_id) : "",
    lat: Number(r.latitude ?? 12.9716),
    lng: Number(r.longitude ?? 77.5946),
    startDate: String(r.starts_at ?? "").slice(0, 10),
    endDate: String(r.ends_at ?? "").slice(0, 10),
    registrationClosesAt: String(
      r.registration_closes_at ?? r.starts_at ?? ""
    ).slice(0, 10),
    createdAt: String(r.created_at ?? "").slice(0, 10),
    prizePool: Number(r.prize_pool ?? 0),
    prizeBreakdown: r.prize_breakdown as AdminTournamentRecord["prizeBreakdown"],
    categories,
    rulesSummary: String(r.rules_summary ?? r.description ?? ""),
    status: String(r.status ?? "DRAFT"),
    suspensionReason: r.suspension_reason ? String(r.suspension_reason) : null,
  };
}

export function getPrizeSplits(data: AdminTournamentRecord) {
  const champion =
    data.prizeBreakdown?.champion ?? Math.round(data.prizePool * 0.6);
  const runnerUp =
    data.prizeBreakdown?.runnerUp ?? Math.round(data.prizePool * 0.25);
  const semiFinalists =
    data.prizeBreakdown?.semiFinalists ??
    Math.max(0, data.prizePool - champion - runnerUp);
  return { champion, runnerUp, semiFinalists };
}
