import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, MoreThan, Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { createHash, randomUUID } from 'crypto';
import { repoOf, runInTransaction } from '../../common/database';
import { serializeUser } from '../users/user.serializer';
import { User, ActiveMode } from '../../database/entities/user.entity';
import {
  PlayerProfile,
  PlayingLevel,
  DominantHand,
} from '../../database/entities/player-profile.entity';
import { HostProfile, KycStatus } from '../../database/entities/host-profile.entity';
import { AuthOtp } from '../../database/entities/auth-otp.entity';
import { AuthSession } from '../../database/entities/auth-session.entity';
import { SendOtpDto } from './dto/send-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { SwitchModeDto } from './dto/switch-mode.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import type {
  AuthTokenPair,
  AuthUserView,
  LogoutResult,
  SendOtpResult,
  SwitchModeResult,
  VerifyOtpResult,
} from './auth.types';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(AuthOtp)
    private readonly otpRepository: Repository<AuthOtp>,
    @InjectRepository(AuthSession)
    private readonly sessionRepository: Repository<AuthSession>,
    private readonly dataSource: DataSource,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  /** Generates and stores a 6-digit OTP (single write — no transaction needed). */
  async sendOtp(dto: SendOtpDto): Promise<SendOtpResult> {
    const phone = dto.phone.trim().replace(/\D/g, '');

    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
    const recentAttempts = await this.otpRepository.count({
      where: {
        phone,
        created_at: MoreThan(fifteenMinutesAgo),
      },
    });

    if (recentAttempts >= 5) {
      throw new BadRequestException(
        'Too many OTP requests. Please wait 15 minutes before trying again.',
      );
    }

    const isDev = this.configService.get<string>('NODE_ENV') !== 'production';
    const otp = isDev
      ? '123456'
      : Math.floor(100000 + Math.random() * 900000).toString();
    const otpHash = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    const otpRecord = this.otpRepository.create({
      phone,
      otp_hash: otpHash,
      expires_at: expiresAt,
      purpose: 'LOGIN',
    });
    await this.otpRepository.save(otpRecord);

    this.logger.log(`🔑 OTP for +91 ${phone}: [${otp}] (expires in 5 mins)`);

    return {
      success: true,
      message: `OTP sent successfully to +91 ${phone}`,
      phone,
      expiresIn: 300,
      devOtp: isDev ? otp : undefined,
    };
  }

  /**
   * Verifies OTP and issues tokens.
   * Marks OTP used + creates User/PlayerProfile/Session atomically.
   */
  async verifyOtp(
    dto: VerifyOtpDto,
    clientIp?: string,
    userAgent?: string,
  ): Promise<VerifyOtpResult> {
    const phone = dto.phone.trim().replace(/\D/g, '');
    const isDev = this.configService.get<string>('NODE_ENV') !== 'production';

    const validOtp = await this.otpRepository.findOne({
      where: {
        phone,
        is_used: false,
        expires_at: MoreThan(new Date()),
      },
      order: { created_at: 'DESC' },
    });

    if (validOtp && validOtp.attempt_count >= 5) {
      throw new BadRequestException(
        'Too many invalid OTP attempts. Please request a new verification code.',
      );
    }

    let isValid = false;
    if (isDev && dto.otp === '123456') {
      isValid = true;
    } else if (validOtp) {
      isValid = await bcrypt.compare(dto.otp, validOtp.otp_hash);
    }

    if (!isValid) {
      if (validOtp) {
        validOtp.attempt_count += 1;
        await this.otpRepository.save(validOtp);
      }
      throw new BadRequestException('Invalid or expired verification code');
    }

    return runInTransaction(this.dataSource, async (manager) => {
      const otpRepo = repoOf(manager, AuthOtp);
      const userRepo = repoOf(manager, User);
      const playerRepo = repoOf(manager, PlayerProfile);

      if (validOtp) {
        validOtp.is_used = true;
        await otpRepo.save(validOtp);
      }

      let user = await userRepo.findOne({
        where: { phone },
        relations: { player_profile: true, host_profile: true },
      });

      let isNewUser = false;

      if (!user) {
        isNewUser = true;
        user = await userRepo.save(
          userRepo.create({
            phone,
            name: `Player ${phone.slice(-4)}`,
            roles: ['PLAYER'],
            active_mode: ActiveMode.PLAY,
            phone_verified_at: new Date(),
            is_active: true,
          }),
        );

        const playerProfile = await playerRepo.save(
          playerRepo.create({
            user_id: user.id,
            playing_level: PlayingLevel.BEGINNER,
            dominant_hand: DominantHand.RIGHT,
            rating: 1200,
            reliability_score: 100.0,
          }),
        );
        user.player_profile = playerProfile;
      }

      const tokens = await this.generateTokens(user);
      await this.createSessionWith(
        manager,
        user.id,
        tokens.refreshToken,
        clientIp,
        userAgent,
      );

      return {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        user: this.toAuthUser(user),
        isNewUser,
      };
    });
  }

  /** Switches PLAY ↔ HOST; creates host profile stub when needed (atomic). */
  async switchMode(userId: string, dto: SwitchModeDto): Promise<SwitchModeResult> {
    return runInTransaction(this.dataSource, async (manager) => {
      const userRepo = repoOf(manager, User);
      const hostRepo = repoOf(manager, HostProfile);

      const user = await userRepo.findOne({
        where: { id: userId },
        relations: { player_profile: true, host_profile: true },
      });

      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      if (dto.mode === ActiveMode.HOST) {
        if (!user.roles.includes('HOST')) {
          user.roles = [...user.roles, 'HOST'];
        }
        if (!user.host_profile) {
          const hostProfile = await hostRepo.save(
            hostRepo.create({
              user_id: user.id,
              organization_name: `${user.name}'s Tournaments`,
              contact_phone: user.phone || '',
              kyc_status: KycStatus.PENDING,
              is_verified: false,
            }),
          );
          user.host_profile = hostProfile;
        }
      }

      user.active_mode = dto.mode;
      await userRepo.save(user);

      const tokens = await this.generateTokens(user);

      return {
        message: `Successfully switched to ${dto.mode} mode`,
        accessToken: tokens.accessToken,
        user: this.toAuthUser(user),
      };
    });
  }

  /** Rotates refresh token: revoke old session + insert new session atomically. */
  async refreshToken(
    dto: RefreshTokenDto,
    clientIp?: string,
    userAgent?: string,
  ): Promise<AuthTokenPair> {
    try {
      const payload = this.jwtService.verify(dto.refreshToken, {
        secret: this.configService.get<string>(
          'JWT_REFRESH_SECRET',
          'gelavu_refresh_secret_key_2026',
        ),
      });

      return await runInTransaction(this.dataSource, async (manager) => {
        const userRepo = repoOf(manager, User);
        const sessionRepo = repoOf(manager, AuthSession);

        const user = await userRepo.findOne({
          where: { id: payload.sub },
          relations: { player_profile: true, host_profile: true },
        });

        if (!user || !user.is_active) {
          throw new UnauthorizedException('User not found or inactive');
        }

        const matchedSession = await sessionRepo.findOne({
          where: {
            user_id: user.id,
            refresh_token_hash: this.hashToken(dto.refreshToken),
            is_revoked: false,
            expires_at: MoreThan(new Date()),
          },
        });

        if (!matchedSession) {
          throw new UnauthorizedException('Session has been revoked or expired');
        }

        matchedSession.is_revoked = true;
        await sessionRepo.save(matchedSession);

        const tokens = await this.generateTokens(user);
        await this.createSessionWith(
          manager,
          user.id,
          tokens.refreshToken,
          clientIp,
          userAgent,
        );

        return {
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
        };
      });
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  async getMe(userId: string): Promise<AuthUserView> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { player_profile: true, host_profile: true },
    });
    if (!user) throw new UnauthorizedException('User not found');
    return this.toAuthUser(user);
  }

  async logout(userId: string): Promise<LogoutResult> {
    await this.sessionRepository.update(
      { user_id: userId },
      { is_revoked: true },
    );
    return { success: true, message: 'Successfully logged out' };
  }

  private async generateTokens(user: User): Promise<AuthTokenPair> {
    const payload = {
      sub: user.id,
      phone: user.phone,
      roles: user.roles,
      active_mode: user.active_mode,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>(
        'JWT_SECRET',
        'gelavu_super_secret_jwt_key_2026_sports',
      ),
      expiresIn: this.configService.get<string>('JWT_EXPIRATION', '7d') as any,
    });

    const refreshToken = this.jwtService.sign(
      { ...payload, jti: randomUUID() },
      {
        secret: this.configService.get<string>(
          'JWT_REFRESH_SECRET',
          'gelavu_refresh_secret_key_2026',
        ),
        expiresIn: this.configService.get<string>(
          'JWT_REFRESH_EXPIRATION',
          '30d',
        ) as any,
      },
    );

    return { accessToken, refreshToken };
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private async createSessionWith(
    manager: EntityManager,
    userId: string,
    refreshToken: string,
    ip?: string,
    device?: string,
  ): Promise<void> {
    const sessionRepo = repoOf(manager, AuthSession);
    await sessionRepo.save(
      sessionRepo.create({
        user_id: userId,
        refresh_token_hash: this.hashToken(refreshToken),
        ip_address: ip || null,
        device_info: device ? device.slice(0, 250) : null,
        expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      }),
    );
  }

  private toAuthUser(user: User): AuthUserView {
    return serializeUser(user) as AuthUserView;
  }
}
