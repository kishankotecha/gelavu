import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Tournament } from '../../database/entities/tournament.entity';
import { TournamentCategory } from '../../database/entities/tournament-category.entity';
import { Registration } from '../../database/entities/registration.entity';
import { Draw } from '../../database/entities/draw.entity';
import { Fixture } from '../../database/entities/fixture.entity';
import { Court } from '../../database/entities/court.entity';
import { CourtAccessToken } from '../../database/entities/court-access-token.entity';
import { City } from '../../database/entities/city.entity';
import { Sport } from '../../database/entities/sport.entity';
import { User } from '../../database/entities/user.entity';
import { PlayerProfile } from '../../database/entities/player-profile.entity';
import { Payment } from '../../database/entities/payment.entity';
import { WalletTransaction } from '../../database/entities/wallet-transaction.entity';
import { RatingsModule } from '../ratings/ratings.module';
import { PricingModule } from '../pricing/pricing.module';
import { TournamentsController } from './tournaments.controller';
import { TournamentsService } from './tournaments.service';
import { TournamentEntriesController } from './tournament-entries.controller';
import { TournamentEntriesService } from './tournament-entries.service';
import { TournamentFixturesController } from './tournament-fixtures.controller';
import { TournamentFixturesService } from './tournament-fixtures.service';
import { TournamentCourtsController } from './tournament-courts.controller';
import { TournamentCourtsService } from './tournament-courts.service';

@Module({
  imports: [
    RatingsModule,
    PricingModule,
    TypeOrmModule.forFeature([
      Tournament,
      TournamentCategory,
      Registration,
      Draw,
      Fixture,
      Court,
      CourtAccessToken,
      City,
      Sport,
      User,
      PlayerProfile,
      Payment,
      WalletTransaction,
    ]),
  ],
  controllers: [
    TournamentsController,
    TournamentEntriesController,
    TournamentFixturesController,
    TournamentCourtsController,
  ],
  providers: [
    TournamentsService,
    TournamentEntriesService,
    TournamentFixturesService,
    TournamentCourtsService,
  ],
  exports: [
    TournamentsService,
    TournamentEntriesService,
    TournamentFixturesService,
    TournamentCourtsService,
  ],
})
export class TournamentsModule {}
