import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  EndMatchDto,
  NotifyPlayersDto,
  StartMatchDto,
} from './dto/match-actions.dto';
import { MatchesService } from './matches.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Matches')
@Controller('matches')
export class MatchesController {
  constructor(private readonly matchesService: MatchesService) {}

  @Post(':matchId/start')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Start match timer and mark court LIVE' })
  startMatch(@Param('matchId') matchId: string, @Body() dto: StartMatchDto) {
    return this.matchesService.startMatch(matchId, dto);
  }

  @Post(':matchId/end')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'End match timer and update AI match pace' })
  endMatch(@Param('matchId') matchId: string, @Body() dto: EndMatchDto) {
    return this.matchesService.endMatch(matchId, dto);
  }

  @Post(':matchId/notify')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Notify players to report to court in 5-10 minutes',
  })
  notifyPlayers(
    @Param('matchId') matchId: string,
    @Body() dto: NotifyPlayersDto,
  ) {
    return this.matchesService.notifyPlayers(matchId, dto);
  }

  @Get('predictions/:tournamentId')
  @ApiOperation({ summary: 'Get AI match pace summary for a tournament' })
  getPredictions(@Param('tournamentId') tournamentId: string) {
    return this.matchesService.getPaceSummary(tournamentId);
  }

  @Get('alerts')
  @ApiOperation({ summary: 'Get active 5-10 min court ready alerts' })
  getAlerts(@Query('tournamentId') tournamentId?: string) {
    return this.matchesService.getAlerts(tournamentId);
  }
}
