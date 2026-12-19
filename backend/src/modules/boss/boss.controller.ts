import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  FeedbackBossStatus,
  FeedbackProblemCategory,
  FeedbackRoleSource,
  FeedbackSentiment,
} from '../../database/entities/feedback.entity';
import { KycStatus } from '../../database/entities/host-profile.entity';
import { PlayingLevel } from '../../database/entities/player-profile.entity';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { BossService } from './boss.service';

@ApiTags('Boss Operations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('boss')
export class BossController {
  constructor(private readonly bossService: BossService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Categorized platform overview across tournaments, players, hosts, finance & courts' })
  getOverview() {
    return this.bossService.getOverview();
  }

  @Get('players')
  @ApiOperation({ summary: 'List all registered players with ELO, stats & account status' })
  listPlayers(@Query('q') q = '', @Query('status') status = 'ALL') {
    return this.bossService.listPlayers(q, status);
  }

  @Patch('players/:userId')
  @ApiOperation({ summary: 'Suspend/activate player, toggle verified badge, or adjust ELO/tier' })
  updatePlayer(
    @Param('userId') userId: string,
    @Body()
    body: {
      isActive?: boolean;
      isVerified?: boolean;
      rating?: number;
      playingLevel?: PlayingLevel;
    },
  ) {
    return this.bossService.updatePlayerControl(userId, body);
  }

  @Get('hosts')
  @ApiOperation({ summary: 'List all host profiles with KYC, bank & tournament counts' })
  listHosts() {
    return this.bossService.listHosts();
  }

  @Patch('hosts/:userId/kyc')
  @ApiOperation({ summary: 'Approve/reject host KYC or suspend/activate host account' })
  updateHostKyc(
    @Param('userId') userId: string,
    @Body() body: { kycStatus?: KycStatus; isActive?: boolean },
  ) {
    return this.bossService.updateHostKyc(userId, body);
  }

  @Get('payments')
  @ApiOperation({ summary: 'List Razorpay payments, escrow summary & host payouts' })
  listPayments() {
    return this.bossService.listPaymentsAndEscrow();
  }

  @Post('payments/tournaments/:tournamentId/settle')
  @ApiOperation({ summary: 'Settle tournament escrow to host with strict over-payout & KYC checks' })
  settleTournament(
    @Param('tournamentId') tournamentId: string,
    @Body() body: { amount: number; referenceId: string },
  ) {
    return this.bossService.settleTournamentEscrow(tournamentId, body);
  }

  @Post('payments/payouts/:payoutId/release')
  @ApiOperation({ summary: 'Release a pending host payout from Razorpay escrow' })
  releasePayout(
    @Param('payoutId') payoutId: string,
    @Body() body: { referenceId?: string },
  ) {
    return this.bossService.releasePayout(payoutId, body.referenceId);
  }

  @Get('disputes')
  @ApiOperation({ summary: 'List flagged match issues & contested walkovers' })
  listDisputes() {
    return this.bossService.listDisputes();
  }

  @Post('disputes/:tournamentId/:matchId/resolve')
  @ApiOperation({ summary: 'Resolve a flagged match dispute with optional score/winner override' })
  resolveDispute(
    @Param('tournamentId') tournamentId: string,
    @Param('matchId') matchId: string,
    @Body() body: { winner?: string; score?: string },
  ) {
    return this.bossService.resolveDispute(tournamentId, matchId, body);
  }

  @Get('slot-requests')
  @ApiOperation({ summary: 'List Host requests to expand team/player slot limits' })
  listSlotRequests() {
    return this.bossService.listSlotRequests();
  }

  @Post('slot-requests/:tournamentId/:requestId/decide')
  @ApiOperation({ summary: 'Boss: approve or reject a Host slot expansion request' })
  decideSlotRequest(
    @Param('tournamentId') tournamentId: string,
    @Param('requestId') requestId: string,
    @Body() body: { action: 'APPROVE' | 'REJECT'; note?: string },
  ) {
    return this.bossService.decideSlotRequest(tournamentId, requestId, body);
  }

  @Get('analytics')
  @ApiOperation({ summary: 'Day-wise and month-wise growth, active users & happiness analytics' })
  getAnalytics(@Query('days') days = '14', @Query('months') months = '6') {
    return this.bossService.getGrowthAndHappinessAnalytics(
      Math.min(60, Math.max(7, Number(days) || 14)),
      Math.min(12, Math.max(3, Number(months) || 6)),
    );
  }

  @Get('feedback')
  @ApiOperation({ summary: 'Categorized Player & Host feedback with tournament/host scorecard' })
  listFeedback(
    @Query('role') role?: FeedbackRoleSource | 'ALL',
    @Query('sentiment') sentiment?: FeedbackSentiment | 'ALL',
    @Query('category') category?: FeedbackProblemCategory | 'ALL',
    @Query('tournamentId') tournamentId?: string,
  ) {
    return this.bossService.listCategorizedFeedback({
      role,
      sentiment,
      category,
      tournamentId,
    });
  }

  @Patch('feedback/:feedbackId')
  @ApiOperation({ summary: 'Boss: acknowledge or resolve user feedback with internal note' })
  updateFeedback(
    @Param('feedbackId') feedbackId: string,
    @Body() body: { bossStatus?: FeedbackBossStatus; bossNote?: string },
  ) {
    return this.bossService.updateFeedbackStatus(feedbackId, body);
  }

  @Get('wallets')
  @ApiOperation({ summary: 'Boss: inspect Gelavu Wallet float, refunds & player balances' })
  getWallets() {
    return this.bossService.getWalletsOverview();
  }

  @Post('wallets/:userId/adjust')
  @ApiOperation({ summary: 'Boss: credit or debit a player Gelavu Wallet' })
  adjustWallet(
    @Param('userId') userId: string,
    @Body() body: { action: 'CREDIT' | 'DEBIT'; amount: number; reason: string },
  ) {
    return this.bossService.adjustPlayerWallet(userId, body);
  }
}
