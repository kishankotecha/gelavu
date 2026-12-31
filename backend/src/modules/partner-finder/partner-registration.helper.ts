import { BadRequestException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { repoOf } from '../../common/database';
import {
  PartnerInviteStatus,
  PaymentMode,
  Registration,
  RegistrationStatus,
} from '../../database/entities/registration.entity';
import {
  DrawMethod,
  FeeUnit,
  FixtureFormat,
  PartnerMode,
  TournamentCategory,
} from '../../database/entities/tournament-category.entity';
import { PartnerRequest } from '../../database/entities/partner-request.entity';

export async function lockDuoRegistrationWith(
  manager: EntityManager,
  req: PartnerRequest,
): Promise<string | null> {
  if (!req.tournament_id) return null;

  const catRepo = repoOf(manager, TournamentCategory);
  const regRepo = repoOf(manager, Registration);

  let category = await catRepo.findOne({
    where: { tournament_id: req.tournament_id, name: req.category },
  });

  if (!category) {
    category = await catRepo.save(
      catRepo.create({
        tournament_id: req.tournament_id,
        name: req.category,
        fixture_format: FixtureFormat.GROUPS_AND_KNOCKOUT,
        partner_mode: PartnerMode.BYOP,
        draw_method: DrawMethod.RANKED_SEEDING,
        entry_fee: req.entry_fee_total || 1200,
        fee_unit: FeeUnit.PER_TEAM,
        max_slots: 32,
        filled_slots: 0,
      }),
    );
  }

  const existing = await regRepo
    .createQueryBuilder('reg')
    .where('reg.category_id = :catId', { catId: category.id })
    .andWhere('reg.status = :st', { st: RegistrationStatus.CONFIRMED })
    .andWhere(
      '(reg.player_id IN (:...ids) OR reg.partner_id IN (:...ids))',
      { ids: [req.sender_id, req.recipient_id] },
    )
    .getOne();
  if (existing) {
    throw new BadRequestException(
      'One of the players is already confirmed in this tournament category',
    );
  }

  if (category.filled_slots >= category.max_slots) {
    throw new BadRequestException('This tournament category is now full');
  }

  const saved = await regRepo.save(
    regRepo.create({
      tournament_id: req.tournament_id,
      category_id: category.id,
      player_id: req.sender_id,
      partner_id: req.recipient_id,
      partner_name: req.recipient?.name || null,
      partner_phone: req.recipient?.phone || null,
      payment_mode: PaymentMode.SPLIT,
      partner_invite_status: PartnerInviteStatus.ACCEPTED,
      status: RegistrationStatus.CONFIRMED,
      is_host_added: false,
      total_amount: req.entry_fee_total || 1200,
    }),
  );

  if (category.filled_slots < category.max_slots) {
    category.filled_slots += 1;
    await catRepo.save(category);
  }

  return saved.id;
}
