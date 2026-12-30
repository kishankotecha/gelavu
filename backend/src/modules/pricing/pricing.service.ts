import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PlayerPriceException } from '../../database/entities/player-price-exception.entity';
import { PricingOffer } from '../../database/entities/pricing-offer.entity';
import { PricingSettings } from '../../database/entities/pricing-settings.entity';
import { Registration, RegistrationStatus } from '../../database/entities/registration.entity';
import { Tournament } from '../../database/entities/tournament.entity';
import { TournamentCategory } from '../../database/entities/tournament-category.entity';
import { User } from '../../database/entities/user.entity';
import {
  applyException,
  applyPlanDiscount,
  clampMoney,
  defaultPlatformFee,
  HOST_PLAN_DISCOUNTS,
  HOST_PLAN_PRODUCTS,
  isOfferLive,
  PriceQuote,
} from './pricing.engine';
import { PricingOfferProduct } from '../../database/entities/pricing-offer.entity';

@Injectable()
export class PricingService {
  constructor(
    @InjectRepository(PricingSettings)
    private readonly settingsRepo: Repository<PricingSettings>,
    @InjectRepository(PricingOffer)
    private readonly offerRepo: Repository<PricingOffer>,
    @InjectRepository(PlayerPriceException)
    private readonly exceptionRepo: Repository<PlayerPriceException>,
    @InjectRepository(Tournament)
    private readonly tournamentRepo: Repository<Tournament>,
    @InjectRepository(TournamentCategory)
    private readonly categoryRepo: Repository<TournamentCategory>,
    @InjectRepository(Registration)
    private readonly registrationRepo: Repository<Registration>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async getSettings() {
    let settings = await this.settingsRepo.findOne({ where: { code: 'DEFAULT' } });
    if (!settings) {
      settings = await this.settingsRepo.save(this.settingsRepo.create({ code: 'DEFAULT' }));
    }
    return settings;
  }

  async updateSettings(body: Partial<PricingSettings>) {
    const settings = await this.getSettings();
    const numericKeys: Array<keyof PricingSettings> = [
      'band1_max_entry',
      'band1_fee',
      'band2_max_entry',
      'band2_fee',
      'band3_fee',
      'host_studio_fee',
      'private_room_pass',
      'featured_listing',
    ];
    for (const key of numericKeys) {
      if (body[key] !== undefined) {
        const value = Number(body[key]);
        if (!Number.isFinite(value) || value < 0) {
          throw new BadRequestException(`${String(key)} must be a non-negative number.`);
        }
        (settings as unknown as Record<string, number>)[key] = value;
      }
    }
    if (settings.band1_max_entry >= settings.band2_max_entry) {
      throw new BadRequestException('Band 1 max entry must be lower than Band 2 max entry.');
    }
    return this.settingsRepo.save(settings);
  }

  async expireStaleOffers() {
    const now = new Date();
    const live = await this.offerRepo.find({ where: { status: 'LIVE' } });
    const stale = live.filter((offer) => offer.ends_at < now);
    for (const offer of stale) {
      offer.status = 'EXPIRED';
    }
    if (stale.length) await this.offerRepo.save(stale);
    return stale.length;
  }

  async listOffers() {
    await this.expireStaleOffers();
    return this.offerRepo.find({ order: { created_at: 'DESC' } });
  }

  async createOffer(body: Partial<PricingOffer>) {
    if (!body.name?.trim() || !body.badge_label?.trim()) {
      throw new BadRequestException('Offer name and badge label are required.');
    }
    if (!body.starts_at || !body.ends_at) {
      throw new BadRequestException('Offer start and end times are required.');
    }
    const starts = new Date(body.starts_at);
    const ends = new Date(body.ends_at);
    if (!(starts < ends)) {
      throw new BadRequestException('Offer end must be after the start.');
    }
    const product = (body.product || 'HOST_STUDIO') as PricingOfferProduct;
    if (!HOST_PLAN_PRODUCTS.includes(product)) {
      throw new BadRequestException('Offers can discount only Gelavu host plans.');
    }
    const discountType = body.discount_type || 'FLAT';
    if (!HOST_PLAN_DISCOUNTS.includes(discountType as (typeof HOST_PLAN_DISCOUNTS)[number])) {
      throw new BadRequestException('Offer discount must be a flat rupee cut or a percent off a Gelavu plan.');
    }
    const platformOnly = product === 'HOST_STUDIO' || product === 'ALL_GELAVU_PLANS';
    const scope = platformOnly || body.scope === 'PLATFORM' ? 'PLATFORM' : 'TOURNAMENT';
    if (scope !== 'PLATFORM' && !body.tournament_id) {
      throw new BadRequestException('Tournament offers need a tournament.');
    }
    return this.offerRepo.save(
      this.offerRepo.create({
        name: body.name.trim(),
        badge_label: body.badge_label.trim(),
        badge_tone: body.badge_tone || 'CORAL',
        scope,
        tournament_id: scope === 'PLATFORM' ? null : body.tournament_id ?? null,
        product,
        discount_type: discountType as PricingOffer['discount_type'],
        discount_value: Number(body.discount_value ?? 0),
        starts_at: starts,
        ends_at: ends,
        status: body.status || 'DRAFT',
        internal_note: body.internal_note?.trim() || null,
      }),
    );
  }

  async updateOffer(id: string, body: Partial<PricingOffer>) {
    const offer = await this.offerRepo.findOne({ where: { id } });
    if (!offer) throw new NotFoundException('Offer not found');
    if (body.name !== undefined) offer.name = body.name.trim();
    if (body.badge_label !== undefined) offer.badge_label = body.badge_label.trim();
    if (body.badge_tone !== undefined) offer.badge_tone = body.badge_tone;
    if (body.scope !== undefined) offer.scope = body.scope;
    if (body.tournament_id !== undefined) offer.tournament_id = body.tournament_id;
    if (body.product !== undefined) {
      if (!HOST_PLAN_PRODUCTS.includes(body.product)) {
        throw new BadRequestException('Offers can discount only Gelavu host plans.');
      }
      offer.product = body.product;
    }
    if (body.discount_type !== undefined) {
      if (!HOST_PLAN_DISCOUNTS.includes(body.discount_type)) {
        throw new BadRequestException('Offer discount must be a flat rupee cut or a percent off a Gelavu plan.');
      }
      offer.discount_type = body.discount_type;
    }
    if (body.discount_value !== undefined) offer.discount_value = Number(body.discount_value);
    if (body.starts_at !== undefined) offer.starts_at = new Date(body.starts_at);
    if (body.ends_at !== undefined) offer.ends_at = new Date(body.ends_at);
    if (body.status !== undefined) offer.status = body.status;
    if (body.internal_note !== undefined) offer.internal_note = body.internal_note;
    if (!(offer.starts_at < offer.ends_at)) {
      throw new BadRequestException('Offer end must be after the start.');
    }
    return this.offerRepo.save(offer);
  }

  async listExceptions(tournamentId?: string) {
    return this.exceptionRepo.find({
      where: tournamentId ? { tournament_id: tournamentId } : {},
      order: { created_at: 'DESC' },
    });
  }

  async createException(body: Partial<PlayerPriceException>) {
    if (!body.tournament_id) throw new BadRequestException('Tournament is required.');
    if (!body.player_user_id && !body.player_email?.trim()) {
      throw new BadRequestException('Player user id or email is required.');
    }
    if (!body.reason?.trim()) {
      throw new BadRequestException('Internal reason is required.');
    }
    let playerUserId = body.player_user_id ?? null;
    if (!playerUserId && body.player_email) {
      const user = await this.userRepo.findOne({
        where: { email: body.player_email.trim().toLowerCase() },
      });
      playerUserId = user?.id ?? null;
    }
    return this.exceptionRepo.save(
      this.exceptionRepo.create({
        tournament_id: body.tournament_id,
        player_user_id: playerUserId,
        player_email: body.player_email?.trim().toLowerCase() || null,
        exception_type: body.exception_type || 'WAIVE_PLATFORM_FEE',
        amount: Number(body.amount ?? 0),
        reason: body.reason.trim(),
        expires_at: body.expires_at ? new Date(body.expires_at) : null,
        is_active: body.is_active !== false,
      }),
    );
  }

  async updateException(id: string, body: Partial<PlayerPriceException>) {
    const row = await this.exceptionRepo.findOne({ where: { id } });
    if (!row) throw new NotFoundException('Price exception not found');
    if (body.exception_type !== undefined) row.exception_type = body.exception_type;
    if (body.amount !== undefined) row.amount = Number(body.amount);
    if (body.reason !== undefined) row.reason = body.reason;
    if (body.expires_at !== undefined) {
      row.expires_at = body.expires_at ? new Date(body.expires_at) : null;
    }
    if (body.is_active !== undefined) row.is_active = body.is_active;
    return this.exceptionRepo.save(row);
  }

  async listTournamentPricing() {
    const tournaments = await this.tournamentRepo.find({
      relations: { categories: true },
      order: { created_at: 'DESC' },
      take: 80,
    });
    const settings = await this.getSettings();
    return tournaments.map((tournament) => {
      const minEntry = Math.min(
        ...(tournament.categories?.map((c) => Number(c.entry_fee) || 0) ?? [0]),
        999999,
      );
      const entry = Number.isFinite(minEntry) && minEntry < 999999 ? minEntry : 0;
      return {
        id: tournament.id,
        title: tournament.title,
        slug: tournament.slug,
        status: tournament.status,
        commercial_mode: tournament.commercial_mode,
        player_fee_override: tournament.player_fee_override,
        default_platform_fee: defaultPlatformFee(entry || 1200, settings),
        categories: (tournament.categories || []).map((category) => ({
          id: category.id,
          name: category.name,
          entry_fee: Number(category.entry_fee),
          platform_fee: Number(category.platform_fee || 0),
        })),
      };
    });
  }

  async updateTournamentPricing(
    tournamentId: string,
    body: {
      playerFeeOverride?: number | null;
      categories?: Array<{ id: string; entryFee: number }>;
    },
  ) {
    const tournament = await this.tournamentRepo.findOne({
      where: { id: tournamentId },
      relations: { categories: true },
    });
    if (!tournament) throw new NotFoundException('Tournament not found');
    if (body.playerFeeOverride === null) {
      tournament.player_fee_override = null;
    } else if (body.playerFeeOverride !== undefined) {
      const fee = Number(body.playerFeeOverride);
      if (!Number.isFinite(fee) || fee < 0) {
        throw new BadRequestException('Player fee override must be 0 or more.');
      }
      tournament.player_fee_override = fee;
    }
    await this.tournamentRepo.save(tournament);
    if (body.categories?.length) {
      for (const item of body.categories) {
        const category = tournament.categories.find((c) => c.id === item.id);
        if (!category) continue;
        const entry = Number(item.entryFee);
        if (!Number.isFinite(entry) || entry < 0) {
          throw new BadRequestException('Entry fee must be 0 or more.');
        }
        category.entry_fee = entry;
        await this.categoryRepo.save(category);
      }
    }
    return this.listTournamentPricing().then((rows) =>
      rows.find((row) => row.id === tournamentId),
    );
  }

  async quote(input: {
    tournamentId?: string;
    slug?: string;
    category?: string;
    playerUserId?: string;
    playerEmail?: string;
  }): Promise<PriceQuote> {
    await this.expireStaleOffers();
    const settings = await this.getSettings();
    const notes: string[] = [];
    const tournament = input.tournamentId
      ? await this.tournamentRepo.findOne({
          where: { id: input.tournamentId },
          relations: { categories: true },
        })
      : input.slug
        ? await this.tournamentRepo.findOne({
            where: { slug: input.slug },
            relations: { categories: true },
          })
        : null;
    if (!tournament) throw new NotFoundException('Tournament not found for pricing.');

    const category =
      tournament.categories?.find(
        (row) =>
          !input.category ||
          row.name.toLowerCase() === input.category.toLowerCase() ||
          row.name.toLowerCase().includes(input.category.toLowerCase()),
      ) || tournament.categories?.[0];
    let entryFee = Number(category?.entry_fee ?? 1200);
    let platformFee =
      tournament.player_fee_override != null
        ? Number(tournament.player_fee_override)
        : defaultPlatformFee(entryFee, settings);

    if (tournament.commercial_mode === 'PRIVATE_ROOM') {
      platformFee = 0;
      notes.push('Private Room: host collects entry offline. Gelavu player fee is ₹0.');
    }

    const now = new Date();
    notes.push('Player convenience fee stays full. Public offers discount only Gelavu host plans.');

    let exceptionApplied = false;
    const playerId = input.playerUserId;
    const email = input.playerEmail?.trim().toLowerCase();
    if (playerId || email) {
      const exceptions = await this.exceptionRepo.find({
        where: { tournament_id: tournament.id, is_active: true },
      });
      const match = exceptions.find((row) => {
        if (row.expires_at && row.expires_at < now) return false;
        return (
          (playerId && row.player_user_id === playerId) ||
          (email && row.player_email === email)
        );
      });
      if (match) {
        const applied = applyException(entryFee, platformFee, match);
        entryFee = applied.entryFee;
        platformFee = applied.platformFee;
        exceptionApplied = true;
        notes.push('Boss player exception applied.');
      }
    }

    let lockedPaidAmount: number | null = null;
    if (playerId) {
      const paid = await this.registrationRepo.findOne({
        where: {
          tournament_id: tournament.id,
          player_id: playerId,
          status: RegistrationStatus.CONFIRMED,
        },
      });
      if (paid) {
        lockedPaidAmount = Number(paid.total_amount);
        notes.push(
          'Player already has a confirmed registration. Paid amount stays locked unless Boss issues a wallet adjustment.',
        );
      }
    }

    const total = clampMoney(entryFee + platformFee);
    const baseTotal =
      Number(category?.entry_fee ?? 1200) +
      (tournament.commercial_mode === 'PRIVATE_ROOM'
        ? 0
        : tournament.player_fee_override != null
          ? Number(tournament.player_fee_override)
          : defaultPlatformFee(Number(category?.entry_fee ?? 1200), settings));

    return {
      entryFee: clampMoney(entryFee),
      platformFee: clampMoney(platformFee),
      discount: clampMoney(Math.max(0, baseTotal - total)),
      total,
      hostShare: clampMoney(entryFee),
      offer: null,
      exceptionApplied,
      lockedPaidAmount,
      notes,
    };
  }

  async hostPlanQuote(input: {
    product: PricingOfferProduct;
    tournamentId?: string;
  }) {
    await this.expireStaleOffers();
    const settings = await this.getSettings();
    const product = input.product;
    if (product === 'ALL_GELAVU_PLANS') {
      throw new BadRequestException('Quote a specific Gelavu plan.');
    }
    const listPrice =
      product === 'HOST_STUDIO'
        ? Number(settings.host_studio_fee)
        : product === 'PRIVATE_ROOM_PASS'
          ? Number(settings.private_room_pass)
          : Number(settings.featured_listing);
    const now = new Date();
    const offers = (await this.offerRepo.find()).filter((offer) => {
      if (!isOfferLive(offer, now)) return false;
      if (offer.product !== product && offer.product !== 'ALL_GELAVU_PLANS') return false;
      if (offer.scope === 'PLATFORM') return true;
      return Boolean(input.tournamentId && offer.tournament_id === input.tournamentId);
    });
    let bestOffer: PricingOffer | null = null;
    let payable = listPrice;
    for (const offer of offers) {
      const next = applyPlanDiscount(listPrice, offer.discount_type, Number(offer.discount_value));
      if (!bestOffer || next < payable) {
        bestOffer = offer;
        payable = next;
      }
    }
    return {
      product,
      listPrice,
      discount: clampMoney(Math.max(0, listPrice - payable)),
      payable,
      offer: bestOffer
        ? {
            id: bestOffer.id,
            name: bestOffer.name,
            badgeLabel: bestOffer.badge_label,
            badgeTone: bestOffer.badge_tone,
            startsAt: bestOffer.starts_at.toISOString(),
            endsAt: bestOffer.ends_at.toISOString(),
          }
        : null,
    };
  }

  async attachPublicOffers<T extends { id: string; sport?: { code?: string } }>(rows: T[]) {
    const now = new Date();
    const activeOffers = (await this.offerRepo.find({ order: { created_at: 'DESC' } })).filter(
      (offer) => isOfferLive(offer, now),
    );

    return rows.map((row) => {
      const categories = Array.isArray(
        (row as unknown as { categories?: Array<{ entry_fee?: number }> }).categories,
      )
        ? (row as unknown as { categories: Array<{ entry_fee?: number }> }).categories
        : [];
      const minEntry = categories.length
        ? Math.min(...categories.map((category) => Number(category.entry_fee) || 0))
        : 0;

      const sportCode = (row.sport?.code || 'BADMINTON').toUpperCase();
      const matchedOffer =
        activeOffers.find((o) => o.tournament_id === row.id) ??
        activeOffers.find((o) => (o.name || '').toUpperCase().includes(sportCode)) ??
        activeOffers.find((o) => o.scope === 'PLATFORM') ??
        null;

      return {
        ...row,
        min_entry_fee: minEntry,
        entry_fee: minEntry,
        public_offer: matchedOffer
          ? {
              name: matchedOffer.name,
              badgeLabel: matchedOffer.badge_label,
              discountType: matchedOffer.discount_type,
              discountValue: matchedOffer.discount_value,
            }
          : null,
      };
    });
  }

  async getCaseDesk() {
    await this.expireStaleOffers();
    const [offers, exceptions, tournaments] = await Promise.all([
      this.offerRepo.find({ order: { ends_at: 'ASC' } }),
      this.exceptionRepo.find({ where: { is_active: true } }),
      this.tournamentRepo.find({ take: 80 }),
    ]);
    const now = new Date();
    const liveOffers = offers.filter((offer) => isOfferLive(offer, now));
    const overlapping = tournaments
      .map((tournament) => ({
        tournamentId: tournament.id,
        title: tournament.title,
        liveCount: liveOffers.filter(
          (offer) =>
            offer.scope === 'PLATFORM' || offer.tournament_id === tournament.id,
        ).length,
      }))
      .filter((row) => row.liveCount > 1);

    return {
      playbook: [
        {
          case: 'Offer period ended',
          handling: 'Offer auto-expires. Host plan checkout returns to the full Gelavu list price.',
        },
        {
          case: 'Two live offers on one Gelavu plan',
          handling: 'The lowest payable host-plan price is applied. Player convenience fees stay unchanged.',
        },
        {
          case: 'Player convenience fee',
          handling: 'Public offers never cut the ₹39 / ₹59 / ₹79 player fee. That margin stays with Gelavu.',
        },
        {
          case: 'Player already paid',
          handling: 'Confirmed registrations keep the paid amount. Use wallet credit for goodwill.',
        },
        {
          case: 'Private Room checkout',
          handling: 'Player platform fee is ₹0. Host collects cash after the Room Pass. Room Pass offers can still apply.',
        },
        {
          case: 'Discount larger than plan price',
          handling: 'Host plan payable clamps at ₹0. Gelavu never creates a negative checkout.',
        },
        {
          case: 'Need to stop an offer immediately',
          handling: 'Pause the offer. Live host-plan quotes drop it on the next request.',
        },
        {
          case: 'Internal partner or academy deal',
          handling: 'Create a player exception with a private reason. Public pages stay unchanged.',
        },
      ],
      incidents: {
        expiredOffers: offers.filter((offer) => offer.status === 'EXPIRED').length,
        pausedOffers: offers.filter((offer) => offer.status === 'PAUSED').length,
        overlappingTournaments: overlapping,
        activeExceptions: exceptions.length,
        privateRooms: tournaments.filter((t) => t.commercial_mode === 'PRIVATE_ROOM').length,
      },
    };
  }
}
