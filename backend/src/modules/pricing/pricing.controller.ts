import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard';
import { User } from '../../database/entities/user.entity';
import { PricingService } from './pricing.service';

@ApiTags('Pricing')
@Controller('pricing')
export class PricingController {
  constructor(private readonly pricingService: PricingService) {}

  @Get('host-quote')
  @ApiOperation({ summary: 'Host plan quote with Boss offers on Gelavu-owned charges only' })
  hostQuote(
    @Query('product') product?: string,
    @Query('tournamentId') tournamentId?: string,
  ) {
    return this.pricingService.hostPlanQuote({
      product: (product || 'HOST_STUDIO') as 'HOST_STUDIO' | 'PRIVATE_ROOM_PASS' | 'FEATURED_LISTING',
      tournamentId,
    });
  }

  @Get('quote')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Public player checkout quote. Convenience fee is never cut by offers.' })
  quote(
    @Query('tournamentId') tournamentId?: string,
    @Query('slug') slug?: string,
    @Query('category') category?: string,
    @Req() req?: { user?: User | null },
  ) {
    return this.pricingService.quote({
      tournamentId,
      slug,
      category,
      playerUserId: req?.user?.id,
      playerEmail: req?.user?.email,
    });
  }
}
