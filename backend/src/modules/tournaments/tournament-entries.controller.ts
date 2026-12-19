import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  BulkCreateEntriesDto,
  CreateTournamentEntryDto,
  UpdateTournamentEntryDto,
} from './dto/entries.dto';
import { TournamentEntriesService } from './tournament-entries.service';

@ApiTags('Tournament Entries')
@Controller('tournaments/:idOrSlug/entries')
export class TournamentEntriesController {
  constructor(private readonly entriesService: TournamentEntriesService) {}

  @Get()
  @ApiOperation({ summary: 'List all player entries for a tournament' })
  list(@Param('idOrSlug') idOrSlug: string) {
    return this.entriesService.listEntries(idOrSlug);
  }

  @Get('slots')
  @ApiOperation({ summary: 'Get team-wise & player-wise slot breakdown + expansion requests' })
  slots(@Param('idOrSlug') idOrSlug: string) {
    return this.entriesService.getSlotSummary(idOrSlug);
  }

  @Post('slot-request')
  @ApiOperation({ summary: 'Host: request Boss permission to increase max slots for a division' })
  requestSlots(
    @Param('idOrSlug') idOrSlug: string,
    @Body() body: { categoryId: string; requestedMaxSlots: number; reason: string },
  ) {
    return this.entriesService.requestSlotExpansion(idOrSlug, body);
  }

  @Post()
  @ApiOperation({ summary: 'Host: manually register a player entry' })
  create(
    @Param('idOrSlug') idOrSlug: string,
    @Body() dto: CreateTournamentEntryDto,
  ) {
    return this.entriesService.addEntry(idOrSlug, dto);
  }

  @Post('bulk')
  @ApiOperation({ summary: 'Host: bulk import player entries (Excel / OCR)' })
  bulkCreate(
    @Param('idOrSlug') idOrSlug: string,
    @Body() dto: BulkCreateEntriesDto,
  ) {
    return this.entriesService.addBulkEntries(idOrSlug, dto.entries);
  }

  @Patch(':entryId')
  @ApiOperation({ summary: 'Host: update a player entry status or partner' })
  update(
    @Param('idOrSlug') idOrSlug: string,
    @Param('entryId') entryId: string,
    @Body() dto: UpdateTournamentEntryDto,
  ) {
    return this.entriesService.updateEntry(idOrSlug, entryId, dto);
  }

  @Post('reset')
  @ApiOperation({ summary: 'Host: clear/reset all entries for a tournament' })
  reset(@Param('idOrSlug') idOrSlug: string) {
    return this.entriesService.resetEntries(idOrSlug);
  }

  @Delete(':entryId')
  @ApiOperation({ summary: 'Host: remove a player entry from the roster' })
  remove(
    @Param('idOrSlug') idOrSlug: string,
    @Param('entryId') entryId: string,
  ) {
    return this.entriesService.removeEntry(idOrSlug, entryId);
  }
}
