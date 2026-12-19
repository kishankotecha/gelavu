import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { WalletTxType } from '../../database/entities/wallet-transaction.entity';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WalletService } from './wallet.service';

@ApiTags('Wallet')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('wallet')
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get my Gelavu Wallet balance and transaction history' })
  getMyWallet(@CurrentUser('id') userId: string) {
    return this.walletService.getMyWallet(userId);
  }

  @Post('pay-entry')
  @ApiOperation({ summary: 'Pay tournament entry fee using Gelavu Wallet (0% gateway fee)' })
  payEntry(
    @CurrentUser('id') userId: string,
    @Body()
    body: {
      amount: number;
      tournamentSlug: string;
      category?: string;
      idempotencyKey?: string;
    },
  ) {
    const refId =
      body.idempotencyKey?.trim() ||
      `WALLET-${body.tournamentSlug}-${body.category || 'OPEN'}-${Math.floor(Date.now() / 10000)}`;
    return this.walletService.debitWallet(
      userId,
      body.amount,
      WalletTxType.ENTRY_DEBIT,
      `Entry for ${body.tournamentSlug}${body.category ? ` (${body.category})` : ''}`,
      refId,
    );
  }
}
