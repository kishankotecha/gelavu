import type { Tournament as HostTournament } from "@/types";
import type { Category, TournamentCardData, TournamentFormat } from "@/types/tournament";
import { dayLabel, formatINR, isThisWeekend, plural } from "@/utils/format";

export type ApiTournamentRow = {
  id: string;
  slug: string;
  title: string;
  series?: string | null;
  venue_name?: string;
  venueName?: string;
  address?: string;
  area?: string | null;
  city?: string | { name?: string };
  start_date?: string;
  end_date?: string;
  starts_at?: string;
  ends_at?: string;
  startDate?: string;
  endDate?: string;
  prize_pool?: number;
  prizePool?: number;
  entry_fee?: number;
  entryFee?: number;
  max_entries?: number;
  maxEntries?: number;
  registered_count?: number;
  registeredCount?: number;
  status?: string;
  host_name?: string;
  hostName?: string;
  categories?: Array<string | { name?: string; entry_fee?: number }>;
  min_entry_fee?: number;
  public_offer?: {
    badgeLabel: string;
    badgeTone: string;
    startsAt: string;
    endsAt: string;
    name: string;
  } | null;
};

function categoryLabels(raw?: Array<string | { name?: string }>): Category[] {
  if (!raw?.length) return ["Doubles"];
  const out: Category[] = [];
  for (const item of raw) {
    const c = typeof item === "string" ? item : item.name || "";
    if (!c) continue;
    const lower = c.toLowerCase();
    if (lower.includes("mixed") && !out.includes("Mixed")) out.push("Mixed");
    else if (lower.includes("single") && !out.includes("Singles")) out.push("Singles");
    else if ((lower.includes("double") || lower.includes("byop")) && !out.includes("Doubles"))
      out.push("Doubles");
  }
  return out.length ? out : ["Doubles"];
}

function slotsTone(left: number, total: number): TournamentCardData["slotsTone"] {
  if (left <= 0) return "full";
  if (left / Math.max(total, 1) <= 0.2) return "warn";
  return "ok";
}

function toIsoDate(value?: string | null): string {
  if (!value) return new Date().toISOString();
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return `${value}T09:00:00.000Z`;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

/** Map a host-published tournament (localStorage) into catalog card shape. */
export function hostTournamentToCard(t: HostTournament): TournamentCardData {
  const startsAt = toIsoDate(t.startDate);
  const endsAt = toIsoDate(t.endDate || t.startDate);
  const total = t.maxEntries || 32;
  const filled = t.registeredCount || 0;
  const left = Math.max(0, total - filled);
  const categories = categoryLabels(t.categories as unknown as string[]);
  const format: TournamentFormat = "Knockout";

  return {
    id: t.id,
    slug: t.slug,
    title: t.title,
    series: t.hostName || "Hosted on Gelavu",
    categories,
    tagLabel: "Just published",
    venueLabel: t.venueName,
    city: t.city || "Bengaluru",
    hostName: t.hostName,
    imageUrl: t.bannerUrl || "/images/placeholder-poster.svg",
    fillPercent: Math.round((filled / Math.max(total, 1)) * 100),
    dateLabel: dayLabel(startsAt, new Date()),
    priceLabel: formatINR(t.entryFee),
    priceUnit: " / player",
    slotsLabel: left > 0 ? `${plural(left, "slot")} left` : "Full",
    slotsTone: slotsTone(left, total),
    live: t.status === "LIVE",
    format,
    hostVerified: true,
    theme: "amber",
    fee: t.entryFee,
    weekend: isThisWeekend(startsAt, new Date()),
    prizePool: t.prizePool,
    prizeLabel: t.prizePool ? formatINR(t.prizePool) : undefined,
    featured: true,
    area: t.area,
  };
}

/** Map a backend tournament row into catalog card shape. */
export function apiTournamentToCard(t: ApiTournamentRow): TournamentCardData {
  const startsAt = toIsoDate(
    t.starts_at || t.start_date || t.startDate || undefined
  );
  const venue = t.venue_name || t.venueName || t.address || "Venue TBA";
  const categoryFees = (t.categories || [])
    .map((item) => (typeof item === "string" ? 0 : Number(item.entry_fee) || 0))
    .filter((value) => value > 0);
  const fee =
    t.min_entry_fee ??
    t.entry_fee ??
    t.entryFee ??
    (categoryFees.length ? Math.min(...categoryFees) : 0);
  const offerUntil = t.public_offer?.endsAt
    ? new Date(t.public_offer.endsAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      })
    : undefined;
  const prize = t.prize_pool ?? t.prizePool;
  const total = t.max_entries ?? t.maxEntries ?? 32;
  const filled = t.registered_count ?? t.registeredCount ?? 0;
  const left = Math.max(0, total - filled);
  const categories = categoryLabels(t.categories);

  return {
    id: t.id,
    slug: t.slug,
    title: t.title,
    series: t.series || t.host_name || t.hostName || "Gelavu Circuit",
    categories,
    tagLabel: t.public_offer?.badgeLabel || "Open registration",
    offerBadge: t.public_offer?.badgeLabel,
    offerUntil,
    venueLabel: venue,
    city: typeof t.city === "string" ? t.city : t.city?.name || "Bengaluru",
    hostName: t.host_name || t.hostName || "Verified Host",
    imageUrl: "/images/placeholder-poster.svg",
    fillPercent: Math.round((filled / Math.max(total, 1)) * 100),
    dateLabel: dayLabel(startsAt, new Date()),
    priceLabel: formatINR(fee),
    priceUnit: " / player",
    slotsLabel: left > 0 ? `${plural(left, "slot")} left` : "Full",
    slotsTone: slotsTone(left, total),
    live: t.status === "LIVE",
    format: "Knockout",
    hostVerified: true,
    theme: "sky",
    fee,
    weekend: isThisWeekend(startsAt, new Date()),
    prizePool: prize,
    prizeLabel: prize ? formatINR(prize) : undefined,
    featured: true,
    area: t.area ?? undefined,
  };
}

export function mergeTournamentCards(
  base: TournamentCardData[],
  extras: TournamentCardData[]
): TournamentCardData[] {
  const seen = new Set<string>();
  const out: TournamentCardData[] = [];
  for (const card of [...extras, ...base]) {
    const key = card.slug || card.id;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(card);
  }
  return out;
}