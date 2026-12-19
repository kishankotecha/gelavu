import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  SupportRoleSource,
  SupportTargetChannel,
  SupportTicketStatus,
} from '../../database/entities/support-ticket.entity';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { SupportService } from './support.service';

@ApiTags('Support & Query Bot')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('support')
export class SupportController {
  constructor(private readonly supportService: SupportService) {}

  @Post('bot')
  @ApiOperation({ summary: 'Ask the Gelavu AI Query Bot (context-aware with live Wallet, KYC & registration status)' })
  askBot(
    @CurrentUser('id') userId: string,
    @Body() body: { question: string; roleSource?: SupportRoleSource },
  ) {
    return this.supportService.askQueryBot(
      body.question,
      body.roleSource ?? SupportRoleSource.PLAYER,
      userId,
    );
  }

  @Post('tickets')
  @ApiOperation({ summary: 'Create a live support ticket (notifies Boss & Host via WebSocket)' })
  createTicket(
    @CurrentUser('id') userId: string,
    @Body()
    body: {
      roleSource?: SupportRoleSource;
      targetChannel?: SupportTargetChannel;
      tournamentId?: string | null;
      category?: string;
      subject: string;
      message: string;
    },
  ) {
    return this.supportService.createTicket(userId, body);
  }

  @Get('tickets/mine')
  @ApiOperation({ summary: 'List my submitted support tickets' })
  myTickets(@CurrentUser('id') userId: string) {
    return this.supportService.listMyTickets(userId);
  }

  @Get('tickets/host')
  @ApiOperation({ summary: 'List Host support tickets + Player-to-Host tournament queries' })
  hostTickets(@CurrentUser('id') userId: string) {
    return this.supportService.listHostTickets(userId);
  }

  @Get('boss/tickets')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Boss: list all Player & Host support tickets' })
  bossList(
    @Query('role') role?: string,
    @Query('channel') channel?: string,
    @Query('status') status?: string,
  ) {
    return this.supportService.listAllTicketsForBoss({ role, channel, status });
  }

  @Patch('tickets/:id/reply')
  @ApiOperation({ summary: 'Reply to or resolve a support ticket' })
  reply(
    @Param('id') id: string,
    @CurrentUser() user: { id: string; name?: string; roles?: string[] },
    @Body() body: { text: string; status?: SupportTicketStatus },
  ) {
    const actorRole = user.roles?.includes('ADMIN')
      ? 'BOSS'
      : user.roles?.includes('HOST')
        ? 'HOST'
        : 'PLAYER';
    return this.supportService.replyToTicket(
      id,
      { id: user.id, name: user.name || actorRole, role: actorRole },
      body,
    );
  }

  @Get('boss/tickets/:id/ai-draft')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Boss: generate a context-aware AI draft reply for a support ticket' })
  bossAiDraft(@Param('id') id: string) {
    return this.supportService.generateBossAiDraft(id);
  }
}
