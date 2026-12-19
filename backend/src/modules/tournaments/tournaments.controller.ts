import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CreateTournamentDto,
  UpdateTournamentDto,
} from './dto/create-tournament.dto';
import { Payment, PaymentStatus } from '../../database/entities/payment.entity';
import { Payout, PayoutStatus } from '../../database/entities/payout.entity';
import { TournamentsService } from './tournaments.service';

@ApiTags('Tournaments')
@Controller('tournaments')
export class TournamentsController {
  constructor(private readonly tournamentsService: TournamentsService) {}

  @Get()
  @ApiOperation({ summary: 'Get tournaments (public, host, archived, or admin)' })
  list(
    @Query('archived') archived?: string,
    @Query('scope') scope?: string,
  ) {
    if (archived === '1' || archived === 'true') {
      return this.tournamentsService.list('archived');
    }
    if (scope === 'admin') return this.tournamentsService.list('admin');
    if (scope === 'host') return this.tournamentsService.list('host');
    return this.tournamentsService.list('public');
  }

  @Get('host/payouts')
  @ApiOperation({ summary: 'Host: get Razorpay collections, escrow & settlement payouts' })
  getHostPayouts(@Req() req: { user?: { id?: string } }) {
    return this.tournamentsService.getHostPayouts(req.user?.id);
  }

  @Get(':idOrSlug')
  @ApiOperation({ summary: 'Get tournament by ID or slug' })
  getOne(@Param('idOrSlug') idOrSlug: string) {
    return this.tournamentsService.getByIdOrSlug(idOrSlug);
  }

  @Post()
  @ApiOperation({ summary: 'Create and publish a tournament' })
  create(
    @Body() dto: CreateTournamentDto,
    @Req() req: { user?: { id?: string } },
  ) {
    return this.tournamentsService.create(dto, req.user?.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update tournament by ID' })
  update(@Param('id') id: string, @Body() dto: UpdateTournamentDto) {
    return this.tournamentsService.updateById(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete tournament by ID' })
  softDelete(@Param('id') id: string) {
    return this.tournamentsService.softDeleteById(id);
  }

  @Post(':id/restore')
  @ApiOperation({ summary: 'Restore soft-deleted tournament by ID' })
  restore(@Param('id') id: string) {
    return this.tournamentsService.restoreById(id);
  }

  @Post(':id/approve')
  @ApiOperation({ summary: 'Admin: approve tournament to go live' })
  approve(@Param('id') id: string) {
    return this.tournamentsService.approveById(id);
  }

  @Post(':id/reject')
  @ApiOperation({ summary: 'Admin: reject tournament submission' })
  reject(@Param('id') id: string, @Body() body?: { reason?: string }) {
    return this.tournamentsService.rejectById(id, body?.reason);
  }
}
