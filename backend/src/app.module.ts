import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { typeOrmAsyncConfig } from './config/database.config';
import { AuthModule } from './modules/auth/auth.module';
import { BossModule } from './modules/boss/boss.module';
import { FeedbackModule } from './modules/feedback/feedback.module';
import { MatchesModule } from './modules/matches/matches.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { PartnerFinderModule } from './modules/partner-finder/partner-finder.module';
import { ReferenceModule } from './modules/reference/reference.module';
import { SupportModule } from './modules/support/support.module';
import { TournamentsModule } from './modules/tournaments/tournaments.module';
import { UsersModule } from './modules/users/users.module';
import { WalletModule } from './modules/wallet/wallet.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
    }),
    TypeOrmModule.forRootAsync(typeOrmAsyncConfig),
    AuthModule,
    BossModule,
    FeedbackModule,
    NotificationsModule,
    PartnerFinderModule,
    ReferenceModule,
    UsersModule,
    TournamentsModule,
    MatchesModule,
    WalletModule,
    SupportModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
