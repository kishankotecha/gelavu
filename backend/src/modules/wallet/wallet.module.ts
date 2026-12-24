import { Module } from '@nestjs/common';
import { PricingModule } from '../pricing/pricing.module';
import { TournamentsModule } from '../tournaments/tournaments.module';
import { WalletController } from './wallet.controller';
import { WalletService } from './wallet.service';

@Module({
  imports: [PricingModule, TournamentsModule],
  controllers: [WalletController],
  providers: [WalletService],
  exports: [WalletService],
})
export class WalletModule {}
