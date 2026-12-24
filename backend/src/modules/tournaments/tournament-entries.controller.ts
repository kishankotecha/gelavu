import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  BulkCreateEntriesDto,
  CreateTournamentEntryDto,
  UpdateTournamentEntryDto,
} from './dto/entries.dto';
import { TournamentEntriesService } from './tournament-entries.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../../database/entities/user.entity';

@ApiTags('Tournament Entries')
@Controller('tournaments/:idOrSlug/entries')
export class TournamentEntriesController {
  constructor(private readonly entriesService: TournamentEntriesService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Host: list all player entries for a tournament' })
  list(@Param('idOrSlug') idOrSlug: string, @CurrentUser() user: User) {
    return this.entriesService.listEntries(idOrSlug, user);
  }

  @Get('public-roster')
  @ApiOperation({ summary: 'Public confirmed names only, no contact details' })
  publicRoster(@Param('idOrSlug') idOrSlug: string) {
    return this.entriesService.listPublicRoster(idOrSlug);
  }

  @Get('slots')
  @ApiOperation({ summary: 'Get team-wise & player-wise slot breakdown' })
  slots(@Param('idOrSlug') idOrSlug: string) {
    return this.entriesService.getSlotSummary(idOrSlug);
  }

  @Post('slot-request')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Host: request Boss permission to increase max slots for a division' })
  requestSlots(
    @Param('idOrSlug') idOrSlug: string,
    @CurrentUser() user: User,
    @Body() body: { categoryId: string; requestedMaxSlots: number; reason: string },
  ) {
    return this.entriesService.requestSlotExpansion(idOrSlug, body, user);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Host: manually register a player entry' })
  create(
    @Param('idOrSlug') idOrSlug: string,
    @CurrentUser() user: User,
    @Body() dto: CreateTournamentEntryDto,
  ) {
    return this.entriesService.addEntry(idOrSlug, dto, user);
  }

  @Post('bulk')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Host: bulk import player entries (Excel / OCR)' })
  bulkCreate(
    @Param('idOrSlug') idOrSlug: string,
    @CurrentUser() user: User,
    @Body() dto: BulkCreateEntriesDto,
  ) {
    return this.entriesService.addBulkEntries(idOrSlug, dto.entries, user);
  }

  @Patch(':entryId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Host: update a player entry status or partner' })
  update(
    @Param('idOrSlug') idOrSlug: string,
    @Param('entryId') entryId: string,
    @CurrentUser() user: User,
    @Body() dto: UpdateTournamentEntryDto,
  ) {
    return this.entriesService.updateEntry(idOrSlug, entryId, dto, user);
  }

  @Post('reset')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Host: clear/reset all entries for a tournament' })
  reset(@Param('idOrSlug') idOrSlug: string, @CurrentUser() user: User) {
    return this.entriesService.resetEntries(idOrSlug, user);
  }

  @Delete(':entryId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Host: remove a player entry from the roster' })
  remove(
    @Param('idOrSlug') idOrSlug: string,
    @Param('entryId') entryId: string,
    @CurrentUser() user: User,
  ) {
    return this.entriesService.removeEntry(idOrSlug, entryId, user);
  }
}
