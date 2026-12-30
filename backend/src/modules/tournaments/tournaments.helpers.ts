import { Not, Repository } from 'typeorm';
import { City } from '../../database/entities/city.entity';
import { Sport } from '../../database/entities/sport.entity';
import {
  Tournament,
  TournamentStatus,
} from '../../database/entities/tournament.entity';
import { UpdateTournamentDto } from './dto/create-tournament.dto';

export const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function buildUniqueSlug(
  tournamentRepo: Repository<Tournament>,
  title: string,
): Promise<string> {
  const slugBase =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 80) || `tournament-${Date.now().toString(36)}`;

  const existing = await tournamentRepo.findOne({
    where: { slug: slugBase },
    select: { id: true },
  });
  return existing
    ? `${slugBase}-${Date.now().toString(36).slice(-4)}`
    : slugBase;
}

const LAUNCH_SPORTS: Record<
  string,
  { name: string; rules: Record<string, unknown> }
> = {
  BADMINTON: { name: 'Badminton', rules: { points: 21, bestOf: 3 } },
  PICKLEBALL: { name: 'Pickleball', rules: { points: 11, bestOf: 3 } },
  PADEL: { name: 'Padel', rules: { games: 6, bestOf: 3 } },
  TABLE_TENNIS: { name: 'Table Tennis', rules: { points: 11, bestOf: 5 } },
  TENNIS: { name: 'Tennis', rules: { games: 4, bestOf: 3 } },
  SQUASH: { name: 'Squash', rules: { points: 11, bestOf: 5 } },
  BOX_CRICKET: { name: 'Box Cricket', rules: { overs: 6, format: 'TURF' } },
  FUTSAL: { name: 'Futsal / 5s', rules: { halfMinutes: 15, halves: 2 } },
  BASKETBALL_3X3: { name: '3x3 Basketball', rules: { targetPoints: 21, minutes: 10 } },
  VOLLEYBALL: { name: 'Volleyball', rules: { points: 25, bestOf: 3 } },
};

export async function ensureSportByCode(
  sportRepo: Repository<Sport>,
  rawCode?: string,
): Promise<Sport> {
  const code = (rawCode || 'BADMINTON').trim().toUpperCase();
  const found = await sportRepo.findOne({ where: { code } });
  if (found) return found;
  const spec = LAUNCH_SPORTS[code] ?? {
    name: code.replace(/_/g, ' '),
    rules: { points: 21, bestOf: 3 },
  };
  return sportRepo.save(
    sportRepo.create({
      code,
      name: spec.name,
      default_scoring_rules: spec.rules,
    }),
  );
}

export async function ensureDefaultSport(
  sportRepo: Repository<Sport>,
): Promise<Sport> {
  return ensureSportByCode(sportRepo, 'BADMINTON');
}

export async function ensureCityByName(
  cityRepo: Repository<City>,
  rawName: string,
): Promise<City> {
  const found = await cityRepo
    .createQueryBuilder('c')
    .where('LOWER(c.name) = LOWER(:name)', { name: rawName })
    .getOne();
  if (found) return found;

  const cityName = (rawName || 'Bengaluru').trim();
  const citySlug =
    cityName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'bengaluru';

  return (
    (await cityRepo.findOne({ where: { slug: citySlug } })) ??
    (await cityRepo.save(
      cityRepo.create({ name: cityName, slug: citySlug, state: 'India' }),
    ))
  );
}

export function applyTournamentUpdates(
  existing: Tournament,
  dto: UpdateTournamentDto,
): void {
  if (dto.title !== undefined) existing.title = dto.title;
  if (dto.tier !== undefined) existing.series = dto.tier;
  if (dto.venueName !== undefined) existing.venue_name = dto.venueName;
  if (dto.address !== undefined) existing.address = dto.address;
  if (dto.area !== undefined) existing.area = dto.area;
  if (dto.lat !== undefined) existing.latitude = dto.lat;
  if (dto.lng !== undefined) existing.longitude = dto.lng;
  if (dto.startDate !== undefined) existing.starts_at = new Date(dto.startDate);
  if (dto.endDate !== undefined) existing.ends_at = new Date(dto.endDate);
  if (dto.prizePool !== undefined) existing.prize_pool = dto.prizePool;
  if (dto.prizeBreakdown !== undefined) existing.prize_breakdown = dto.prizeBreakdown;
  if (dto.rulesSummary !== undefined) existing.rules_summary = dto.rulesSummary;
  if (
    dto.status !== undefined &&
    Object.values(TournamentStatus).includes(dto.status as TournamentStatus)
  ) {
    existing.status = dto.status as TournamentStatus;
  }
}

export function listQueryForMode(
  mode: 'public' | 'archived' | 'admin' | 'host',
) {
  if (mode === 'archived') {
    return {
      where: {
        status: TournamentStatus.CANCELLED,
        is_suspended: true,
        suspension_reason: 'SOFT_DELETED',
      },
      order: { updated_at: 'DESC' as const },
      take: 50,
    };
  }
  if (mode === 'admin') {
    return { order: { created_at: 'DESC' as const }, take: 100 };
  }
  if (mode === 'host') {
    return {
      where: { status: Not(TournamentStatus.CANCELLED), is_suspended: false },
      order: { created_at: 'DESC' as const },
      take: 50,
    };
  }
  return {
    where: [
      {
        status: TournamentStatus.REGISTRATION_OPEN,
        is_suspended: false,
        commercial_mode: 'PUBLIC_CIRCUIT',
      },
      {
        status: TournamentStatus.LIVE,
        is_suspended: false,
        commercial_mode: 'PUBLIC_CIRCUIT',
      },
      {
        status: TournamentStatus.UPCOMING,
        is_suspended: false,
        commercial_mode: 'PUBLIC_CIRCUIT',
      },
    ],
    order: { created_at: 'DESC' as const },
    take: 50,
  };
}
