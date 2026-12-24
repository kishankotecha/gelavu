import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../../database/entities/user.entity';
import { PlayerProfile } from '../../database/entities/player-profile.entity';
import { HostProfile } from '../../database/entities/host-profile.entity';
import { City } from '../../database/entities/city.entity';
import { Fixture } from '../../database/entities/fixture.entity';
import { Registration } from '../../database/entities/registration.entity';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { PricingModule } from '../pricing/pricing.module';

@Module({
  imports: [
    PricingModule,
    TypeOrmModule.forFeature([User, PlayerProfile, HostProfile, City, Registration, Fixture]),
  ],
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}
