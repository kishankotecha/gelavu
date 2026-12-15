import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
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
  @ApiOperation({ summary: 'Run impartial cryptographic partner picker wheel draw' })
  pickerWheel(
    @Param('idOrSlug') idOrSlug: string,
    @Body() dto: PickerWheelDrawDto,
  ) {
    return this.fixturesService.runPickerWheelDraw(idOrSlug, dto);
  }

  @Post(':idOrSlug/fixtures/generate')
  @ApiOperation({ summary: 'Generate seeded pools & knockout fixtures' })
  generate(
    @Param('idOrSlug') idOrSlug: string,
    @Body() dto: GenerateFixturesDto,
  ) {
    return this.fixturesService.generateFixtures(idOrSlug, dto);
  }

  @Patch(':idOrSlug/fixtures/lock')
  @ApiOperation({ summary: 'Lock or unlock official tournament draw' })
  lock(@Param('idOrSlug') idOrSlug: string, @Body() dto: LockFixturesDto) {
    return this.fixturesService.setLock(idOrSlug, dto);
  }

  @Patch(':idOrSlug/fixtures/round-rules')
  @ApiOperation({ summary: 'Host: set scoring format (e.g. 15x3 or 21x3) for an entire round' })
  updateRoundRules(
    @Param('idOrSlug') idOrSlug: string,
    @Body()
    dto: { category: string; round: string; pointsPerSet: 11 | 15 | 21; bestOfSets: 1 | 3 },
  ) {
    return this.fixturesService.updateRoundScoringRules(idOrSlug, dto);
  }

  @Post(':idOrSlug/fixtures/match/:matchId/qr')
  @ApiOperation({ summary: 'Host: generate/assign per-match Umpire QR code' })
  generateMatchQr(
    @Param('idOrSlug') idOrSlug: string,
    @Param('matchId') matchId: string,
    @Body() dto: MatchQrDto,
  ) {
    return this.fixturesService.generateMatchQr(idOrSlug, matchId, dto);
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
  @ApiOperation({ summary: 'Host: transfer active match to a new referee without losing points' })
  transferReferee(
    @Param('idOrSlug') idOrSlug: string,
    @Param('matchId') matchId: string,
    @Body() dto: TransferRefereeDto,
  ) {
    return this.fixturesService.transferReferee(idOrSlug, matchId, dto);
  }

  @Patch(':idOrSlug/fixtures/match/:matchId')
  @ApiOperation({ summary: 'Update a fixture match score, winner, or court' })
  updateMatch(
    @Param('idOrSlug') idOrSlug: string,
    @Param('matchId') matchId: string,
    @Body() dto: UpdateFixtureMatchDto,
  ) {
    return this.fixturesService.updateMatch(idOrSlug, matchId, dto);
  }
}
