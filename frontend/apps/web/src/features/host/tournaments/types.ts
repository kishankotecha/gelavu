import type { Tournament } from "@/types";

export interface TournamentRow {
  id: string;
  slug?: string;
  title: string;
  tier: string;
  venueName: string;
  city: string;
  startDate: string;
  endDate: string;
  prizePool: number;
  entryFee: number;
  status: string;
  commercialMode?: string;
  roomPassPaid?: boolean;
  archivedAt?: string;
  isRemote?: boolean;
}

export function mapApiRow(r: Record<string, unknown>): TournamentRow {
  const cityObj = r.city as { name?: string } | undefined;
  const updatedRaw = r.updated_at ? String(r.updated_at) : "";
  const archivedAt = updatedRaw
    ? new Date(updatedRaw).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : undefined;
  return {
    id: String(r.id ?? ""),
    slug: typeof r.slug === "string" ? r.slug : undefined,
    title: String(r.title ?? "Untitled Tournament"),
    tier: String(r.series ?? "Open"),
    venueName: String(r.venue_name ?? r.venueName ?? "Venue"),
    city: cityObj?.name || String(r.area ?? "India"),
    startDate: String(r.starts_at ?? r.startDate ?? "").slice(0, 10),
    endDate: String(r.ends_at ?? r.endDate ?? "").slice(0, 10),
    prizePool: Number(r.prize_pool ?? r.prizePool ?? 0),
    entryFee: Number(r.entryFee ?? 0),
    status: String(r.status ?? "REGISTRATION_OPEN"),
    commercialMode: String(r.commercial_mode ?? r.commercialMode ?? "PUBLIC_CIRCUIT"),
    roomPassPaid: Boolean(r.room_pass_paid ?? r.roomPassPaid),
    archivedAt,
    isRemote: true,
  };
}

export function mapLocalRow(t: Tournament): TournamentRow {
  return {
    id: t.id,
    slug: t.slug,
    title: t.title,
    tier: "Open",
    venueName: t.venueName,
    city: t.city,
    startDate: t.startDate,
    endDate: t.endDate,
    prizePool: t.prizePool,
    entryFee: t.entryFee,
    status: t.status,
  };
}
