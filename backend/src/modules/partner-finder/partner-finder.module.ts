import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PartnerRequest } from '../../database/entities/partner-request.entity';
import { Tournament } from '../../database/entities/tournament.entity';
import { TournamentCategory } from '../../database/entities/tournament-category.entity';
import { User } from '../../database/entities/user.entity';
import { PartnerFinderController } from './partner-finder.controller';
import { PartnerFinderService } from './partner-finder.service';

@Module({
  imports: [TypeOrmModule.forFeature([User, PartnerRequest, Tournament, TournamentCategory])],
  controllers: [PartnerFinderController],
  providers: [PartnerFinderService],
  exports: [PartnerFinderService],
})
export class PartnerFinderModule {}
