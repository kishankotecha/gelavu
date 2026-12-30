import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Court } from '../../database/entities/court.entity';
import {
  Feedback,
  FeedbackBossStatus,
  FeedbackProblemCategory,
  FeedbackRoleSource,
  FeedbackSentiment,
} from '../../database/entities/feedback.entity';
import { Fixture } from '../../database/entities/fixture.entity';
import { FeedbackService } from '../feedback/feedback.service';
import { NotificationsService } from '../notifications/notifications.service';
import { WalletService } from '../wallet/wallet.service';
import { WalletTxType } from '../../database/entities/wallet-transaction.entity';
import { HostProfile, KycStatus } from '../../database/entities/host-profile.entity';
import { Payment, PaymentStatus } from '../../database/entities/payment.entity';
import { Payout, PayoutStatus } from '../../database/entities/payout.entity';
import { PlayerProfile, PlayingLevel } from '../../database/entities/player-profile.entity';
import { Registration, RegistrationStatus } from '../../database/entities/registration.entity';
import { Tournament, TournamentStatus } from '../../database/entities/tournament.entity';
import { TournamentCategory } from '../../database/entities/tournament-category.entity';
import { User } from '../../database/entities/user.entity';
import { GeneratedMatch } from '../tournaments/tournament-fixtures.helpers';

