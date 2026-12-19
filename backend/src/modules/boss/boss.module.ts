import { Module } from '@nestjs/common';
import { FeedbackModule } from '../feedback/feedback.module';
import { WalletModule } from '../wallet/wallet.module';
import { BossController } from './boss.controller';
import { BossService } from './boss.service';

@Module({
  imports: [FeedbackModule, WalletModule],
  controllers: [BossController],
  providers: [BossService],
})
export class BossModule {}
