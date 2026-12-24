import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AcceptMatchQrDto,
  GenerateFixturesDto,
  LockFixturesDto,
  MatchQrDto,
  PickerWheelDrawDto,
  TransferRefereeDto,
  UpdateFixtureMatchDto,
  VerifyUmpireQrDto,
} from './dto/fixtures.dto';
import { TournamentFixturesService } from './tournament-fixtures.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../../database/entities/user.entity';

@ApiTags('Tournament Fixtures & Draws')
@Controller('tournaments')
export class TournamentFixturesController {
  constructor(private readonly fixturesService: TournamentFixturesService) {}

  @Post('umpire/verify-qr')
  @ApiOperation({ summary: 'Umpire: verify per-match QR token or court code' })
  verifyUmpireQr(@Body() dto: VerifyUmpireQrDto) {
    return this.fixturesService.verifyUmpireQr(dto.tokenOrCode, dto.deviceId);
  }

  @Get(':idOrSlug/fixtures')
  @ApiOperation({ summary: 'Get persisted fixtures, pools & fairness proof' })
  getFixtures(
    @Param('idOrSlug') idOrSlug: string,
    @Query('category') category?: string,
  ) {
    return this.fixturesService.getFixtures(idOrSlug, category);
  }

  @Post(':idOrSlug/fixtures/picker-wheel')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Run impartial cryptographic partner picker wheel draw' })
  pickerWheel(
    @Param('idOrSlug') idOrSlug: string,
    @CurrentUser() user: User,
    @Body() dto: PickerWheelDrawDto,
  ) {
    return this.fixturesService.runPickerWheelDraw(idOrSlug, dto, user);
  }

  @Post(':idOrSlug/fixtures/generate')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Generate seeded pools & knockout fixtures' })
  generate(
    @Param('idOrSlug') idOrSlug: string,
    @CurrentUser() user: User,
    @Body() dto: GenerateFixturesDto,
  ) {
    return this.fixturesService.generateFixtures(idOrSlug, dto, user);
  }

  @Patch(':idOrSlug/fixtures/lock')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Lock or unlock official tournament draw' })
  lock(
    @Param('idOrSlug') idOrSlug: string,
    @CurrentUser() user: User,
    @Body() dto: LockFixturesDto,
  ) {
    return this.fixturesService.setLock(idOrSlug, dto, user);
  }

  @Patch(':idOrSlug/fixtures/round-rules')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Host: set scoring format (e.g. 15x3 or 21x3) for an entire round' })
  updateRoundRules(
    @Param('idOrSlug') idOrSlug: string,
    @CurrentUser() user: User,
    @Body()
    dto: { category: string; round: string; pointsPerSet: 11 | 15 | 21; bestOfSets: 1 | 3 },
  ) {
    return this.fixturesService.updateRoundScoringRules(idOrSlug, dto, user);
  }

  @Post(':idOrSlug/fixtures/match/:matchId/qr')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Host: generate/assign per-match Umpire QR code' })
  generateMatchQr(
    @Param('idOrSlug') idOrSlug: string,
    @Param('matchId') matchId: string,
    @CurrentUser() user: User,
    @Body() dto: MatchQrDto,
  ) {
    return this.fixturesService.generateMatchQr(idOrSlug, matchId, dto, user);
  }

  @Post(':idOrSlug/fixtures/match/:matchId/accept-qr')
  @ApiOperation({ summary: 'Umpire: accept & lock match QR to this device' })
  acceptMatchQr(
    @Param('idOrSlug') idOrSlug: string,
    @Param('matchId') matchId: string,
    @Body() dto: AcceptMatchQrDto,
  ) {
    return this.fixturesService.acceptMatchQr(idOrSlug, matchId, dto);
  }

  @Post(':idOrSlug/fixtures/match/:matchId/transfer-referee')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Host: transfer active match to a new referee without losing points' })
  transferReferee(
    @Param('idOrSlug') idOrSlug: string,
    @Param('matchId') matchId: string,
    @CurrentUser() user: User,
    @Body() dto: TransferRefereeDto,
  ) {
    return this.fixturesService.transferReferee(idOrSlug, matchId, dto, user);
  }

  @Patch(':idOrSlug/fixtures/match/:matchId')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Update a fixture match score, winner, or court' })
  updateMatch(
    @Param('idOrSlug') idOrSlug: string,
    @Param('matchId') matchId: string,
    @CurrentUser() user: User | undefined,
    @Body() dto: UpdateFixtureMatchDto,
  ) {
    return this.fixturesService.updateMatch(idOrSlug, matchId, dto, user);
  }
}
