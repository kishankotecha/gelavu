import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PlayerPriceException } from '../../database/entities/player-price-exception.entity';
import { PricingOffer } from '../../database/entities/pricing-offer.entity';
import { PricingSettings } from '../../database/entities/pricing-settings.entity';
import { PricingService } from './pricing.service';

@ApiTags('Boss Pricing')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('boss/pricing')
export class PricingBossController {
  constructor(private readonly pricingService: PricingService) {}

  @Get('settings')
  @ApiOperation({ summary: 'Boss: read platform player-fee bands and host product prices' })
  getSettings() {
    return this.pricingService.getSettings();
  }

  @Patch('settings')
  @ApiOperation({ summary: 'Boss: update platform pricing defaults' })
  updateSettings(@Body() body: Partial<PricingSettings>) {
    return this.pricingService.updateSettings(body);
  }

  @Get('tournaments')
  @ApiOperation({ summary: 'Boss: list per-tournament entry and player-fee controls' })
  listTournaments() {
    return this.pricingService.listTournamentPricing();
  }

  @Patch('tournaments/:id')
  @ApiOperation({ summary: 'Boss: override tournament player fee and category entry fees' })
  updateTournament(
    @Param('id') id: string,
    @Body()
    body: {
      playerFeeOverride?: number | null;
      categories?: Array<{ id: string; entryFee: number }>;
    },
  ) {
    return this.pricingService.updateTournamentPricing(id, body);
  }

  @Get('offers')
  listOffers() {
    return this.pricingService.listOffers();
  }

  @Post('offers')
  createOffer(@Body() body: Partial<PricingOffer>) {
    return this.pricingService.createOffer(body);
  }

  @Patch('offers/:id')
  updateOffer(@Param('id') id: string, @Body() body: Partial<PricingOffer>) {
    return this.pricingService.updateOffer(id, body);
  }

  @Get('exceptions')
  listExceptions(@Query('tournamentId') tournamentId?: string) {
    return this.pricingService.listExceptions(tournamentId);
  }

  @Post('exceptions')
  createException(@Body() body: Partial<PlayerPriceException>) {
    return this.pricingService.createException(body);
  }

  @Patch('exceptions/:id')
  updateException(
    @Param('id') id: string,
    @Body() body: Partial<PlayerPriceException>,
  ) {
    return this.pricingService.updateException(id, body);
  }

  @Get('cases')
  @ApiOperation({ summary: 'Boss: pricing worst-case playbook and live incidents' })
  cases() {
    return this.pricingService.getCaseDesk();
  }

  @Get('quote')
  previewQuote(
    @Query('tournamentId') tournamentId?: string,
    @Query('slug') slug?: string,
    @Query('category') category?: string,
    @Query('playerId') playerId?: string,
    @Query('email') email?: string,
  ) {
    return this.pricingService.quote({
      tournamentId,
      slug,
      category,
      playerUserId: playerId,
      playerEmail: email,
    });
  }
}
