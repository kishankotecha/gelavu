import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PlayerPriceException } from '../../database/entities/player-price-exception.entity';
import { PricingOffer } from '../../database/entities/pricing-offer.entity';
import { PricingSettings } from '../../database/entities/pricing-settings.entity';
import { Registration } from '../../database/entities/registration.entity';
import { Tournament } from '../../database/entities/tournament.entity';
import { TournamentCategory } from '../../database/entities/tournament-category.entity';
import { User } from '../../database/entities/user.entity';
import { PricingBossController } from './pricing-boss.controller';
import { PricingController } from './pricing.controller';
import { PricingService } from './pricing.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PricingSettings,
      PricingOffer,
      PlayerPriceException,
      Tournament,
      TournamentCategory,
      Registration,
      User,
    ]),
  ],
  controllers: [PricingController, PricingBossController],
  providers: [PricingService],
  exports: [PricingService],
})
export class PricingModule {}
