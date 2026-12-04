import { randomUUID } from 'crypto';
import { CreateTournamentDto } from './dto/create-tournament.dto';
import { TournamentStatus } from '../../database/entities/tournament.entity';

export type MemoryTournament = {
  id: string;
  slug: string;
  title: string;
  series: string | null;
  venue_name: string;
  address: string;
  area: string | null;
  city: string;
  lat: number;
  lng: number;
  start_date: string;
  end_date: string;
  starts_at: string;
  ends_at: string;
  prize_pool: number;
  entry_fee: number;
  max_entries: number;
  registered_count: number;
  status: TournamentStatus;
  host_name: string;
  categories: string[];
  created_at: string;
};

const memoryTournaments: MemoryTournament[] = [];

export function memoryList() {
  return [...memoryTournaments].sort((a, b) =>
    a.created_at < b.created_at ? 1 : -1,
  );
}

export function memoryGet(idOrSlug: string) {
  return memoryTournaments.find(
    (t) => t.id === idOrSlug || t.slug === idOrSlug,
  );
}

export function memoryCreate(dto: CreateTournamentDto, hostUserId?: string) {
  const slugBase =
    dto.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 80) || `tournament-${Date.now().toString(36)}`;
  const exists = memoryTournaments.some((t) => t.slug === slugBase);
  const slug = exists ? `${slugBase}-${Date.now().toString(36).slice(-4)}` : slugBase;
  const id = randomUUID();
  const row: MemoryTournament = {
    id,
    slug,
    title: dto.title,
    series: dto.tier ?? null,
    venue_name: dto.venueName,
    address: dto.address,
    area: dto.area ?? null,
    city: dto.city,
    lat: dto.lat ?? 12.9716,
    lng: dto.lng ?? 77.5946,
    start_date: dto.startDate,
    end_date: dto.endDate,
    starts_at: dto.startDate,
    ends_at: dto.endDate,
    prize_pool: dto.prizePool,
    entry_fee: dto.entryFee,
    max_entries: dto.maxEntries,
    registered_count: 0,
    status: TournamentStatus.REGISTRATION_OPEN,
    host_name: dto.hostName || 'Verified Host',
    categories: dto.categories ?? [],
    created_at: new Date().toISOString(),
  };
  void hostUserId;
  memoryTournaments.unshift(row);
  return row;
}
