import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { User } from '../../database/entities/user.entity';
import { PlayerProfile } from '../../database/entities/player-profile.entity';
import { HostProfile, KycStatus } from '../../database/entities/host-profile.entity';
import { City } from '../../database/entities/city.entity';
import { Fixture } from '../../database/entities/fixture.entity';
import { Registration } from '../../database/entities/registration.entity';
import { loadPlayerMatchesAndRegistrations } from './user-matches.helper';
import { UpdateUserDto } from './dto/update-user.dto';
import { UpdatePlayerProfileDto } from './dto/update-player-profile.dto';
import { SubmitHostKycDto } from './dto/submit-host-kyc.dto';
import { ensureCityByName } from '../tournaments/tournaments.helpers';
import { serializeUser } from './user.serializer';
import type { SerializedUser } from './users.types';
import { NotificationsService } from '../notifications/notifications.service';
import { PricingService } from '../pricing/pricing.service';
import { verifyRazorpayPayment } from '../../common/razorpay-verify';

/** Drops keys whose value is undefined so omitted DTO fields never overwrite stored data. */
function definedFields<T extends object>(dto: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(dto).filter(([, value]) => value !== undefined),
  ) as Partial<T>;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(PlayerProfile)
    private readonly playerProfileRepository: Repository<PlayerProfile>,
    @InjectRepository(HostProfile)
    private readonly hostProfileRepository: Repository<HostProfile>,
    @InjectRepository(City)
    private readonly cityRepository: Repository<City>,
    @InjectRepository(Registration)
    private readonly registrationRepository: Repository<Registration>,
    @InjectRepository(Fixture)
    private readonly fixtureRepository: Repository<Fixture>,
    private readonly notifications: NotificationsService,
    private readonly pricing: PricingService,
  ) {}

  async getMyMatches(userId: string) {
    const user = await this.loadUser(userId);
    return loadPlayerMatchesAndRegistrations(
      user,
      this.registrationRepository,
      this.fixtureRepository,
    );
  }

  async getMe(userId: string): Promise<SerializedUser> {
    return serializeUser(await this.loadUser(userId));
  }

  async updateMe(userId: string, dto: UpdateUserDto): Promise<SerializedUser> {
    await this.loadUser(userId);

    const patch = definedFields(dto) as Partial<User>;
    if (patch.city_id) {
      await this.assertActiveCity(patch.city_id);
    }
    if (typeof patch.name === 'string') {
      patch.name = patch.name.trim();
    }
    if (typeof patch.email === 'string') {
      const normalized = patch.email.trim().toLowerCase();
      const existing = await this.userRepository.findOne({
        where: { email: normalized, id: Not(userId) },
      });
      if (existing) {
        throw new ConflictException('This email is already in use by another account');
      }
      patch.email = normalized;
    }

    // Column-level update — single statement, no multi-write transaction needed.
    if (Object.keys(patch).length > 0) {
      await this.userRepository.update(userId, patch);
    }
    return this.getMe(userId);
  }

  async updatePlayerProfile(
    userId: string,
    dto: UpdatePlayerProfileDto,
  ): Promise<SerializedUser> {
    const user = await this.loadUser(userId);
    if (!user.roles.includes('PLAYER')) {
      throw new ForbiddenException(
        'Player profile is not available for this account',
      );
    }

    const profile =
      user.player_profile ??
      this.playerProfileRepository.create({ user_id: userId });
    Object.assign(profile, definedFields(dto));
    await this.playerProfileRepository.save(profile);

    return this.getMe(userId);
  }

  /**
   * Submits or resubmits host KYC. Always moves kyc_status back to PENDING.
   * Verified KYC is locked; changing those details needs an admin path.
   */
  async submitHostKyc(
    userId: string,
    dto: SubmitHostKycDto,
  ): Promise<SerializedUser> {
    const user = await this.loadUser(userId);
    if (!user.roles.includes('HOST')) {
      throw new ForbiddenException(
        'Switch to HOST mode before submitting host KYC',
      );
    }

    let resolvedCityId = dto.city_id;
    if (dto.city_name && dto.city_name.trim()) {
      const city = await ensureCityByName(this.cityRepository, dto.city_name.trim());
      resolvedCityId = city.id;
    } else if (resolvedCityId) {
      await this.assertActiveCity(resolvedCityId);
    } else {
      throw new BadRequestException('Please provide your city.');
    }

    const host =
      user.host_profile ??
      this.hostProfileRepository.create({
        user_id: userId,
        contact_phone: dto.contact_phone,
      });

    if (host.kyc_status === KycStatus.VERIFIED) {
      throw new ConflictException(
        'Host KYC is already verified. Contact support to change verified details.',
      );
    }

    const existingDocs = (host.kyc_documents ?? {}) as Record<string, unknown>;
    Object.assign(host, {
      organization_name: dto.organization_name.trim(),
      contact_phone: dto.contact_phone,
      city_id: resolvedCityId,
      pan_number: dto.pan_number,
      gstin: dto.gstin ?? null,
      ...(dto.bank_account_number
        ? { bank_account_number_encrypted: dto.bank_account_number.trim() }
        : {}),
      ...(dto.bank_ifsc ? { bank_ifsc: dto.bank_ifsc } : {}),
      ...(dto.bank_beneficiary_name
        ? { bank_beneficiary_name: dto.bank_beneficiary_name.trim() }
        : {}),
      kyc_documents: {
        ...existingDocs,
        ...(dto.pan_doc_image ? { panDocImage: dto.pan_doc_image } : {}),
        ...(dto.bank_doc_image ? { bankDocImage: dto.bank_doc_image } : {}),
        kycSubmittedAt: new Date().toISOString(),
      },
      kyc_status: KycStatus.PENDING,
      rejection_reason: null,
    });
    await this.hostProfileRepository.save(host);

    this.notifications.notifyRole('ADMIN', {
      type: 'HOST_KYC_SUBMITTED',
      title: 'Host KYC Submitted',
      message: `${host.organization_name} (${user.name}) submitted KYC for verification.`,
      href: '/boss/hosts',
    });

    return this.getMe(userId);
  }

  async activateHostPayment(
    userId: string,
    body: {
      planCode?: 'STARTER_2' | 'MONTHLY_PRO' | 'ANNUAL_PRO';
      organizationName?: string;
      contactPhone?: string;
      paymentMethod?: string;
      razorpayPaymentId?: string;
      razorpayOrderId?: string;
      razorpaySignature?: string;
    },
  ) {
    const verified = verifyRazorpayPayment(body);
    const user = await this.loadUser(userId);
    if (!user.roles?.includes('HOST')) {
      user.roles = [...(user.roles || ['PLAYER']), 'HOST'];
      await this.userRepository.save(user);
    }

    const host =
      user.host_profile ??
      this.hostProfileRepository.create({
        user_id: userId,
        organization_name: body.organizationName?.trim() || `${user.name} Club`,
        contact_phone: body.contactPhone?.trim() || user.phone || '9999999999',
      });

    if (body.organizationName?.trim()) {
      host.organization_name = body.organizationName.trim();
    }
    if (body.contactPhone?.trim()) {
      host.contact_phone = body.contactPhone.trim();
    }

    const HOST_PLANS = {
      STARTER_2: {
        name: 'Starter Pass',
        price: 499,
        listPrice: 999,
        maxTournaments: 2,
        durationDays: 30,
      },
      MONTHLY_PRO: {
        name: 'Monthly Pro',
        price: 1999,
        listPrice: 4990,
        maxTournaments: 10,
        durationDays: 30,
      },
      ANNUAL_PRO: {
        name: 'Annual Ace',
        price: 14999,
        listPrice: 35988,
        maxTournaments: 120,
        durationDays: 365,
      },
    } as const;

    const planCode =
      body.planCode && body.planCode in HOST_PLANS ? body.planCode : 'STARTER_2';
    const plan = HOST_PLANS[planCode];
    const quote =
      planCode === 'STARTER_2'
        ? await this.pricing.hostPlanQuote({ product: 'HOST_STUDIO' })
        : null;
    const payable = quote && quote.discount > 0 ? Math.min(plan.price, quote.payable) : plan.price;
    const expiresAt = new Date(Date.now() + plan.durationDays * 86400 * 1000).toISOString();

    host.kyc_documents = {
      ...(host.kyc_documents || {}),
      activationPayment: {
        paid: true,
        planCode,
        planName: plan.name,
        maxTournaments: plan.maxTournaments,
        tournamentsUsed: 0,
        durationDays: plan.durationDays,
        expiresAt,
        amount: payable,
        listPrice: plan.listPrice,
        discount: Math.max(0, plan.listPrice - payable),
        offerBadge: quote?.offer?.badgeLabel ?? null,
        gateway: 'RAZORPAY',
        paymentMethod: body.paymentMethod || 'UPI',
        paymentId: verified.paymentId,
        paidAt: new Date().toISOString(),
      },
    };

    await this.hostProfileRepository.save(host);
    return this.getMe(userId);
  }

  private async loadUser(userId: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { player_profile: true, host_profile: { city: true }, city: true },
    });
    if (!user || !user.is_active) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  private async assertActiveCity(cityId: string): Promise<void> {
    const count = await this.cityRepository.count({
      where: { id: cityId, is_active: true },
    });
    if (count === 0) {
      throw new BadRequestException('City not found or inactive');
    }
  }
}
