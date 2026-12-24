import 'dotenv/config';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import AppDataSource from '../data-source';
import { City } from '../entities/city.entity';
import { Sport } from '../entities/sport.entity';
import { User, ActiveMode } from '../entities/user.entity';
import {
  DominantHand,
  PlayerProfile,
  PlayingLevel,
} from '../entities/player-profile.entity';
import { HostProfile, KycStatus } from '../entities/host-profile.entity';
import { Tournament, TournamentStatus } from '../entities/tournament.entity';
import {
  DrawMethod,
  FeeUnit,
  FixtureFormat,
  PartnerMode,
  TournamentCategory,
} from '../entities/tournament-category.entity';
import {
  PartnerInviteStatus,
  PaymentMode,
  Registration,
  RegistrationStatus,
} from '../entities/registration.entity';
import { Fixture } from '../entities/fixture.entity';
import { Court } from '../entities/court.entity';
import { CourtAccessToken } from '../entities/court-access-token.entity';
import {
  PartnerRequest,
  PartnerRequestStatus,
} from '../entities/partner-request.entity';
import {
  Payment,
  PaymentShare,
  PaymentStatus,
} from '../entities/payment.entity';
import { Payout, PayoutStatus } from '../entities/payout.entity';

async function runDemoSeed() {
  await AppDataSource.initialize();
  const cityRepo = AppDataSource.getRepository(City);
  const sportRepo = AppDataSource.getRepository(Sport);
  const userRepo = AppDataSource.getRepository(User);
  const playerRepo = AppDataSource.getRepository(PlayerProfile);
  const hostRepo = AppDataSource.getRepository(HostProfile);
  const tourRepo = AppDataSource.getRepository(Tournament);
  const catRepo = AppDataSource.getRepository(TournamentCategory);
  const regRepo = AppDataSource.getRepository(Registration);
  const fixtureRepo = AppDataSource.getRepository(Fixture);
  const courtRepo = AppDataSource.getRepository(Court);
  const tokenRepo = AppDataSource.getRepository(CourtAccessToken);
  const partnerReqRepo = AppDataSource.getRepository(PartnerRequest);

  let city = await cityRepo.findOne({ where: { slug: 'bengaluru' } });
  if (!city) {
    city = await cityRepo.save(
      cityRepo.create({ name: 'Bengaluru', slug: 'bengaluru', state: 'Karnataka', is_active: true }),
    );
  }
  let sport = await sportRepo.findOne({ where: { code: 'BADMINTON' } });
  if (!sport) {
    sport = await sportRepo.save(
      sportRepo.create({ name: 'Badminton', code: 'BADMINTON', is_active: true }),
    );
  }

  const pwHash = await bcrypt.hash('Demo@12345', 10);
  const upsertUser = async (
    email: string,
    name: string,
    roles: string[],
    active_mode: ActiveMode,
    profile?: {
      area: string;
      rating: number;
      matches_played: number;
      matches_won: number;
      playing_level: PlayingLevel;
      dominant_hand: DominantHand;
      play_style: string;
      is_verified: boolean;
    },
  ) => {
    let u = await userRepo.findOne({ where: { email } });
    if (!u) {
      u = await userRepo.save(
        userRepo.create({
          email,
          name,
          password_hash: pwHash,
          city_id: city.id,
          roles,
          active_mode,
          is_active: true,
        }),
      );
    } else {
      u.password_hash = pwHash;
      u.roles = Array.from(new Set([...(u.roles || []), ...roles]));
      u.active_mode = active_mode;
      u.is_active = true;
      u = await userRepo.save(u);
    }
    if (profile) {
      const existingP = await playerRepo.findOne({ where: { user_id: u.id } });
      if (!existingP) {
        await playerRepo.save(
          playerRepo.create({
            user_id: u.id,
            ...profile,
            reliability_score: 98,
            preferred_categories: ["Men's Doubles", 'Mixed Doubles'],
          }),
        );
      }
    }
    return u;
  };

  await upsertUser('admin@gelavu.com', 'Gelavu Boss', ['PLAYER', 'ADMIN'], ActiveMode.PLAY);
  const host = await upsertUser('host@gelavu.com', 'Apex Badminton Academy', ['PLAYER', 'HOST'], ActiveMode.HOST);
  if (!(await hostRepo.findOne({ where: { user_id: host.id } }))) {
    await hostRepo.save(
      hostRepo.create({
        user_id: host.id,
        organization_name: 'Apex Badminton Academy',
        contact_phone: '9876543210',
        city_id: city.id,
        kyc_status: KycStatus.VERIFIED,
        is_verified: true,
      }),
    );
  }

  const players = await Promise.all([
    upsertUser('arjun@gelavu.in', 'Arjun Rao', ['PLAYER'], ActiveMode.PLAY, {
      area: 'Indiranagar', rating: 1440, matches_played: 14, matches_won: 10,
      playing_level: PlayingLevel.INTERMEDIATE, dominant_hand: DominantHand.RIGHT, play_style: 'Aggressive smasher', is_verified: true,
    }),
    upsertUser('meera@gelavu.in', 'Meera Iyer', ['PLAYER'], ActiveMode.PLAY, {
      area: 'Indiranagar', rating: 1465, matches_played: 18, matches_won: 13,
      playing_level: PlayingLevel.INTERMEDIATE, dominant_hand: DominantHand.LEFT, play_style: 'Deceptive net control', is_verified: true,
    }),
    upsertUser('rohan@gelavu.in', 'Rohan Kapoor', ['PLAYER'], ActiveMode.PLAY, {
      area: 'Koramangala', rating: 1420, matches_played: 9, matches_won: 6,
      playing_level: PlayingLevel.INTERMEDIATE, dominant_hand: DominantHand.LEFT, play_style: 'Net control & defense', is_verified: true,
    }),
    upsertUser('karthik@gelavu.in', 'Karthik Nair', ['PLAYER'], ActiveMode.PLAY, {
      area: 'HSR Layout', rating: 1410, matches_played: 11, matches_won: 7,
      playing_level: PlayingLevel.INTERMEDIATE, dominant_hand: DominantHand.RIGHT, play_style: 'Backcourt power', is_verified: true,
    }),
    upsertUser('divya@gelavu.in', 'Divya Menon', ['PLAYER'], ActiveMode.PLAY, {
      area: 'Indiranagar', rating: 1450, matches_played: 12, matches_won: 8,
      playing_level: PlayingLevel.INTERMEDIATE, dominant_hand: DominantHand.RIGHT, play_style: 'All-round rally', is_verified: true,
    }),
    upsertUser('vikram@gelavu.in', 'Vikram Hegde', ['PLAYER'], ActiveMode.PLAY, {
      area: 'Jayanagar', rating: 1435, matches_played: 15, matches_won: 9,
      playing_level: PlayingLevel.INTERMEDIATE, dominant_hand: DominantHand.LEFT, play_style: 'Fast drives', is_verified: true,
    }),
    upsertUser('ananya@gelavu.in', 'Ananya Shetty', ['PLAYER'], ActiveMode.PLAY, {
      area: 'Koramangala', rating: 1395, matches_played: 7, matches_won: 4,
      playing_level: PlayingLevel.AMATEUR, dominant_hand: DominantHand.RIGHT, play_style: 'Net drops', is_verified: true,
    }),
    upsertUser('siddharth@gelavu.in', 'Siddharth Verma', ['PLAYER'], ActiveMode.PLAY, {
      area: 'HSR Layout', rating: 1475, matches_played: 20, matches_won: 15,
      playing_level: PlayingLevel.INTERMEDIATE, dominant_hand: DominantHand.RIGHT, play_style: 'Jump smasher', is_verified: true,
    }),
  ]);

  const [p1, p2, p3, p4, p5, p6, p7, p8] = players;

  let liveTour = await tourRepo.findOne({ where: { slug: 'bengaluru-grand-slam-2026' } });
  if (!liveTour) {
    liveTour = await tourRepo.save(
      tourRepo.create({
        slug: 'bengaluru-grand-slam-2026',
        host_id: host.id,
        sport_id: sport.id,
        city_id: city.id,
        title: 'Bengaluru Grand Slam 2026',
        series: 'Open / State Level',
        venue_name: 'Apex Arena, Indiranagar',
        address: '100 Feet Road, Indiranagar, Bengaluru',
        area: 'Indiranagar',
        latitude: 12.9784,
        longitude: 77.6408,
        starts_at: new Date(Date.now() + 7 * 86400_000),
        ends_at: new Date(Date.now() + 8 * 86400_000),
        registration_closes_at: new Date(Date.now() + 6 * 86400_000),
        prize_pool: 50000,
        status: TournamentStatus.REGISTRATION_OPEN,
        commercial_mode: 'PUBLIC_CIRCUIT',
      }),
    );
  }

  let pendingTour = await tourRepo.findOne({ where: { slug: 'weekend-corporate-smash-2026' } });
  if (!pendingTour) {
    pendingTour = await tourRepo.save(
      tourRepo.create({
        slug: 'weekend-corporate-smash-2026',
        host_id: host.id,
        sport_id: sport.id,
        city_id: city.id,
        title: 'Weekend Corporate Smash 2026',
        series: 'Intermediate+',
        venue_name: 'PlayZone Koramangala',
        address: '80 Feet Road, Koramangala, Bengaluru',
        area: 'Koramangala',
        latitude: 12.9352,
        longitude: 77.6245,
        starts_at: new Date(Date.now() + 14 * 86400_000),
        ends_at: new Date(Date.now() + 15 * 86400_000),
        registration_closes_at: new Date(Date.now() + 13 * 86400_000),
        prize_pool: 25000,
        status: TournamentStatus.DRAFT,
        commercial_mode: 'PRIVATE_ROOM',
        room_pass_paid: false,
      }),
    );
  }

  const ensureCat = async (tourId: string, name: string, filled: number) => {
    let c = await catRepo.findOne({ where: { tournament_id: tourId, name } });
    if (!c) {
      c = await catRepo.save(
        catRepo.create({
          tournament_id: tourId,
          name,
          category_type: 'DOUBLES',
          fixture_format: FixtureFormat.GROUPS_AND_KNOCKOUT,
          partner_mode: PartnerMode.BYOP,
          draw_method: DrawMethod.RANKED_SEEDING,
          entry_fee: 1200,
          fee_unit: FeeUnit.PER_TEAM,
          max_slots: 32,
          filled_slots: filled,
        }),
      );
    }
    return c;
  };

  const liveCat = await ensureCat(liveTour.id, "Men's Doubles (BYOP)", 4);
  const pendingCat = await ensureCat(pendingTour.id, "Men's Doubles (BYOP)", 2);

  const ensureReg = async (tourId: string, catId: string, a: User, b: User) => {
    if (!(await regRepo.findOne({ where: { category_id: catId, player_id: a.id } }))) {
      await regRepo.save(
        regRepo.create({
          tournament_id: tourId,
          category_id: catId,
          player_id: a.id,
          partner_id: b.id,
          partner_name: b.name,
          payment_mode: PaymentMode.SPLIT,
          partner_invite_status: PartnerInviteStatus.ACCEPTED,
          status: RegistrationStatus.CONFIRMED,
          total_amount: 1200,
        }),
      );
    }
  };

  await ensureReg(liveTour.id, liveCat.id, p1, p2);
  await ensureReg(liveTour.id, liveCat.id, p3, p4);
  await ensureReg(liveTour.id, liveCat.id, p5, p6);
  await ensureReg(liveTour.id, liveCat.id, p7, p8);

  await ensureReg(pendingTour.id, pendingCat.id, p1, p3);
  await ensureReg(pendingTour.id, pendingCat.id, p2, p4);

  // Courts 1-4 + QR tokens
  if ((await courtRepo.count({ where: { tournament_id: liveTour.id } })) === 0) {
    for (let i = 1; i <= 4; i++) {
      const c = await courtRepo.save(
        courtRepo.create({
          tournament_id: liveTour.id,
          court_number: `Court ${i}`,
          surface_type: 'BWF Synthetic',
          status: i === 2 ? 'IN_PROGRESS' : 'IDLE',
        }),
      );
      await tokenRepo.save(
        tokenRepo.create({
          court_id: c.id,
          token_hash: randomBytes(16).toString('hex'),
          short_code: `CRT-${i}${randomBytes(2).toString('hex').toUpperCase()}`,
          expires_at: new Date(Date.now() + 24 * 3600_000),
        }),
      );
    }
  }

  // Fixtures with Pool A (15x3) + Semi-Finals & Final (21x3) + realistic pointHistory
  const bracketPayload = {
    roundRules: {
      'Pool A': { pointsPerSet: 15, bestOfSets: 3 },
      'Semi-Finals': { pointsPerSet: 21, bestOfSets: 3 },
      Final: { pointsPerSet: 21, bestOfSets: 3 },
    },
    pools: [
      {
        name: 'Pool A',
        teams: [
          { id: 't1', name: `${p1.name} & ${p2.name}`, seed: 1 },
          { id: 't2', name: `${p3.name} & ${p4.name}`, seed: 2 },
          { id: 't3', name: `${p5.name} & ${p6.name}`, seed: 3 },
          { id: 't4', name: `${p7.name} & ${p8.name}`, seed: 4 },
        ],
      },
    ],
    matches: [
      {
        id: 'm-demo-1',
        round: 'Pool A',
        poolName: 'Pool A',
        matchNumber: 1,
        team1: `${p1.name} & ${p2.name}`,
        team2: `${p3.name} & ${p4.name}`,
        score: '15-12',
        court: 'Court 1',
        time: '09:30 AM',
        status: 'COMPLETED',
        winner: `${p1.name} & ${p2.name}`,
        pointsPerSet: 15,
        bestOfSets: 3,
        t1Score: 15,
        t2Score: 12,
        pointHistory: [
          { t1: 0, t2: 0, server: 1 }, { t1: 1, t2: 0, server: 1 }, { t1: 1, t2: 1, server: 2 },
          { t1: 2, t2: 1, server: 1 }, { t1: 3, t2: 1, server: 1 }, { t1: 3, t2: 2, server: 2 },
          { t1: 4, t2: 2, server: 1 }, { t1: 5, t2: 3, server: 1 }, { t1: 7, t2: 5, server: 2 },
          { t1: 10, t2: 8, server: 1 }, { t1: 12, t2: 10, server: 1 }, { t1: 14, t2: 12, server: 1 },
        ],
      },
      {
        id: 'm-demo-2',
        round: 'Pool A',
        poolName: 'Pool A',
        matchNumber: 2,
        team1: `${p5.name} & ${p6.name}`,
        team2: `${p7.name} & ${p8.name}`,
        score: '15-11',
        court: 'Court 2',
        time: '10:00 AM',
        status: 'LIVE',
        pointsPerSet: 15,
        bestOfSets: 3,
        t1Score: 11,
        t2Score: 9,
        pointHistory: [
          { t1: 0, t2: 0, server: 1 }, { t1: 1, t2: 0, server: 1 }, { t1: 2, t2: 1, server: 2 },
          { t1: 5, t2: 4, server: 1 }, { t1: 8, t2: 7, server: 2 }, { t1: 10, t2: 9, server: 1 },
        ],
      },
      {
        id: 'm-demo-3',
        round: 'Semi-Finals',
        matchNumber: 3,
        team1: `${p1.name} & ${p2.name}`,
        team2: `${p5.name} & ${p6.name}`,
        score: '',
        court: 'Court 1',
        time: '02:00 PM',
        status: 'UPCOMING',
        pointsPerSet: 21,
        bestOfSets: 3,
      },
      {
        id: 'm-demo-4',
        round: 'Final',
        matchNumber: 4,
        team1: 'Winner SF 1',
        team2: 'Winner SF 2',
        score: '',
        court: 'Court 1',
        time: '04:30 PM',
        status: 'UPCOMING',
        pointsPerSet: 21,
        bestOfSets: 3,
      },
    ],
  };

  const existingFix = await fixtureRepo.findOne({ where: { category_id: liveCat.id } });
  if (existingFix) {
    existingFix.bracket_data = bracketPayload as never;
    await fixtureRepo.save(existingFix);
  } else {
    await fixtureRepo.save(
      fixtureRepo.create({ category_id: liveCat.id, is_locked: true, bracket_data: bracketPayload as never }),
    );
  }

  // Incoming Partner Finder Challenge for Arjun (so Lobby tab has live challenge!)
  if (!(await partnerReqRepo.findOne({ where: { recipient_id: p1.id, status: PartnerRequestStatus.PENDING } }))) {
    await partnerReqRepo.save(
      partnerReqRepo.create({
        sender_id: p3.id,
        recipient_id: p1.id,
        tournament_id: pendingTour.id,
        category: "Men's Doubles",
        court_role: 'FRONT_NET',
        compatibility_score: 94,
        ai_reason: 'Same city • Verified ELO Δ20 • Left + Right hand court coverage • Smasher + Net control synergy',
        status: PartnerRequestStatus.PENDING,
        split_status: 'NONE',
        entry_fee_total: 1200,
        expires_at: new Date(Date.now() + 15 * 60_000),
      }),
    );
  }

  // Second Host (PENDING KYC) so Boss Host Verification has live pending + verified hosts
  const mysoreHost = await upsertUser(
    'mysorehost@gelavu.com',
    'Mysore Shuttle Club',
    ['PLAYER', 'HOST'],
    ActiveMode.HOST,
  );
  if (!(await hostRepo.findOne({ where: { user_id: mysoreHost.id } }))) {
    await hostRepo.save(
      hostRepo.create({
        user_id: mysoreHost.id,
        organization_name: 'Mysore Shuttle Club',
        contact_phone: '9845012345',
        city_id: city.id,
        pan_number: 'ABCDE1234F',
        bank_ifsc: 'HDFC0001234',
        bank_beneficiary_name: 'Mysore Shuttle Club Trust',
        kyc_status: KycStatus.PENDING,
        is_verified: false,
      }),
    );
  }

  // Seed Razorpay Payments for every confirmed registration + 1 partial Payout settlement
  const paymentRepo = AppDataSource.getRepository(Payment);
  const payoutRepo = AppDataSource.getRepository(Payout);
  const allRegs = await regRepo.find({
    where: { status: RegistrationStatus.CONFIRMED },
    relations: { player: true },
  });

  for (let i = 0; i < allRegs.length; i++) {
    const r = allRegs[i];
    const existingPay = await paymentRepo.findOne({ where: { registration_id: r.id } });
    if (!existingPay) {
      const amount = Number(r.total_amount || 1200);
      const platformFee = Math.round(amount * 0.05);
      const hostShare = amount - platformFee;
      await paymentRepo.save(
        paymentRepo.create({
          registration_id: r.id,
          payer_user_id: r.player_id,
          gateway: 'RAZORPAY',
          order_id: `order_demo_${r.id.slice(0, 8)}_${i}`,
          payment_id: `pay_demo_${r.id.slice(0, 8)}_${i}`,
          payment_share: PaymentShare.FULL,
          amount,
          currency: 'INR',
          platform_fee: platformFee,
          host_share: hostShare,
          status: PaymentStatus.SUCCESS,
        }),
      );
    }
  }

  const existingPayout = await payoutRepo.findOne({ where: { tournament_id: liveTour.id } });
  if (!existingPayout) {
    await payoutRepo.save(
      payoutRepo.create({
        host_id: host.id,
        tournament_id: liveTour.id,
        gross_amount: 2400,
        platform_fee_total: 120,
        refunds_total: 0,
        net_amount: 2280,
        reference_id: 'UTR2026121801',
        status: PayoutStatus.PROCESSED,
        processed_at: new Date(),
      }),
    );
  }

  // Seed 1 pending Host Slot Expansion Request on liveTour
  const existingSlots = Array.isArray(liveTour.prize_breakdown?.slotRequests)
    ? liveTour.prize_breakdown.slotRequests
    : [];
  if (existingSlots.length === 0) {
    liveTour.prize_breakdown = {
      ...(liveTour.prize_breakdown || {}),
      slotRequests: [
        {
          id: 'sr-demo-1',
          categoryId: liveCat.id,
          categoryName: liveCat.name,
          slotUnit: 'TEAM',
          currentMaxSlots: liveCat.max_slots,
          requestedMaxSlots: liveCat.max_slots + 8,
          reason: 'High weekend demand — extra courts booked for Sunday',
          status: 'PENDING',
          requestedAt: new Date().toISOString(),
        },
      ],
    };
    await tourRepo.save(liveTour);
  }

  console.log('Full Demo Seed completed!');
  await AppDataSource.destroy();
}

runDemoSeed().catch((err) => {
  console.error(err);
  process.exit(1);
});
