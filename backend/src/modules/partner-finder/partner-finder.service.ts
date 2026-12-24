import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Not, Repository } from 'typeorm';
import { repoOf, runInTransaction } from '../../common/database';
import {
  CourtRole,
  PartnerRequest,
  PartnerRequestStatus,
} from '../../database/entities/partner-request.entity';
import { PlayerProfile } from '../../database/entities/player-profile.entity';
import { Tournament } from '../../database/entities/tournament.entity';
import { TournamentCategory } from '../../database/entities/tournament-category.entity';
import { User } from '../../database/entities/user.entity';
import { LlmService } from '../ai/llm.service';
import { snapshotFromProfile } from '../ratings/skill-rating.helpers';
import { NotificationsService } from '../notifications/notifications.service';
import { WalletService } from '../wallet/wallet.service';
import { WalletTxType } from '../../database/entities/wallet-transaction.entity';
import {
  evaluateCompatibility,
  getVerifiedSkillState,
} from './partner-matcher.helper';
import { lockDuoRegistrationWith } from './partner-registration.helper';

const HOLD_MINUTES = 15;

@Injectable()
export class PartnerFinderService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(PartnerRequest)
    private readonly reqRepo: Repository<PartnerRequest>,
    @InjectRepository(Tournament)
    private readonly tournamentRepo: Repository<Tournament>,
    @InjectRepository(TournamentCategory)
    private readonly categoryRepo: Repository<TournamentCategory>,
    private readonly dataSource: DataSource,
    private readonly notifications: NotificationsService,
    private readonly walletService: WalletService,
    private readonly llm: LlmService,
  ) {}

  async findCompatiblePartners(
    userId: string,
    query: { tournamentId?: string; category?: string },
  ) {
    const me = await this.userRepo.findOne({
      where: { id: userId },
      relations: { player_profile: true, city: true },
    });
    if (!me) throw new NotFoundException('Player account not found');

    const mySkill = getVerifiedSkillState(me.player_profile);
    const candidates = await this.userRepo.find({
      where: {
        id: Not(userId),
        is_active: true,
        ...(me.city_id ? { city_id: me.city_id } : {}),
      },
      relations: { player_profile: true, city: true },
      take: 60,
    });

    const sentRequests = await this.reqRepo.find({
      where: { sender_id: userId, status: PartnerRequestStatus.PENDING },
    });
    const pendingToMap = new Map(sentRequests.map((r) => [r.recipient_id, r.id]));

    const matches = candidates
      .filter((u) => u.roles.includes('PLAYER') && u.player_profile)
      .map((u) => {
        const evalRes = evaluateCompatibility(me, u, query.category);
        if (!evalRes.compatible) return null;
        const skill = getVerifiedSkillState(u.player_profile);
        const genuine = snapshotFromProfile(u.player_profile);
        return {
          id: u.id,
          name: u.name,
          avatarUrl: u.avatar_url,
          cityName: u.city?.name || 'Bengaluru',
          area: u.player_profile?.area || null,
          dominantHand: u.player_profile?.dominant_hand || 'RIGHT',
          playStyle: u.player_profile?.play_style || null,
          preferredCategories: u.player_profile?.preferred_categories || [],
          reliabilityScore: Number(u.player_profile?.reliability_score ?? 100),
          rating: skill.rating,
          matchesPlayed: skill.matchesPlayed,
          verifiedTier: skill.verifiedTier,
          isRatingVerified: skill.isRatingVerified,
          hostSkillAvg: genuine.hostAvg,
          hostSkillCount: genuine.hostCount,
          genuineSkillLabel: genuine.label,
          genuineSkillSource: genuine.source,
          compatibilityScore: evalRes.score,
          aiReasons: evalRes.reasons,
          pendingRequestId: pendingToMap.get(u.id) || null,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => b.compatibilityScore - a.compatibilityScore);

    const llmEnabled = this.llm.isConfigured();
    if (llmEnabled && matches.length > 0) {
      await this.enrichMatchReasonsWithLlm(me.name, matches);
    }

    return {
      mySkill: {
        ...mySkill,
        genuine: snapshotFromProfile(me.player_profile),
      },
      myCity: me.city?.name || null,
      myArea: me.player_profile?.area || null,
      tournamentId: query.tournamentId || null,
      category: query.category || "Men's Doubles",
      matchingMode: llmEnabled ? 'RULES_PLUS_LLM' : 'SKILL_RULES',
      llmEnabled,
      suggestedCount: Math.min(3, matches.length),
      matches,
    };
  }

  private async enrichMatchReasonsWithLlm(
    myName: string,
    matches: Array<{ name: string; compatibilityScore: number; aiReasons: string[] }>,
  ) {
    const top = matches.slice(0, 8);
    const llmText = await this.llm.complete(
      [
        {
          role: 'system',
          content:
            'You write one short doubles-partner reason per player. Use only the facts given. No hype. Return JSON array of strings in the same order.',
        },
        {
          role: 'user',
          content: JSON.stringify({
            me: myName,
            candidates: top.map((m) => ({
              name: m.name,
              fit: m.compatibilityScore,
              facts: m.aiReasons,
            })),
          }),
        },
      ],
      { maxTokens: 420 },
    );
    if (!llmText) return;
    try {
      const cleaned = llmText.replace(/```json|```/g, '').trim();
      const start = cleaned.indexOf('[');
      const end = cleaned.lastIndexOf(']');
      const jsonText =
        start >= 0 && end > start ? cleaned.slice(start, end + 1) : cleaned;
      const parsed = JSON.parse(jsonText) as unknown;
      if (!Array.isArray(parsed)) return;
      top.forEach((m, i) => {
        const line = parsed[i];
        if (typeof line === 'string' && line.trim()) {
          m.aiReasons = [line.trim(), ...m.aiReasons].slice(0, 4);
        }
      });
    } catch {
      // Keep deterministic reasons if the model does not return JSON.
    }
  }

  async sendRequest(
    senderId: string,
    dto: {
      recipientId: string;
      tournamentId?: string;
      category?: string;
      courtRole?: CourtRole;
    },
  ) {
    if (senderId === dto.recipientId) {
      throw new BadRequestException('You cannot send a partner request to yourself');
    }

    const [sender, recipient] = await Promise.all([
      this.userRepo.findOne({ where: { id: senderId }, relations: { player_profile: true, city: true } }),
      this.userRepo.findOne({ where: { id: dto.recipientId, is_active: true }, relations: { player_profile: true, city: true } }),
    ]);
    if (!sender || !recipient) throw new NotFoundException('Player not found');

    const evalRes = evaluateCompatibility(sender, recipient, dto.category);
    if (!evalRes.compatible) {
      throw new BadRequestException(evalRes.blockReason || 'Players are not in a compatible verified skill band');
    }

    const existing = await this.reqRepo.findOne({
      where: { sender_id: senderId, recipient_id: dto.recipientId, status: PartnerRequestStatus.PENDING },
    });
    if (existing) throw new BadRequestException('A pending partner invite already exists');

    const category = dto.category?.trim() || "Men's Doubles";
    let tournamentTitle = 'Doubles Tournament';
    let entryFee = 1200;

    if (dto.tournamentId) {
      const tour = await this.tournamentRepo.findOne({ where: { id: dto.tournamentId } });
      if (tour) {
        if (tour.commercial_mode === 'PRIVATE_ROOM') {
          throw new BadRequestException(
            'Private Room events are host-managed. Ask the organiser to add you to the roster.',
          );
        }
        tournamentTitle = tour.title;
        const cat = await this.categoryRepo.findOne({ where: { tournament_id: tour.id, name: category } });
        if (cat?.entry_fee) entryFee = Number(cat.entry_fee);
      }
    }

    const expiresAt = new Date(Date.now() + HOLD_MINUTES * 60_000);
    const saved = await this.reqRepo.save(
      this.reqRepo.create({
        sender_id: senderId,
        recipient_id: dto.recipientId,
        tournament_id: dto.tournamentId || null,
        category,
        court_role: dto.courtRole || 'FRONT_NET',
        compatibility_score: evalRes.score,
        ai_reason: evalRes.reasons.join(' • ') || 'Compatible local doubles partner',
        status: PartnerRequestStatus.PENDING,
        split_status: 'NONE',
        entry_fee_total: entryFee,
        expires_at: expiresAt,
      }),
    );

    const areaLabel = sender.player_profile?.area
      ? `${sender.player_profile.area}, ${sender.city?.name || ''}`
      : sender.city?.name || 'nearby';

    this.notifications.notifyUser(dto.recipientId, {
      type: 'PARTNER_REQUEST',
      title: `Court Challenge (${evalRes.score}% Fit)`,
      message: `${sender.name} (${areaLabel}) challenged you for ${category} in ${tournamentTitle}.`,
      href: '/partner-finder?tab=requests',
      tournamentId: dto.tournamentId,
    });

    return saved;
  }

  async respondToRequest(userId: string, requestId: string, action: 'ACCEPTED' | 'DECLINED') {
    const req = await this.reqRepo.findOne({
      where: { id: requestId, recipient_id: userId },
      relations: { sender: true, recipient: true, tournament: true },
    });
    if (!req) throw new NotFoundException('Partner request not found');
    if (req.status !== PartnerRequestStatus.PENDING) {
      throw new BadRequestException('This partner request has already been handled');
    }

    req.status = action === 'ACCEPTED' ? PartnerRequestStatus.ACCEPTED : PartnerRequestStatus.DECLINED;
    req.split_status = action === 'ACCEPTED' ? 'AWAITING_BOTH' : 'NONE';
    req.expires_at = action === 'ACCEPTED' ? new Date(Date.now() + HOLD_MINUTES * 60_000) : req.expires_at;
    await this.reqRepo.save(req);

    this.notifications.notifyUser(req.sender_id, {
      type: action === 'ACCEPTED' ? 'PARTNER_REQUEST_ACCEPTED' : 'PARTNER_REQUEST_DECLINED',
      title:
        action === 'ACCEPTED'
          ? `${req.recipient.name} accepted! 15-min Split-Pay open`
          : `${req.recipient.name} declined your Court Challenge`,
      message:
        action === 'ACCEPTED'
          ? `Pay your 50% share (₹${Math.ceil(req.entry_fee_total / 2)}) to hold your ${req.category} slot.`
          : `Browse other compatible partners in ${req.category}.`,
      href: '/partner-finder?tab=requests',
      tournamentId: req.tournament_id || undefined,
    });

    return req;
  }

  async payShare(userId: string, requestId: string, mode: 'HALF' | 'COVER_REMAINING' = 'HALF') {
    return runInTransaction(this.dataSource, async (manager) => {
      const repo = repoOf(manager, PartnerRequest);
      const req = await repo.findOne({
        where: { id: requestId },
        relations: { sender: true, recipient: true, tournament: true },
      });
      if (!req) throw new NotFoundException('Partner request not found');
      if (req.sender_id !== userId && req.recipient_id !== userId) {
        throw new ForbiddenException('Not part of this duo');
      }
      if (req.status !== PartnerRequestStatus.ACCEPTED) {
        throw new BadRequestException('Partner must accept the challenge before payment');
      }
      if (req.split_status === 'BOTH_PAID') {
        throw new BadRequestException('Both shares are already paid and locked');
      }

      const total = req.entry_fee_total || 1200;
      const half = Math.ceil(total / 2);
      const isSender = req.sender_id === userId;

      if (mode === 'COVER_REMAINING') {
        const alreadyPaid = req.sender_paid_amount + req.recipient_paid_amount;
        const remaining = Math.max(0, total - alreadyPaid);
        if (isSender) req.sender_paid_amount += remaining;
        else req.recipient_paid_amount += remaining;
      } else {
        if (isSender && req.sender_paid_amount === 0) req.sender_paid_amount = half;
        if (!isSender && req.recipient_paid_amount === 0) req.recipient_paid_amount = total - half;
      }

      const totalPaid = req.sender_paid_amount + req.recipient_paid_amount;
      if (totalPaid >= total) {
        req.split_status = 'BOTH_PAID';
        req.registration_id = await lockDuoRegistrationWith(manager, req);
      } else {
        req.split_status = isSender ? 'SENDER_PAID' : 'RECIPIENT_PAID';
        req.expires_at = new Date(Date.now() + HOLD_MINUTES * 60_000);
      }

      await repo.save(req);
      const otherId = isSender ? req.recipient_id : req.sender_id;
      const payerName = isSender ? req.sender.name : req.recipient.name;

      if (req.split_status === 'BOTH_PAID') {
        const duoMsg = `${req.sender.name} & ${req.recipient.name} locked ${req.category}${req.tournament ? ` in ${req.tournament.title}` : ''}!`;
        this.notifications.notifyUser(req.sender_id, {
          type: 'PARTNER_DUO_LOCKED',
          title: 'Duo Locked & Confirmed!',
          message: duoMsg,
          href: '/partner-finder?tab=requests',
          tournamentId: req.tournament_id || undefined,
        });
        this.notifications.notifyUser(req.recipient_id, {
          type: 'PARTNER_DUO_LOCKED',
          title: 'Duo Locked & Confirmed!',
          message: duoMsg,
          href: '/partner-finder?tab=requests',
          tournamentId: req.tournament_id || undefined,
        });
        if (req.tournament?.host_id) {
          this.notifications.notifyUser(req.tournament.host_id, {
            type: 'PARTNER_DUO_LOCKED',
            title: 'New Verified Duo Registered!',
            message: duoMsg,
            href: `/host/tournaments/${req.tournament.id}/entries`,
            tournamentId: req.tournament.id,
          });
        }
      } else {
        this.notifications.notifyUser(otherId, {
          type: 'PARTNER_SPLIT_PAID',
          title: `${payerName} paid their 50% share!`,
          message: `Pay your 50% (₹${total - totalPaid}) within 15 mins to lock your slot.`,
          href: '/partner-finder?tab=requests',
          tournamentId: req.tournament_id || undefined,
        });
      }

      return req;
    });
  }

  async refundOrRematch(userId: string, requestId: string, choice: 'REMATCH_CREDIT' | 'INSTANT_REFUND') {
    return runInTransaction(this.dataSource, async (manager) => {
      const repo = repoOf(manager, PartnerRequest);
      const profileRepo = repoOf(manager, PlayerProfile);
      const req = await repo.findOne({
        where: { id: requestId },
        relations: { sender: true, recipient: true },
      });
      if (!req) throw new NotFoundException('Partner request not found');
      if (req.sender_id !== userId && req.recipient_id !== userId) {
        throw new ForbiddenException('Not part of this duo');
      }

      const flakerId = req.sender_paid_amount > 0 && req.recipient_paid_amount === 0
        ? req.recipient_id
        : req.recipient_paid_amount > 0 && req.sender_paid_amount === 0
        ? req.sender_id
        : null;

      if (flakerId && req.status === PartnerRequestStatus.ACCEPTED) {
        const flakerProfile = await profileRepo.findOne({ where: { user_id: flakerId } });
        if (flakerProfile) {
          flakerProfile.reliability_score = Math.max(50, Number(flakerProfile.reliability_score) - 5);
          await profileRepo.save(flakerProfile);
        }
      }

      req.split_status = 'REFUNDED_CREDIT';
      req.status = PartnerRequestStatus.CANCELLED;
      await repo.save(req);

      const paidAmount =
        req.sender_id === userId
          ? Number(req.sender_paid_amount || 0)
          : Number(req.recipient_paid_amount || 0);

      if (choice === 'REMATCH_CREDIT' && paidAmount > 0) {
        await this.walletService.creditWallet(
          userId,
          paidAmount,
          WalletTxType.REFUND_CREDIT,
          'Partner Finder 50% Split Rematch Credit',
          req.id,
        );
      }

      this.notifications.notifyUser(userId, {
        type: 'PARTNER_SPLIT_REFUNDED',
        title: choice === 'REMATCH_CREDIT' ? 'Credited to Gelavu Wallet' : 'Instant UPI Refund Initiated',
        message:
          choice === 'REMATCH_CREDIT'
            ? `₹${paidAmount || 'Your 50%'} credited to your Gelavu Wallet for 0%-fee rematch.`
            : 'Your 50% share has been refunded cleanly.',
        href: choice === 'REMATCH_CREDIT' ? '/profile' : '/partner-finder',
      });

      return req;
    });
  }

  async listMyRequests(userId: string) {
    const [incoming, outgoing] = await Promise.all([
      this.reqRepo.find({
        where: { recipient_id: userId },
        relations: { sender: { player_profile: true, city: true }, tournament: true },
        order: { created_at: 'DESC' },
        take: 25,
      }),
      this.reqRepo.find({
        where: { sender_id: userId },
        relations: { recipient: { player_profile: true, city: true }, tournament: true },
        order: { created_at: 'DESC' },
        take: 25,
      }),
    ]);

    return { incoming, outgoing };
  }
}
