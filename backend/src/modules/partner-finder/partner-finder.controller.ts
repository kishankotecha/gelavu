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
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { CourtRole } from '../../database/entities/partner-request.entity';
import { PartnerFinderService } from './partner-finder.service';

@ApiTags('Partner Finder')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('partner-finder')
export class PartnerFinderController {
  constructor(private readonly service: PartnerFinderService) {}

  @Get('matches')
  @ApiOperation({ summary: 'Find verified compatible nearby doubles partners' })
  findMatches(
    @CurrentUser('id') userId: string,
    @Query('tournamentId') tournamentId?: string,
    @Query('category') category?: string,
  ) {
    return this.service.findCompatiblePartners(userId, { tournamentId, category });
  }

  @Get('requests')
  @ApiOperation({ summary: 'List incoming and outgoing doubles partner requests' })
  listRequests(@CurrentUser('id') userId: string) {
    return this.service.listMyRequests(userId);
  }

  @Post('requests')
  @ApiOperation({ summary: 'Send a visual Court Formation invite (zero text leakage)' })
  sendRequest(
    @CurrentUser('id') userId: string,
    @Body()
    body: {
      recipientId: string;
      tournamentId?: string;
      category?: string;
      courtRole?: CourtRole;
      message?: string;
    },
  ) {
    return this.service.sendRequest(userId, body);
  }

  @Patch('requests/:id/respond')
  @ApiOperation({ summary: 'Accept or decline a doubles partner invite' })
  respond(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() body: { action: 'ACCEPTED' | 'DECLINED' },
  ) {
    return this.service.respondToRequest(userId, id, body.action);
  }

  @Post('requests/:id/cancel')
  @ApiOperation({ summary: 'Cancel a pending outgoing partner invite' })
  cancel(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.service.cancelRequest(userId, id);
  }

  @Post('requests/:id/pay-share')
  @ApiOperation({ summary: 'Pay 50% split-pay share or cover remaining 50% to lock duo into tournament' })
  payShare(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() body: { mode?: 'HALF' | 'COVER_REMAINING' },
  ) {
    return this.service.payShare(userId, id, body.mode || 'HALF');
  }

  @Post('requests/:id/refund-or-rematch')
  @ApiOperation({ summary: 'Release 50% payment as rematch credit or instant refund if partner backs out' })
  refundOrRematch(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() body: { choice: 'REMATCH_CREDIT' | 'INSTANT_REFUND' },
  ) {
    return this.service.refundOrRematch(userId, id, body.choice || 'REMATCH_CREDIT');
  }
}
