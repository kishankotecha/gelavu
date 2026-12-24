import { In, Repository } from 'typeorm';
import { Fixture } from '../../database/entities/fixture.entity';
import { Registration } from '../../database/entities/registration.entity';
import { User } from '../../database/entities/user.entity';
import type { GeneratedMatch } from '../tournaments/tournament-fixtures.helpers';

export async function loadPlayerMatchesAndRegistrations(
  user: User,
  regRepo: Repository<Registration>,
  fixtureRepo: Repository<Fixture>,
) {
  const registrations = await regRepo.find({
    where: [{ player_id: user.id }, { partner_id: user.id }],
    relations: { tournament: true, category: true, player: true, partner: true },
    order: { created_at: 'DESC' },
    take: 40,
  });

  const categoryIds = Array.from(
    new Set(registrations.map((r) => r.category_id).filter(Boolean)),
  );
  const fixtures =
    categoryIds.length > 0
      ? await fixtureRepo.find({
          where: { category_id: In(categoryIds) },
          relations: { category: { tournament: true } },
        })
      : [];

  const needle = user.name.trim().toLowerCase();
  const matches: Array<
    GeneratedMatch & {
      tournamentId: string;
      tournamentTitle: string;
      tournamentSlug: string;
      category: string;
      didWin?: boolean;
    }
  > = [];

  for (const f of fixtures) {
    const tour = f.category?.tournament;
    if (!tour) continue;
    const list: GeneratedMatch[] = Array.isArray(f.bracket_data?.matches)
      ? f.bracket_data.matches
      : [];

    for (const m of list) {
      const inT1 = m.team1?.toLowerCase().includes(needle);
      const inT2 = m.team2?.toLowerCase().includes(needle);
      if (!inT1 && !inT2) continue;

      const didWin =
        m.status === 'COMPLETED' && m.winner
          ? (inT1 && m.winner === m.team1) || (inT2 && m.winner === m.team2)
          : undefined;

      matches.push({
        ...m,
        tournamentId: tour.id,
        tournamentTitle: tour.title,
        tournamentSlug: tour.slug,
        category: f.category.name,
        didWin,
      });
    }
  }

  return {
    registrations: registrations.map((r) => ({
      id: r.id,
      tournamentId: r.tournament_id,
      tournamentTitle: r.tournament?.title || 'Tournament',
      tournamentSlug: r.tournament?.slug || r.tournament_id,
      tournamentStatus: r.tournament?.status || 'DRAFT',
      category: r.category?.name || 'Doubles',
      partnerName:
        r.player_id === user.id ? r.partner_name || r.partner?.name : r.player?.name,
      partnerId: r.player_id === user.id ? r.partner_id : r.player_id,
      status: r.status,
      amount: r.total_amount,
      createdAt: r.created_at,
    })),
    matches,
  };
}
