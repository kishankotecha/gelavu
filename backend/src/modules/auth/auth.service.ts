
import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import {
  DataSource,
  EntityManager,
  MoreThan,
  Repository,
} from 'typeorm';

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

import {
  HostProfile,
  KycStatus,
} from '../../database/entities/host-profile.entity';

import { AuthSession } from '../../database/entities/auth-session.entity';

import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { GoogleAuthDto } from './dto/google-auth.dto';
import { SwitchModeDto } from './dto/switch-mode.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';

import type {
  AuthTokenPair,
  AuthUserView,
  LogoutResult,
  SwitchModeResult,
} from './auth.types';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,

    @InjectRepository(AuthSession)
    private readonly sessionRepository: Repository<AuthSession>,

    private readonly dataSource: DataSource,

    private readonly jwtService: JwtService,

    private readonly configService: ConfigService,
  ) {}

  // ==========================================
  // REGISTER
  // ==========================================

  async register(
    dto: RegisterDto,
    clientIp?: string,
    userAgent?: string,
  ) {
    const email = dto.email.trim().toLowerCase();
    const wantsHost = dto.mode === 'HOST';

    const existingUser = await this.userRepository.findOne({
      where: { email },
      relations: { player_profile: true, host_profile: true },
    });

    if (existingUser) {
      if (!existingUser.is_active) {
        throw new UnauthorizedException('Your account is inactive');
      }
      if (existingUser.password_hash) {
        const ok = await bcrypt.compare(dto.password, existingUser.password_hash);
        if (!ok) {
          throw new BadRequestException(
            'Email is already registered. Sign in with your existing password or Google.',
          );
        }
      } else {
        existingUser.password_hash = await bcrypt.hash(dto.password, 12);
      }

      return runInTransaction(this.dataSource, async (manager) => {
        const userRepo = repoOf(manager, User);
        const hostRepo = repoOf(manager, HostProfile);

        if (!existingUser.roles.includes('PLAYER')) {
          existingUser.roles = [...existingUser.roles, 'PLAYER'];
        }
        if (wantsHost) {
          if (!existingUser.roles.includes('HOST')) {
            existingUser.roles = [...existingUser.roles, 'HOST'];
          }
          existingUser.active_mode = ActiveMode.HOST;
        }
        await userRepo.save(existingUser);

        if (wantsHost && !existingUser.host_profile) {
          existingUser.host_profile = await hostRepo.save(
            hostRepo.create({
              user_id: existingUser.id,
              organization_name: existingUser.name,
              contact_phone: existingUser.phone || '',
              kyc_status: KycStatus.PENDING,
            }),
          );
        }

        const tokens = await this.generateTokens(existingUser);
        await this.createSessionWith(
          manager,
          existingUser.id,
          tokens.refreshToken,
          clientIp,
          userAgent,
        );

        return {
          success: true,
          message: wantsHost
            ? 'Host access enabled on your Gelavu account'
            : 'Signed in to your Gelavu account',
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          user: this.toAuthUser(existingUser),
        };
      });
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    return runInTransaction(this.dataSource, async (manager) => {
      const userRepo = repoOf(manager, User);
      const playerRepo = repoOf(manager, PlayerProfile);
      const hostRepo = repoOf(manager, HostProfile);

      // Create user (always includes PLAYER; includes HOST when registering as Host)
      const user = await userRepo.save(
        userRepo.create({
          email,
          password_hash: passwordHash,
          name: dto.name.trim(),
          roles: wantsHost ? ['PLAYER', 'HOST'] : ['PLAYER'],
          active_mode: wantsHost ? ActiveMode.HOST : ActiveMode.PLAY,
          is_active: true,
        }),
      );

      // Create default player profile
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

      if (wantsHost) {
        user.host_profile = await hostRepo.save(
          hostRepo.create({
            user_id: user.id,
            organization_name: user.name,
            contact_phone: '',
            kyc_status: KycStatus.PENDING,
          }),
        );
      }

      // Generate JWT tokens
      const tokens = await this.generateTokens(user);

      // Create refresh token session
      await this.createSessionWith(
        manager,
        user.id,
        tokens.refreshToken,
        clientIp,
        userAgent,
      );

      return {
        success: true,
        message: 'Registration successful',
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        user: this.toAuthUser(user),
      };
    });
  }

  // ==========================================
  // LOGIN
  // ==========================================

  async login(
    dto: LoginDto,
    clientIp?: string,
    userAgent?: string,
  ) {
    const email = dto.email.trim().toLowerCase();

    const user = await this.userRepository.findOne({
      where: { email },
      relations: {
        player_profile: true,
        host_profile: true,
      },
    });

    if (!user || !user.password_hash) {
      throw new UnauthorizedException(
        'Invalid email or password',
      );
    }

    if (!user.is_active) {
      throw new UnauthorizedException(
        'Your account is inactive',
      );
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(
      dto.password,
      user.password_hash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException(
        'Invalid email or password',
      );
    }

    return runInTransaction(this.dataSource, async (manager) => {
      // Generate JWT tokens
      const tokens = await this.generateTokens(user);

      // Create session
      await this.createSessionWith(
        manager,
        user.id,
        tokens.refreshToken,
        clientIp,
        userAgent,
      );

      return {
        success: true,
        message: 'Login successful',
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        user: this.toAuthUser(user),
      };
    });
  }

  // ==========================================
  // GOOGLE SIGN-IN / REGISTER
  // ==========================================

  async googleLogin(
    dto: GoogleAuthDto,
    clientIp?: string,
    userAgent?: string,
  ) {
    let email = dto.email?.trim().toLowerCase();
    let name = dto.name?.trim();
    let googleId = dto.googleId?.trim();
    let avatarUrl = dto.avatarUrl?.trim();

    if (dto.credential) {
      const res = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(dto.credential)}`,
      );
      if (!res.ok) {
        throw new UnauthorizedException('Invalid Google token');
      }
      const info = (await res.json()) as {
        sub?: string;
        email?: string;
        name?: string;
        picture?: string;
      };
      email = info.email?.toLowerCase();
      name = info.name || email?.split('@')[0];
      googleId = info.sub;
      avatarUrl = info.picture;
    } else if (dto.accessToken) {
      const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${dto.accessToken}` },
      });
      if (!res.ok) {
        throw new UnauthorizedException('Invalid Google access token');
      }
      const info = (await res.json()) as {
        sub?: string;
        email?: string;
        name?: string;
        picture?: string;
      };
      email = info.email?.toLowerCase();
      name = info.name || email?.split('@')[0];
      googleId = info.sub;
      avatarUrl = info.picture;
    }

    if (!email) {
      throw new BadRequestException('Google account email is required');
    }

    return runInTransaction(this.dataSource, async (manager) => {
      const userRepo = repoOf(manager, User);
      const playerRepo = repoOf(manager, PlayerProfile);
      const hostRepo = repoOf(manager, HostProfile);

      let user = await userRepo.findOne({
        where: googleId ? [{ google_id: googleId }, { email }] : [{ email }],
        relations: { player_profile: true, host_profile: true },
      });

      const wantsHost = dto.mode === 'HOST';

      if (!user) {
        user = await userRepo.save(
          userRepo.create({
            email,
            google_id: googleId || `google_${randomUUID().slice(0, 12)}`,
            name: name || email.split('@')[0],
            avatar_url: avatarUrl || null,
            roles: wantsHost ? ['PLAYER', 'HOST'] : ['PLAYER'],
            active_mode: wantsHost ? ActiveMode.HOST : ActiveMode.PLAY,
            is_active: true,
          }),
        );
        user.player_profile = await playerRepo.save(
          playerRepo.create({
            user_id: user.id,
            playing_level: PlayingLevel.BEGINNER,
            dominant_hand: DominantHand.RIGHT,
            rating: 1200,
            reliability_score: 100.0,
          }),
        );
      } else {
        if (!user.is_active) {
          throw new UnauthorizedException('Your account is inactive');
        }
        if (googleId && !user.google_id) user.google_id = googleId;
        if (avatarUrl && !user.avatar_url) user.avatar_url = avatarUrl;
        if (wantsHost && !user.roles.includes('HOST')) {
          user.roles = [...user.roles, 'HOST'];
        }
        if (wantsHost) user.active_mode = ActiveMode.HOST;
        await userRepo.save(user);
      }

      if (wantsHost && !user.host_profile) {
        user.host_profile = await hostRepo.save(
          hostRepo.create({
            user_id: user.id,
            organization_name: user.name,
            contact_phone: user.phone || '',
            kyc_status: KycStatus.PENDING,
          }),
        );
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
        success: true,
        message: 'Google sign-in successful',
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        user: this.toAuthUser(user),
      };
    });
  }

  // ==========================================
  // SWITCH USER MODE (PLAY / HOST)
  // ==========================================

  async switchMode(
    userId: string,
    dto: SwitchModeDto,
  ): Promise<SwitchModeResult> {
    return runInTransaction(this.dataSource, async (manager) => {
      const userRepo = repoOf(manager, User);
      const hostRepo = repoOf(manager, HostProfile);

      const user = await userRepo.findOne({
        where: { id: userId },
        relations: {
          player_profile: true,
          host_profile: true,
        },
      });

      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      if (!user.is_active) {
        throw new UnauthorizedException('User account is inactive');
      }

      if (dto.mode === ActiveMode.HOST) {
        if (!user.roles.includes('HOST')) {
          user.roles = [...user.roles, 'HOST'];
        }

        // Create host profile if it doesn't exist
        if (!user.host_profile) {
          const hostProfile = await hostRepo.save(
            hostRepo.create({
              user_id: user.id,
              organization_name: `${user.name}'s Tournaments`,
              contact_phone: '',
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

  // ==========================================
  // REFRESH TOKEN
  // ==========================================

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
          relations: {
            player_profile: true,
            host_profile: true,
          },
        });

        if (!user || !user.is_active) {
          throw new UnauthorizedException(
            'User not found or inactive',
          );
        }

        // Verify refresh token session
        const matchedSession = await sessionRepo.findOne({
          where: {
            user_id: user.id,
            refresh_token_hash: this.hashToken(dto.refreshToken),
            is_revoked: false,
            expires_at: MoreThan(new Date()),
          },
        });

        if (!matchedSession) {
          throw new UnauthorizedException(
            'Session has been revoked or expired',
          );
        }

        // Revoke old session
        matchedSession.is_revoked = true;

        await sessionRepo.save(matchedSession);

        // Generate new tokens
        const tokens = await this.generateTokens(user);

        // Create new session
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
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      throw new UnauthorizedException(
        'Invalid or expired refresh token',
      );
    }
  }

  // ==========================================
  // GET CURRENT USER
  // ==========================================

  async getMe(userId: string): Promise<AuthUserView> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: {
        player_profile: true,
        host_profile: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return this.toAuthUser(user);
  }

  // ==========================================
  // LOGOUT
  // ==========================================

  async logout(userId: string): Promise<LogoutResult> {
    await this.sessionRepository.update(
      {
        user_id: userId,
      },
      {
        is_revoked: true,
      },
    );

    return {
      success: true,
      message: 'Successfully logged out',
    };
  }

  // ==========================================
  // GENERATE JWT TOKENS
  // ==========================================

  private async generateTokens(
    user: User,
  ): Promise<AuthTokenPair> {
    const payload = {
      sub: user.id,
      email: user.email,
      roles: user.roles,
      active_mode: user.active_mode,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>(
        'JWT_SECRET',
        'gelavu_super_secret_jwt_key_2026_sports',
      ),
      expiresIn: this.configService.get<string>(
        'JWT_EXPIRATION',
        '7d',
      ) as any,
    });

    const refreshToken = this.jwtService.sign(
      {
        ...payload,
        jti: randomUUID(),
      },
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

    return {
      accessToken,
      refreshToken,
    };
  }

  // ==========================================
  // HASH REFRESH TOKEN
  // ==========================================

  private hashToken(token: string): string {
    return createHash('sha256')
      .update(token)
      .digest('hex');
  }

  // ==========================================
  // CREATE AUTH SESSION
  // ==========================================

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
        expires_at: new Date(
          Date.now() + 30 * 24 * 60 * 60 * 1000,
        ),
      }),
    );
  }

  // ==========================================
  // SERIALIZE USER RESPONSE
  // ==========================================

  private toAuthUser(user: User): AuthUserView {
    return serializeUser(user) as AuthUserView;
  }
}
