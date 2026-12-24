import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { BadRequestException } from '@nestjs/common';
import { WalletTxType } from '../../database/entities/wallet-transaction.entity';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { User } from '../../database/entities/user.entity';
import { PricingService } from '../pricing/pricing.service';
import { TournamentEntriesService } from '../tournaments/tournament-entries.service';
import { WalletService } from './wallet.service';

@ApiTags('Wallet')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('wallet')
export class WalletController {
  constructor(
    private readonly walletService: WalletService,
    private readonly pricingService: PricingService,
    private readonly entriesService: TournamentEntriesService,
  ) {}

  @Get('me')
  @ApiOperation({ summary: 'Get my Gelavu Wallet balance and transaction history' })
  getMyWallet(@CurrentUser('id') userId: string) {
    return this.walletService.getMyWallet(userId);
  }

  @Post('pay-entry')
  @ApiOperation({ summary: 'Pay tournament entry fee using Gelavu Wallet (0% gateway fee)' })
  async payEntry(
    @CurrentUser() user: User,
    @Body()
    body: {
      amount?: number;
      tournamentSlug: string;
      category?: string;
      partnerName?: string;
      partnerPhone?: string;
      idempotencyKey?: string;
    },
  ) {
    if (!body.tournamentSlug?.trim()) {
      throw new BadRequestException('Tournament slug is required.');
    }
    if (!body.category?.trim()) {
      throw new BadRequestException('Category is required.');
    }
    const quote = await this.pricingService.quote({
      slug: body.tournamentSlug,
      category: body.category,
      playerUserId: user.id,
      playerEmail: user.email,
    });
    if (quote.lockedPaidAmount != null) {
      throw new BadRequestException(
        'This player already has a confirmed paid registration. Paid amount stays locked.',
      );
    }
    const refId =
      body.idempotencyKey?.trim() ||
      `WALLET-${body.tournamentSlug}-${body.category || 'OPEN'}-${Math.floor(Date.now() / 10000)}`;
    if (quote.total <= 0) {
      const registration = await this.entriesService.registerPaidPlayer(body.tournamentSlug, user, {
        category: body.category,
        partnerName: body.partnerName,
        partnerPhone: body.partnerPhone,
        paymentMethod: 'WALLET',
        walletTransactionId: undefined,
      });
      return {
        debited: true,
        complimentary: true,
        quotedTotal: 0,
        transactionId: refId,
        registrationId: registration.registrationId,
        balance: (await this.walletService.getMyWallet(user.id)).balance,
      };
    }
    const result = await this.walletService.debitWallet(
      user.id,
      quote.total,
      WalletTxType.ENTRY_DEBIT,
      `Entry for ${body.tournamentSlug}${body.category ? ` (${body.category})` : ''}`,
      refId,
    );
    try {
      const registration = await this.entriesService.registerPaidPlayer(body.tournamentSlug, user, {
        category: body.category,
        partnerName: body.partnerName,
        partnerPhone: body.partnerPhone,
        paymentMethod: 'WALLET',
        walletTransactionId: result.transactionId,
      });
      return { ...result, quotedTotal: quote.total, registrationId: registration.registrationId };
    } catch (error) {
      await this.walletService.creditWallet(
        user.id,
        quote.total,
        WalletTxType.REFUND_CREDIT,
        `Refund: entry could not be confirmed for ${body.tournamentSlug}`,
        `REFUND-${result.transactionId}`,
      );
      throw error;
    }
  }
}