@Injectable()
export class BossService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly feedbackService: FeedbackService,
    private readonly notifications: NotificationsService,
    private readonly walletService: WalletService,
  ) {}

  async getOverview() {
    const tournamentRepo = this.dataSource.getRepository(Tournament);
    const userRepo = this.dataSource.getRepository(User);
    const playerRepo = this.dataSource.getRepository(PlayerProfile);
    const hostRepo = this.dataSource.getRepository(HostProfile);
    const regRepo = this.dataSource.getRepository(Registration);
    const paymentRepo = this.dataSource.getRepository(Payment);
    const payoutRepo = this.dataSource.getRepository(Payout);
    const courtRepo = this.dataSource.getRepository(Court);
    const fixtureRepo = this.dataSource.getRepository(Fixture);

    const [
      tournaments,
      totalUsers,
      suspendedUsers,
      verifiedPlayers,
      hosts,
      totalRegistrations,
      payments,
      payouts,
      activeCourts,
      fixtures,
    ] = await Promise.all([
      tournamentRepo.find({
        relations: { host: true, city: true },
        order: { created_at: 'DESC' },
      }),
      userRepo.count(),
      userRepo.count({ where: { is_active: false } }),
      playerRepo.count({ where: { is_verified: true } }),
      hostRepo.find(),
      regRepo.count({ where: { status: RegistrationStatus.CONFIRMED } }),
      paymentRepo.find({ where: { status: PaymentStatus.SUCCESS } }),
      payoutRepo.find(),
      courtRepo.count({ where: { is_active: true } }),
      fixtureRepo.find({ relations: { category: true } }),
    ]);

    const pendingApproval = tournaments.filter((t) => t.status === TournamentStatus.DRAFT);
    const liveOrOpen = tournaments.filter(
      (t) => t.status === TournamentStatus.REGISTRATION_OPEN || t.status === TournamentStatus.LIVE,
    );
    const completed = tournaments.filter((t) => t.status === TournamentStatus.COMPLETED);

    const grossCollected = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const platformFees = payments.reduce((sum, p) => sum + Number(p.platform_fee || 0), 0);
    const hostShareTotal = payments.reduce((sum, p) => sum + Number(p.host_share || 0), 0);
    const payoutsProcessed = payouts
      .filter((p) => p.status === PayoutStatus.PROCESSED)
      .reduce((sum, p) => sum + Number(p.net_amount || 0), 0);
    const payoutsPending = payouts
      .filter((p) => p.status === PayoutStatus.PENDING || p.status === PayoutStatus.PROCESSING)
      .reduce((sum, p) => sum + Number(p.net_amount || 0), 0);

    let liveMatches = 0;
    let flaggedIssues = 0;
    for (const f of fixtures) {
      const matches: GeneratedMatch[] = Array.isArray(f.bracket_data?.matches)
        ? f.bracket_data.matches
        : [];
      for (const m of matches) {
        if (m.status === 'LIVE') liveMatches += 1;
        if (m.issueReason) flaggedIssues += 1;
      }
    }

    return {
      tournaments: {
        total: tournaments.length,
        pendingApproval: pendingApproval.length,
        liveOrOpen: liveOrOpen.length,
        completed: completed.length,
        recentPending: pendingApproval.slice(0, 6).map((t) => ({
          id: t.id,
          title: t.title,
          venue_name: t.venue_name,
          city: t.city?.name || null,
          hostName: t.host?.name || 'Host',
          prize_pool: Number(t.prize_pool || 0),
          starts_at: t.starts_at,
          status: t.status,
        })),
      },
      players: {
        total: totalUsers,
        verified: verifiedPlayers,
        active: Math.max(0, totalUsers - suspendedUsers),
        suspended: suspendedUsers,
        totalRegistrations,
      },
      hosts: {
        total: hosts.length,
        kycPending: hosts.filter((h) => h.kyc_status === KycStatus.PENDING).length,
        kycVerified: hosts.filter((h) => h.kyc_status === KycStatus.VERIFIED).length,
        kycRejected: hosts.filter((h) => h.kyc_status === KycStatus.REJECTED).length,
      },
      finance: {
        grossCollected,
        platformFees,
        hostShareHeld: Math.max(0, hostShareTotal - payoutsProcessed),
        payoutsProcessed,
        payoutsPending,
      },
      operations: {
        activeCourts,
        liveMatches,
        flaggedIssues,
      },
    };
  }

  async listPlayers(query = '', status = 'ALL') {
    const userRepo = this.dataSource.getRepository(User);
    const regRepo = this.dataSource.getRepository(Registration);

    const qb = userRepo
      .createQueryBuilder('u')
      .leftJoinAndSelect('u.player_profile', 'pp')
      .leftJoinAndSelect('u.city', 'city')
      .orderBy('u.created_at', 'DESC');

    if (query.trim()) {
      const q = `%${query.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(u.name) LIKE :q OR LOWER(u.email) LIKE :q OR LOWER(COALESCE(u.phone, \'\')) LIKE :q)',
        { q },
      );
    }

    if (status === 'ACTIVE') qb.andWhere('u.is_active = true');
    if (status === 'SUSPENDED') qb.andWhere('u.is_active = false');

    const users = await qb.take(200).getMany();
    const ids = users.map((u) => u.id);

    const regCounts = new Map<string, number>();
    if (ids.length > 0) {
      const rows = await regRepo
        .createQueryBuilder('r')
        .select('r.player_id', 'pid')
        .addSelect('COUNT(*)', 'cnt')
        .where('r.player_id IN (:...ids)', { ids })
        .groupBy('r.player_id')
        .getRawMany<{ pid: string; cnt: string }>();
      for (const row of rows) {
        regCounts.set(row.pid, Number(row.cnt || 0));
      }
    }

    return users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      city: u.city?.name || null,
      roles: u.roles,
      isActive: u.is_active,
      createdAt: u.created_at,
      registrationsCount: regCounts.get(u.id) || 0,
      playerProfile: u.player_profile
        ? {
            rating: u.player_profile.rating,
            playingLevel: u.player_profile.playing_level,
            playStyle: u.player_profile.play_style,
            dominantHand: u.player_profile.dominant_hand,
            area: u.player_profile.area,
            matchesPlayed: u.player_profile.matches_played,
            matchesWon: u.player_profile.matches_won,
            titlesWon: u.player_profile.titles_won,
            reliabilityScore: u.player_profile.reliability_score,
            isVerified: u.player_profile.is_verified,
          }
        : null,
    }));
  }

  async updatePlayerControl(
    userId: string,
    body: {
      isActive?: boolean;
      isVerified?: boolean;
      rating?: number;
      playingLevel?: PlayingLevel;
    },
  ) {
    const userRepo = this.dataSource.getRepository(User);
    const playerRepo = this.dataSource.getRepository(PlayerProfile);

    const user = await userRepo.findOne({
      where: { id: userId },
      relations: { player_profile: true },
    });
    if (!user) throw new NotFoundException('Player account not found');

    if (typeof body.isActive === 'boolean') {
      user.is_active = body.isActive;
      await userRepo.save(user);
    }

    let profile = user.player_profile;
    if (!profile && (typeof body.isVerified === 'boolean' || typeof body.rating === 'number' || body.playingLevel)) {
      profile = playerRepo.create({ user_id: user.id });
    }

    if (profile) {
      if (typeof body.isVerified === 'boolean') profile.is_verified = body.isVerified;
      if (typeof body.rating === 'number' && Number.isFinite(body.rating)) {
        profile.rating = Math.max(400, Math.min(3000, Math.round(body.rating)));
      }
      if (body.playingLevel && Object.values(PlayingLevel).includes(body.playingLevel)) {
        profile.playing_level = body.playingLevel;
      }
      await playerRepo.save(profile);
    }

    return {
      updated: true,
      id: user.id,
      isActive: user.is_active,
      isVerified: profile?.is_verified ?? false,
      rating: profile?.rating ?? 1200,
    };
  }

  async listHosts() {
    const hostRepo = this.dataSource.getRepository(HostProfile);
    const tournamentRepo = this.dataSource.getRepository(Tournament);

    const hosts = await hostRepo.find({
      relations: { user: true, city: true },
      order: { created_at: 'DESC' },
    });

    const tournaments = await tournamentRepo.find({
      select: { id: true, host_id: true, status: true },
    });
    const tourMap = new Map<string, { total: number; live: number }>();
    for (const t of tournaments) {
      const cur = tourMap.get(t.host_id) || { total: 0, live: 0 };
      cur.total += 1;
      if (t.status === TournamentStatus.REGISTRATION_OPEN || t.status === TournamentStatus.LIVE) {
        cur.live += 1;
      }
      tourMap.set(t.host_id, cur);
    }

    return hosts.map((h) => {
      const stats = tourMap.get(h.user_id) || { total: 0, live: 0 };
      return {
        userId: h.user_id,
        organizationName: h.organization_name,
        contactName: h.user?.name || 'Host',
        email: h.user?.email || '',
        contactPhone: h.contact_phone,
        city: h.city?.name || null,
        panNumber: h.pan_number,
        gstin: h.gstin,
        bankIfsc: h.bank_ifsc,
        bankBeneficiaryName: h.bank_beneficiary_name,
        razorpayAccountId: h.razorpay_account_id,
        kycStatus: h.kyc_status,
        panDocImage: (h.kyc_documents as Record<string, unknown> | null)?.panDocImage ?? null,
        bankDocImage: (h.kyc_documents as Record<string, unknown> | null)?.bankDocImage ?? null,
        isActive: h.user?.is_active ?? true,
        tournamentsCount: stats.total,
        liveTournamentsCount: stats.live,
        createdAt: h.created_at,
      };
    });
  }

  async updateHostKyc(
    userId: string,
    body: { kycStatus?: KycStatus; isActive?: boolean },
  ) {
    const hostRepo = this.dataSource.getRepository(HostProfile);
    const userRepo = this.dataSource.getRepository(User);

    const host = await hostRepo.findOne({
      where: { user_id: userId },
      relations: { user: true },
    });
    if (!host) throw new NotFoundException('Host profile not found');

    if (body.kycStatus && Object.values(KycStatus).includes(body.kycStatus)) {
      host.kyc_status = body.kycStatus;
      await hostRepo.save(host);
    }

    if (typeof body.isActive === 'boolean' && host.user) {
      host.user.is_active = body.isActive;
      await userRepo.save(host.user);
    }

    if (body.kycStatus) {
      this.notifications.notifyUser(host.user_id, {
        type: 'HOST_KYC_UPDATED',
        title:
          body.kycStatus === KycStatus.VERIFIED
            ? 'Host KYC Verified'
            : 'Host KYC Update',
        message:
          body.kycStatus === KycStatus.VERIFIED
            ? 'Your organizer KYC is verified. You can publish tournaments and receive escrow payouts.'
            : `Your organizer KYC status is now ${body.kycStatus}.`,
        href: '/host/verify',
      });
    }

    return {
      updated: true,
      userId: host.user_id,
      kycStatus: host.kyc_status,
      isActive: host.user?.is_active ?? true,
    };
  }

  async listPaymentsAndEscrow() {
    const paymentRepo = this.dataSource.getRepository(Payment);
    const payoutRepo = this.dataSource.getRepository(Payout);
    const tournamentRepo = this.dataSource.getRepository(Tournament);
    const hostRepo = this.dataSource.getRepository(HostProfile);

    const [payments, payouts, tournaments, hosts] = await Promise.all([
      paymentRepo.find({
        relations: { payer: true, registration: { tournament: true } },
        order: { created_at: 'DESC' },
        take: 200,
      }),
      payoutRepo.find({
        relations: { host: true, tournament: true },
        order: { created_at: 'DESC' },
        take: 200,
      }),
      tournamentRepo.find({
        relations: { host: true },
        order: { created_at: 'DESC' },
      }),
      hostRepo.find(),
    ]);

    const hostKycMap = new Map<string, KycStatus>();
    for (const h of hosts) hostKycMap.set(h.user_id, h.kyc_status);

    const successPayments = payments.filter((p) => p.status === PaymentStatus.SUCCESS);
    const grossCollected = successPayments.reduce((s, p) => s + Number(p.amount || 0), 0);
    const platformFees = successPayments.reduce((s, p) => s + Number(p.platform_fee || 0), 0);
    const hostShare = successPayments.reduce((s, p) => s + Number(p.host_share || 0), 0);
    const payoutsReleased = payouts
      .filter((p) => p.status === PayoutStatus.PROCESSED)
      .reduce((s, p) => s + Number(p.net_amount || 0), 0);

    // Build per-tournament settlement pipeline
    const payByTour = new Map<string, { gross: number; fee: number; hostShare: number; count: number }>();
    for (const p of successPayments) {
      const tid = p.registration?.tournament_id;
      if (!tid) continue;
      const cur = payByTour.get(tid) || { gross: 0, fee: 0, hostShare: 0, count: 0 };
      cur.gross += Number(p.amount || 0);
      cur.fee += Number(p.platform_fee || 0);
      cur.hostShare += Number(p.host_share || 0);
      cur.count += 1;
      payByTour.set(tid, cur);
    }

    const settledByTour = new Map<string, number>();
    for (const po of payouts) {
      if (!po.tournament_id || po.status !== PayoutStatus.PROCESSED) continue;
      settledByTour.set(
        po.tournament_id,
        (settledByTour.get(po.tournament_id) || 0) + Number(po.net_amount || 0),
      );
    }

    const settlements = tournaments
      .filter((t) => payByTour.has(t.id) || settledByTour.has(t.id))
      .map((t) => {
        const col = payByTour.get(t.id) || { gross: 0, fee: 0, hostShare: 0, count: 0 };
        const alreadySettled = settledByTour.get(t.id) || 0;
        const remainingToSettle = Math.max(0, Number((col.hostShare - alreadySettled).toFixed(2)));
        const kycStatus = hostKycMap.get(t.host_id) ?? KycStatus.PENDING;

        let stage: 'COLLECTING' | 'READY_TO_SETTLE' | 'KYC_BLOCKED' | 'SETTLED' = 'COLLECTING';
        if (remainingToSettle <= 0 && alreadySettled > 0) {
          stage = 'SETTLED';
        } else if (remainingToSettle > 0 && kycStatus !== KycStatus.VERIFIED) {
          stage = 'KYC_BLOCKED';
        } else if (remainingToSettle > 0 && t.status === TournamentStatus.COMPLETED) {
          stage = 'READY_TO_SETTLE';
        }

        return {
          tournamentId: t.id,
          tournamentTitle: t.title,
          tournamentStatus: t.status,
          hostId: t.host_id,
          hostName: t.host?.name || 'Host',
          hostKycStatus: kycStatus,
          paymentsCount: col.count,
          grossCollected: col.gross,
          platformFeeTotal: col.fee,
          netPayableToHost: col.hostShare,
          alreadySettled,
          remainingToSettle,
          stage,
        };
      });

    return {
      summary: {
        grossCollected,
        platformFees,
        netPayableToHosts: hostShare,
        escrowHeld: Math.max(0, hostShare - payoutsReleased),
        payoutsReleased,
      },
      settlements,
      payments: payments.map((p) => ({
        id: p.id,
        orderId: p.order_id,
        paymentId: p.payment_id,
        gateway: p.gateway,
        share: p.payment_share,
        amount: Number(p.amount || 0),
        platformFee: Number(p.platform_fee || 0),
        hostShare: Number(p.host_share || 0),
        status: p.status,
        payerName: p.payer?.name || 'Player',
        payerEmail: p.payer?.email || '',
        tournamentTitle: p.registration?.tournament?.title || 'Tournament',
        createdAt: p.created_at,
      })),
      payouts: payouts.map((po) => ({
        id: po.id,
        hostName: po.host?.name || 'Host',
        tournamentTitle: po.tournament?.title || 'Tournament',
        grossAmount: Number(po.gross_amount || 0),
        platformFeeTotal: Number(po.platform_fee_total || 0),
        refundsTotal: Number(po.refunds_total || 0),
        netAmount: Number(po.net_amount || 0),
        referenceId: po.reference_id,
        status: po.status,
        processedAt: po.processed_at,
        createdAt: po.created_at,
      })),
    };
  }

  async settleTournamentEscrow(
    tournamentId: string,
    body: { amount: number; referenceId: string },
  ) {
    const amount = Number(body.amount);
    const referenceId = (body.referenceId || '').trim();
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestException('Settlement amount must be greater than ₹0.');
    }
    if (referenceId.length < 4) {
      throw new BadRequestException('Valid UTR / Bank Reference ID (min 4 chars) is required.');
    }

    const tournament = await this.dataSource
      .getRepository(Tournament)
      .findOne({ where: { id: tournamentId } });
    if (!tournament) throw new NotFoundException('Tournament not found.');

    const host = await this.dataSource
      .getRepository(HostProfile)
      .findOne({ where: { user_id: tournament.host_id } });
    if (!host || host.kyc_status !== KycStatus.VERIFIED) {
      throw new BadRequestException(
        `Settlement blocked: Host KYC is ${host?.kyc_status ?? 'PENDING'}. Verify host KYC first.`,
      );
    }

    const payments = await this.dataSource
      .getRepository(Payment)
      .createQueryBuilder('p')
      .innerJoin('p.registration', 'r')
      .where('r.tournament_id = :tid', { tid: tournamentId })
      .andWhere('p.status = :st', { st: PaymentStatus.SUCCESS })
      .getMany();

    const gross = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
    const fee = payments.reduce((s, p) => s + Number(p.platform_fee || 0), 0);
    const netPayable = payments.reduce((s, p) => s + Number(p.host_share || 0), 0);

    const payoutRepo = this.dataSource.getRepository(Payout);
    const existingPayouts = await payoutRepo.find({
      where: { tournament_id: tournamentId, status: PayoutStatus.PROCESSED },
    });
    const alreadySettled = existingPayouts.reduce((s, po) => s + Number(po.net_amount || 0), 0);
    const remaining = Number((netPayable - alreadySettled).toFixed(2));

    if (remaining <= 0) {
      throw new BadRequestException('All collected funds for this tournament are already settled.');
    }
    if (amount > remaining) {
      throw new BadRequestException(
        `Settlement blocked: ₹${amount.toLocaleString('en-IN')} exceeds remaining payable balance of ₹${remaining.toLocaleString('en-IN')}.`,
      );
    }

    const created = await payoutRepo.save(
      payoutRepo.create({
        host_id: tournament.host_id,
        tournament_id: tournament.id,
        gross_amount: gross,
        platform_fee_total: fee,
        refunds_total: 0,
        net_amount: amount,
        reference_id: referenceId,
        status: PayoutStatus.PROCESSED,
        processed_at: new Date(),
      }),
    );

    this.notifications.notifyUser(tournament.host_id, {
      type: 'ESCROW_SETTLED',
      title: 'Escrow Payout Settled',
      message: `₹${Math.round(amount).toLocaleString('en-IN')} settled for "${tournament.title}" (UTR: ${referenceId}).`,
      href: '/host/payouts',
      tournamentId,
    });

    return {
      settled: true,
      payoutId: created.id,
      amount,
      referenceId,
      remainingAfter: Number((remaining - amount).toFixed(2)),
    };
  }

  async releasePayout(payoutId: string, referenceId?: string) {
    const payoutRepo = this.dataSource.getRepository(Payout);
    const payout = await payoutRepo.findOne({ where: { id: payoutId } });
    if (!payout) throw new NotFoundException('Payout not found');
    if (payout.status === PayoutStatus.PROCESSED) {
      throw new BadRequestException('Payout already released');
    }
    const cleanRef = (referenceId || '').trim();
    if (cleanRef.length < 4) {
      throw new BadRequestException('Valid UTR / Bank Reference ID (min 4 chars) is required.');
    }
    payout.status = PayoutStatus.PROCESSED;
    payout.processed_at = new Date();
    payout.reference_id = cleanRef;
    await payoutRepo.save(payout);
    return { released: true, id: payout.id, referenceId: payout.reference_id };
  }

  async listDisputes() {
    const fixtureRepo = this.dataSource.getRepository(Fixture);
    const fixtures = await fixtureRepo.find({
      relations: { category: { tournament: true } },
    });

    const items: Array<{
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
    }> = [];

    for (const f of fixtures) {
      const matches: GeneratedMatch[] = Array.isArray(f.bracket_data?.matches)
        ? f.bracket_data.matches
        : [];
      for (const m of matches) {
        if (m.issueReason || m.score?.startsWith('W/O')) {
          items.push({
            fixtureId: f.id,
            tournamentId: f.category?.tournament?.id || '',
            tournamentTitle: f.category?.tournament?.title || 'Tournament',
            category: f.category?.name || 'Category',
            matchId: m.id,
            matchNumber: m.matchNumber,
            round: m.round,
            team1: m.team1,
            team2: m.team2,
            score: m.score || '0-0',
            status: m.status,
            issueReason: m.issueReason || 'Walkover recorded — verify if contested',
            umpireName: m.assignedUmpireName || null,
            court: m.court || 'Court 1',
          });
        }
      }
    }

    return items;
  }

  async resolveDispute(
    tournamentId: string,
    matchId: string,
    body: { winner?: string; score?: string },
  ) {
    const fixtureRepo = this.dataSource.getRepository(Fixture);
    const fixtures = await fixtureRepo
      .createQueryBuilder('f')
      .innerJoinAndSelect('f.category', 'cat')
      .where('cat.tournament_id = :tid', { tid: tournamentId })
      .getMany();

    for (const f of fixtures) {
      const matches: GeneratedMatch[] = Array.isArray(f.bracket_data?.matches)
        ? f.bracket_data.matches
        : [];
      const idx = matches.findIndex((m) => m.id === matchId);
      if (idx >= 0) {
        const current = matches[idx];
        matches[idx] = {
          ...current,
          issueReason: undefined,
          ...(body.winner ? { winner: body.winner, status: 'COMPLETED' as const } : {}),
          ...(body.score ? { score: body.score } : {}),
        };
        f.bracket_data = { ...f.bracket_data, matches };
        await fixtureRepo.save(f);
        return { resolved: true, matchId };
      }
    }

    throw new NotFoundException('Match not found in tournament fixtures');
  }

  async listSlotRequests() {
    const tournaments = await this.dataSource.getRepository(Tournament).find({
      relations: { host: true },
      order: { created_at: 'DESC' },
    });

    const requests: Array<{
      id: string;
      tournamentId: string;
      tournamentTitle: string;
      hostName: string;
      categoryId: string;
      categoryName: string;
      slotUnit: 'TEAM' | 'PLAYER';
      currentMaxSlots: number;
      requestedMaxSlots: number;
      reason: string;
      status: 'PENDING' | 'APPROVED' | 'REJECTED';
      requestedAt: string;
      bossNote?: string;
    }> = [];

    for (const t of tournaments) {
      const list = Array.isArray(t.prize_breakdown?.slotRequests)
        ? t.prize_breakdown.slotRequests
        : [];
      for (const req of list) {
        requests.push({
          ...req,
          tournamentId: t.id,
          tournamentTitle: t.title,
          hostName: t.host?.name || 'Host',
        });
      }
    }

    return requests;
  }

  async decideSlotRequest(
    tournamentId: string,
    requestId: string,
    body: { action: 'APPROVE' | 'REJECT'; note?: string },
  ) {
    const tournamentRepo = this.dataSource.getRepository(Tournament);
    const categoryRepo = this.dataSource.getRepository(TournamentCategory);

    const tournament = await tournamentRepo.findOne({ where: { id: tournamentId } });
    if (!tournament) throw new NotFoundException('Tournament not found');

    const list = Array.isArray(tournament.prize_breakdown?.slotRequests)
      ? [...tournament.prize_breakdown.slotRequests]
      : [];
    const idx = list.findIndex((r) => r.id === requestId);
    if (idx < 0) throw new NotFoundException('Slot request not found');

    const req = list[idx];
    if (req.status !== 'PENDING') {
      throw new BadRequestException(`Slot request already ${req.status.toLowerCase()}.`);
    }

    if (body.action === 'APPROVE') {
      const cat = await categoryRepo.findOne({
        where: { id: req.categoryId, tournament_id: tournament.id },
      });
      if (!cat) throw new NotFoundException('Division not found');
      cat.max_slots = req.requestedMaxSlots;
      await categoryRepo.save(cat);
    }

    list[idx] = {
      ...req,
      status: body.action === 'APPROVE' ? 'APPROVED' : 'REJECTED',
      resolvedAt: new Date().toISOString(),
      bossNote: body.note?.trim() || undefined,
    };

    tournament.prize_breakdown = {
      ...(tournament.prize_breakdown || {}),
      slotRequests: list,
    };
    await tournamentRepo.save(tournament);

    this.notifications.notifyUser(tournament.host_id, {
      type: 'SLOT_EXPANSION_DECIDED',
      title:
        body.action === 'APPROVE'
          ? 'Slot Expansion Approved'
          : 'Slot Expansion Declined',
      message: `${req.categoryName} in "${tournament.title}" (${req.currentMaxSlots} → ${req.requestedMaxSlots}) was ${body.action === 'APPROVE' ? 'approved' : 'declined'} by Boss.`,
      href: `/host/tournaments/${tournament.id}/entries`,
      tournamentId: tournament.id,
    });

    return {
      decided: true,
      status: list[idx].status,
      requestedMaxSlots: req.requestedMaxSlots,
    };
  }

  async getGrowthAndHappinessAnalytics(days = 14, months = 6) {
    await this.feedbackService.ensureSeededFeedback();

    const userRepo = this.dataSource.getRepository(User);
    const regRepo = this.dataSource.getRepository(Registration);
    const paymentRepo = this.dataSource.getRepository(Payment);
    const feedbackRepo = this.dataSource.getRepository(Feedback);

    const [users, registrations, payments, feedbacks] = await Promise.all([
      userRepo.find(),
      regRepo.find(),
      paymentRepo.find({ where: { status: PaymentStatus.SUCCESS } }),
      feedbackRepo.find(),
    ]);

    const now = new Date();
    const dayMs = 86_400_000;
    const toDayKey = (d: Date) => d.toISOString().slice(0, 10);
    const toMonthKey = (d: Date) => d.toISOString().slice(0, 7);

    // Day-wise buckets
    const dayBuckets: Array<{
      date: string;
      label: string;
      newUsers: number;
      activeUsers: number;
      happyCount: number;
      feedbackCount: number;
    }> = [];

    for (let i = days - 1; i >= 0; i -= 1) {
      const d = new Date(now.getTime() - i * dayMs);
      const key = toDayKey(d);
      const activeSet = new Set<string>();

      let newUsers = 0;
      for (const u of users) {
        if (toDayKey(new Date(u.created_at)) === key) {
          newUsers += 1;
          activeSet.add(u.id);
        } else if (toDayKey(new Date(u.updated_at)) === key) {
          activeSet.add(u.id);
        }
      }
      for (const r of registrations) {
        if (toDayKey(new Date(r.created_at)) === key) {
          activeSet.add(r.player_id);
        }
      }

      const dayFb = feedbacks.filter((f) => toDayKey(new Date(f.created_at)) === key);
      for (const f of dayFb) {
        if (f.user_id) activeSet.add(f.user_id);
      }

      dayBuckets.push({
        date: key,
        label: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        newUsers,
        activeUsers: activeSet.size,
        happyCount: dayFb.filter((f) => f.sentiment === FeedbackSentiment.HAPPY).length,
        feedbackCount: dayFb.length,
      });
    }

    // Month-wise buckets
    const monthBuckets: Array<{
      monthKey: string;
      label: string;
      newUsers: number;
      activeUsers: number;
      happyCount: number;
      feedbackCount: number;
      happyRatePct: number;
      revenue: number;
    }> = [];

    for (let i = months - 1; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const activeSet = new Set<string>();

      let newUsers = 0;
      for (const u of users) {
        if (toMonthKey(new Date(u.created_at)) === key) {
          newUsers += 1;
          activeSet.add(u.id);
        } else if (toMonthKey(new Date(u.updated_at)) === key) {
          activeSet.add(u.id);
        }
      }
      for (const r of registrations) {
        if (toMonthKey(new Date(r.created_at)) === key) {
          activeSet.add(r.player_id);
        }
      }

      const monthFb = feedbacks.filter((f) => toMonthKey(new Date(f.created_at)) === key);
      for (const f of monthFb) {
        if (f.user_id) activeSet.add(f.user_id);
      }
      const happyCount = monthFb.filter((f) => f.sentiment === FeedbackSentiment.HAPPY).length;
      const revenue = payments
        .filter((p) => toMonthKey(new Date(p.created_at)) === key)
        .reduce((sum, p) => sum + Number(p.amount || 0), 0);

      monthBuckets.push({
        monthKey: key,
        label: d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
        newUsers,
        activeUsers: activeSet.size,
        happyCount,
        feedbackCount: monthFb.length,
        happyRatePct: monthFb.length > 0 ? Math.round((happyCount / monthFb.length) * 100) : 0,
        revenue,
      });
    }

    const thirtyDaysAgo = now.getTime() - 30 * dayMs;
    const newUsers30d = users.filter((u) => new Date(u.created_at).getTime() >= thirtyDaysAgo).length;
    const active30dSet = new Set<string>();
    for (const u of users) {
      if (new Date(u.updated_at).getTime() >= thirtyDaysAgo) active30dSet.add(u.id);
    }
    for (const r of registrations) {
      if (new Date(r.created_at).getTime() >= thirtyDaysAgo) active30dSet.add(r.player_id);
    }
    for (const f of feedbacks) {
      if (f.user_id && new Date(f.created_at).getTime() >= thirtyDaysAgo) active30dSet.add(f.user_id);
    }

    const happyUsersCount = feedbacks.filter((f) => f.sentiment === FeedbackSentiment.HAPPY).length;
    const neutralUsersCount = feedbacks.filter((f) => f.sentiment === FeedbackSentiment.NEUTRAL).length;
    const unhappyUsersCount = feedbacks.filter((f) => f.sentiment === FeedbackSentiment.UNHAPPY).length;
    const totalFeedback = feedbacks.length;
    const avgRating =
      totalFeedback > 0
        ? Number((feedbacks.reduce((s, f) => s + f.rating, 0) / totalFeedback).toFixed(1))
        : 0;
    const happyRatePct =
      totalFeedback > 0 ? Math.round((happyUsersCount / totalFeedback) * 100) : 0;
    const openProblemsCount = feedbacks.filter(
      (f) => f.boss_status === FeedbackBossStatus.OPEN && f.problem_category !== FeedbackProblemCategory.PRAISE_NONE,
    ).length;

    return {
      summary: {
        totalUsers: users.length,
        newUsers30d,
        activeUsers30d: active30dSet.size,
        happyRatePct,
        avgRating,
        totalFeedback,
        happyUsersCount,
        neutralUsersCount,
        unhappyUsersCount,
        openProblemsCount,
      },
      daily: dayBuckets,
      monthly: monthBuckets,
    };
  }

  async listCategorizedFeedback(filters: {
    role?: FeedbackRoleSource | 'ALL';
    sentiment?: FeedbackSentiment | 'ALL';
    category?: FeedbackProblemCategory | 'ALL';
    tournamentId?: string;
  }) {
    await this.feedbackService.ensureSeededFeedback();

    const feedbackRepo = this.dataSource.getRepository(Feedback);
    const all = await feedbackRepo.find({
      relations: {
        user: { city: true },
        tournament: { host: true, city: true },
      },
      order: { created_at: 'DESC' },
    });

    const filtered = all.filter((f) => {
      if (filters.role && filters.role !== 'ALL' && f.role_source !== filters.role) return false;
      if (filters.sentiment && filters.sentiment !== 'ALL' && f.sentiment !== filters.sentiment) return false;
      if (filters.category && filters.category !== 'ALL' && f.problem_category !== filters.category) return false;
      if (filters.tournamentId && f.tournament_id !== filters.tournamentId) return false;
      return true;
    });

    // Problem category breakdown across all feedback
    const problemMap = new Map<string, { category: string; count: number; unhappyCount: number }>();
    for (const cat of Object.values(FeedbackProblemCategory)) {
      problemMap.set(cat, { category: cat, count: 0, unhappyCount: 0 });
    }
    for (const f of all) {
      const entry = problemMap.get(f.problem_category);
      if (entry) {
        entry.count += 1;
        if (f.sentiment === FeedbackSentiment.UNHAPPY) entry.unhappyCount += 1;
      }
    }

    // Tournament + Host Scorecard
    const tourMap = new Map<
      string,
      {
        tournamentId: string;
        tournamentTitle: string;
        city: string;
        hostId: string;
        hostName: string;
        playerRatings: number[];
        hostRatings: number[];
        happyCount: number;
        totalCount: number;
        problems: Record<string, number>;
      }
    >();

    for (const f of all) {
      if (!f.tournament_id || !f.tournament) continue;
      let row = tourMap.get(f.tournament_id);
      if (!row) {
        row = {
          tournamentId: f.tournament_id,
          tournamentTitle: f.tournament.title,
          city: f.tournament.city?.name || 'Bengaluru',
          hostId: f.tournament.host_id,
          hostName: f.tournament.host?.name || 'Host',
          playerRatings: [],
          hostRatings: [],
          happyCount: 0,
          totalCount: 0,
          problems: {},
        };
        tourMap.set(f.tournament_id, row);
      }
      row.totalCount += 1;
      if (f.sentiment === FeedbackSentiment.HAPPY) row.happyCount += 1;
      if (f.role_source === FeedbackRoleSource.PLAYER) {
        row.playerRatings.push(f.rating);
      } else {
        row.hostRatings.push(f.rating);
      }
      if (f.problem_category !== FeedbackProblemCategory.PRAISE_NONE) {
        row.problems[f.problem_category] = (row.problems[f.problem_category] || 0) + 1;
      }
    }

    const tournamentScorecards = Array.from(tourMap.values()).map((r) => {
      const topProblem =
        Object.entries(r.problems).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
      return {
        tournamentId: r.tournamentId,
        tournamentTitle: r.tournamentTitle,
        city: r.city,
        hostId: r.hostId,
        hostName: r.hostName,
        playerCount: r.playerRatings.length,
        playerAvgRating:
          r.playerRatings.length > 0
            ? Number((r.playerRatings.reduce((a, b) => a + b, 0) / r.playerRatings.length).toFixed(1))
            : null,
        hostCount: r.hostRatings.length,
        hostAvgRating:
          r.hostRatings.length > 0
            ? Number((r.hostRatings.reduce((a, b) => a + b, 0) / r.hostRatings.length).toFixed(1))
            : null,
        happyPct: r.totalCount > 0 ? Math.round((r.happyCount / r.totalCount) * 100) : 0,
        totalCount: r.totalCount,
        topProblem,
      };
    });

    const playerItems = all.filter((f) => f.role_source === FeedbackRoleSource.PLAYER);
    const hostItems = all.filter((f) => f.role_source === FeedbackRoleSource.HOST);

    return {
      items: filtered.map((f) => ({
        id: f.id,
        userId: f.user_id,
        userName: f.user?.name || 'Anonymous User',
        userEmail: f.user?.email || '',
        userAvatar: f.user?.avatar_url || null,
        userCity: f.user?.city?.name || null,
        userState: f.user?.city?.state || null,
        tournamentId: f.tournament_id,
        tournamentTitle: f.tournament?.title || null,
        hostId: f.tournament?.host_id || null,
        hostName: f.tournament?.host?.name || null,
        roleSource: f.role_source,
        scope: f.scope,
        rating: f.rating,
        sentiment: f.sentiment,
        problemCategory: f.problem_category,
        tags: f.tags ?? [],
        comment: f.comment,
        bossStatus: f.boss_status,
        bossNote: f.boss_note,
        createdAt: f.created_at,
      })),
      problemBreakdown: Array.from(problemMap.values()).sort((a, b) => b.count - a.count),
      tournamentScorecards,
      roleSplit: {
        playerCount: playerItems.length,
        playerHappyPct:
          playerItems.length > 0
            ? Math.round(
                (playerItems.filter((f) => f.sentiment === FeedbackSentiment.HAPPY).length /
                  playerItems.length) *
                  100,
              )
            : 0,
        playerAvgRating:
          playerItems.length > 0
            ? Number(
                (playerItems.reduce((s, f) => s + f.rating, 0) / playerItems.length).toFixed(1),
              )
            : 0,
        hostCount: hostItems.length,
        hostHappyPct:
          hostItems.length > 0
            ? Math.round(
                (hostItems.filter((f) => f.sentiment === FeedbackSentiment.HAPPY).length /
                  hostItems.length) *
                  100,
              )
            : 0,
        hostAvgRating:
          hostItems.length > 0
            ? Number(
                (hostItems.reduce((s, f) => s + f.rating, 0) / hostItems.length).toFixed(1),
              )
            : 0,
      },
    };
  }

  async updateFeedbackStatus(
    feedbackId: string,
    body: { bossStatus?: FeedbackBossStatus; bossNote?: string },
  ) {
    const repo = this.dataSource.getRepository(Feedback);
    const fb = await repo.findOne({ where: { id: feedbackId } });
    if (!fb) throw new NotFoundException('Feedback not found');

    if (body.bossStatus) fb.boss_status = body.bossStatus;
    if (body.bossNote !== undefined) fb.boss_note = body.bossNote.trim() || null;

    await repo.save(fb);
    return {
      updated: true,
      id: fb.id,
      bossStatus: fb.boss_status,
      bossNote: fb.boss_note,
    };
  }

  async getWalletsOverview() {
    return this.walletService.getBossWalletOverview();
  }

  async adjustPlayerWallet(
    userId: string,
    body: { action: 'CREDIT' | 'DEBIT'; amount: number; reason: string },
  ) {
    const reason = (body.reason || '').trim() || 'Boss Wallet Adjustment';
    if (body.action === 'CREDIT') {
      const res = await this.walletService.creditWallet(
        userId,
        body.amount,
        WalletTxType.BOSS_CREDIT,
        reason,
        `BOSS-${Date.now().toString(36).toUpperCase()}`,
      );
      this.notifications.notifyUser(userId, {
        type: 'PARTNER_SPLIT_REFUNDED',
        title: 'Gelavu Wallet Credited',
        message: `₹${Math.round(body.amount).toLocaleString('en-IN')} added to your Gelavu Wallet (${reason}).`,
        href: '/profile',
      });
      return res;
    }

    return this.walletService.debitWallet(
      userId,
      body.amount,
      WalletTxType.BOSS_DEBIT,
      reason,
      `BOSS-${Date.now().toString(36).toUpperCase()}`,
    );
  }
}
