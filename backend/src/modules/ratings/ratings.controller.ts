import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SubmitHostRatingsDto, SubmitPartnerRatingDto } from './dto/ratings.dto';
import { RatingsService } from './ratings.service';

@ApiTags('Player Skill Ratings')
@Controller()
export class RatingsController {
  constructor(private readonly ratings: RatingsService) {}

  @Get('ai/status')
  @ApiOperation({ summary: 'Whether a real LLM is configured for Gelavu' })
  aiStatus() {
    const status = this.ratings.llmStatus();
    return { configured: Boolean(status?.configured) };
  }

  @Get('tournaments/:idOrSlug/ratings/board')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Host: optional post-play player rating board' })
  hostBoard(
    @CurrentUser('id') userId: string,
    @Param('idOrSlug') idOrSlug: string,
  ) {
    return this.ratings.getHostBoard(userId, idOrSlug);
  }

  @Post('tournaments/:idOrSlug/ratings/host')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Host: save 1–5 skill ratings for watched players' })
  submitHost(
    @CurrentUser('id') userId: string,
    @Param('idOrSlug') idOrSlug: string,
    @Body() dto: SubmitHostRatingsDto,
  ) {
    return this.ratings.submitHostRatings(userId, idOrSlug, dto);
  }

  @Get('tournaments/:idOrSlug/ratings/partner-board')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Player: optional doubles partner rating prompt' })
  partnerBoard(
    @CurrentUser('id') userId: string,
    @Param('idOrSlug') idOrSlug: string,
  ) {
    return this.ratings.getPartnerBoard(userId, idOrSlug);
  }

  @Post('tournaments/:idOrSlug/ratings/partner')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Player: rate doubles partner after play' })
  submitPartner(
    @CurrentUser('id') userId: string,
    @Param('idOrSlug') idOrSlug: string,
    @Body() dto: SubmitPartnerRatingDto,
  ) {
    return this.ratings.submitPartnerRating(userId, idOrSlug, dto);
  }
}
