import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Fixture } from '../../database/entities/fixture.entity';
import { PlayerProfile } from '../../database/entities/player-profile.entity';
import { PlayerSkillRating } from '../../database/entities/player-skill-rating.entity';
import { Registration } from '../../database/entities/registration.entity';
import { Tournament } from '../../database/entities/tournament.entity';
import { TournamentCategory } from '../../database/entities/tournament-category.entity';
import { RatingsController } from './ratings.controller';
import { RatingsService } from './ratings.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PlayerSkillRating,
      PlayerProfile,
      Tournament,
      TournamentCategory,
      Registration,
      Fixture,
    ]),
  ],
  controllers: [RatingsController],
  providers: [RatingsService],
  exports: [RatingsService],
})
export class RatingsModule {}
