import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { TournamentCourtsService } from './tournament-courts.service';

@ApiTags('Tournament Courts & Umpire Access')
@Controller('tournaments/:idOrSlug/courts')
export class TournamentCourtsController {
  constructor(private readonly courtsService: TournamentCourtsService) {}

  @Get()
  @ApiOperation({ summary: 'List courts, live matches & QR access tokens' })
  list(@Param('idOrSlug') idOrSlug: string) {
    return this.courtsService.listCourts(idOrSlug);
  }

  @Post()
  @ApiOperation({ summary: 'Host: add a new court to the tournament' })
  add(
    @Param('idOrSlug') idOrSlug: string,
    @Body() body: { courtNumber: string; surfaceType?: string },
  ) {
    return this.courtsService.addCourt(idOrSlug, body.courtNumber, body.surfaceType);
  }

  @Post(':courtId/renew')
  @ApiOperation({ summary: 'Host: renew court QR code and security token' })
  renew(@Param('idOrSlug') idOrSlug: string, @Param('courtId') courtId: string) {
    return this.courtsService.renewCourtToken(idOrSlug, courtId);
  }

  @Post(':courtId/revoke')
  @ApiOperation({ summary: 'Host: revoke court QR access token' })
  revoke(@Param('idOrSlug') idOrSlug: string, @Param('courtId') courtId: string) {
    return this.courtsService.revokeCourtToken(idOrSlug, courtId);
  }
}
