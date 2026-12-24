import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { TournamentCourtsService } from './tournament-courts.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../../database/entities/user.entity';

@ApiTags('Tournament Courts & Umpire Access')
@Controller('tournaments/:idOrSlug/courts')
export class TournamentCourtsController {
  constructor(private readonly courtsService: TournamentCourtsService) {}

  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'List courts and live matches. QR secrets are host-only.' })
  list(@Param('idOrSlug') idOrSlug: string, @CurrentUser() user?: User) {
    return this.courtsService.listCourts(idOrSlug, user);
  }

  @Get('verify-umpire')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify if an umpire name or email belongs to a registered Gelavu player' })
  verifyUmpire(
    @Param('idOrSlug') idOrSlug: string,
    @CurrentUser() user: User,
    @Query('q') q = '',
  ) {
    return this.courtsService.verifyUmpireCandidate(idOrSlug, q, user);
  }

  @Post('sync-schedule')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Host: provision N courts with QRs & distribute matches back-to-back (with optional consolidation add-on)' })
  syncSchedule(
    @Param('idOrSlug') idOrSlug: string,
    @CurrentUser() user: User,
    @Body() body: { courtCount: number; consolidate?: boolean },
  ) {
    return this.courtsService.syncCourtSchedule(
      idOrSlug,
      body.courtCount,
      Boolean(body.consolidate),
      user,
    );
  }

  @Patch('match-court')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Host: override court assignment for a single match' })
  assignMatchCourt(
    @Param('idOrSlug') idOrSlug: string,
    @CurrentUser() user: User,
    @Body() body: { category: string; matchId: string; court: string },
  ) {
    return this.courtsService.assignMatchCourt(idOrSlug, body, user);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Host: add a new court to the tournament' })
  add(
    @Param('idOrSlug') idOrSlug: string,
    @CurrentUser() user: User,
    @Body() body: { courtNumber: string; surfaceType?: string },
  ) {
    return this.courtsService.addCourt(idOrSlug, body.courtNumber, body.surfaceType, user);
  }

  @Post(':courtId/renew')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Host: renew court QR code and security token' })
  renew(
    @Param('idOrSlug') idOrSlug: string,
    @Param('courtId') courtId: string,
    @CurrentUser() user: User,
  ) {
    return this.courtsService.renewCourtToken(idOrSlug, courtId, user);
  }

  @Post(':courtId/revoke')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Host: revoke court QR access token' })
  revoke(
    @Param('idOrSlug') idOrSlug: string,
    @Param('courtId') courtId: string,
    @CurrentUser() user: User,
  ) {
    return this.courtsService.revokeCourtToken(idOrSlug, courtId, user);
  }
}
