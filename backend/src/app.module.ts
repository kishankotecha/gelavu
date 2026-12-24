import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { typeOrmAsyncConfig } from './config/database.config';
import { AiModule } from './modules/ai/ai.module';
import { AuthModule } from './modules/auth/auth.module';
import { BossModule } from './modules/boss/boss.module';
import { RatingsModule } from './modules/ratings/ratings.module';
import { FeedbackModule } from './modules/feedback/feedback.module';
import { MatchesModule } from './modules/matches/matches.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { PartnerFinderModule } from './modules/partner-finder/partner-finder.module';
import { ReferenceModule } from './modules/reference/reference.module';
import { SupportModule } from './modules/support/support.module';
import { TournamentsModule } from './modules/tournaments/tournaments.module';
import { UsersModule } from './modules/users/users.module';
import { WalletModule } from './modules/wallet/wallet.module';
import { PricingModule } from './modules/pricing/pricing.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
    }),
    TypeOrmModule.forRootAsync(typeOrmAsyncConfig),
    AiModule,
    AuthModule,
    BossModule,
    RatingsModule,
    FeedbackModule,
    NotificationsModule,
    PartnerFinderModule,
    ReferenceModule,
    UsersModule,
    TournamentsModule,
    MatchesModule,
    WalletModule,
    SupportModule,
    PricingModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
