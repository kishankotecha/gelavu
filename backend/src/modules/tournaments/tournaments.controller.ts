import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CreateTournamentDto,
  UpdateTournamentDto,
} from './dto/create-tournament.dto';
import { PlayerRegisterDto } from './dto/player-register.dto';
import { TournamentsService } from './tournaments.service';
import { TournamentEntriesService } from './tournament-entries.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../../database/entities/user.entity';
import { assertAdmin, requireUser } from './access.helper';

@ApiTags('Tournaments')
@Controller('tournaments')
export class TournamentsController {
  constructor(
    private readonly tournamentsService: TournamentsService,
    private readonly entriesService: TournamentEntriesService,
  ) {}

  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Get tournaments (public, host, archived, or admin)' })
  list(
    @CurrentUser() user: User | undefined,
    @Query('archived') archived?: string,
    @Query('scope') scope?: string,
    @Query('sport') sport?: string,
    @Query('city') city?: string,
    @Query('search') search?: string,
  ) {
    if (archived === '1' || archived === 'true') {
      assertAdmin(user);
      return this.tournamentsService.list('archived');
    }
    if (scope === 'admin') {
      assertAdmin(user);
      return this.tournamentsService.list('admin');
    }
    if (scope === 'host') {
      const actor = requireUser(user);
      return this.tournamentsService.list('host', actor.id, actor.roles?.includes('ADMIN'));
    }
    return this.tournamentsService.list('public', undefined, false, {
      sport,
      city,
      search,
    });
  }

  @Get('host/payouts')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Host: get Razorpay collections, escrow & settlement payouts' })
  getHostPayouts(@CurrentUser() user: User) {
    return this.tournamentsService.getHostPayouts(user.id, user.roles?.includes('ADMIN'));
  }

  @Get(':idOrSlug')
  @ApiOperation({ summary: 'Get tournament by ID or slug' })
  getOne(@Param('idOrSlug') idOrSlug: string) {
    return this.tournamentsService.getByIdOrSlug(idOrSlug);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create and publish a tournament' })
  create(@Body() dto: CreateTournamentDto, @CurrentUser() user: User) {
    return this.tournamentsService.create(dto, user.id);
  }

  @Post(':idOrSlug/register')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Player: confirm a paid Public Circuit registration' })
  registerPlayer(
    @Param('idOrSlug') idOrSlug: string,
    @CurrentUser() user: User,
    @Body() dto: PlayerRegisterDto,
  ) {
    return this.entriesService.registerPaidPlayer(idOrSlug, user, dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update tournament by ID' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateTournamentDto,
    @CurrentUser() user: User,
  ) {
    return this.tournamentsService.updateById(id, dto, user);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Soft delete tournament by ID' })
  softDelete(@Param('id') id: string, @CurrentUser() user: User) {
    return this.tournamentsService.softDeleteById(id, user);
  }

  @Post(':id/restore')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Restore soft-deleted tournament by ID' })
  restore(@Param('id') id: string, @CurrentUser() user: User) {
    return this.tournamentsService.restoreById(id, user);
  }

  @Post(':id/room-pass')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Host: pay Private Room Pass for offline/host-added events' })
  payRoomPass(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body()
    body?: {
      paymentMethod?: string;
      razorpayPaymentId?: string;
      razorpayOrderId?: string;
      razorpaySignature?: string;
    },
  ) {
    return this.tournamentsService.payRoomPass(id, user, body);
  }

  @Post(':id/approve')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: approve tournament to go live' })
  approve(@Param('id') id: string, @CurrentUser() user: User) {
    assertAdmin(user);
    return this.tournamentsService.approveById(id);
  }

  @Post(':id/reject')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: reject tournament submission' })
  reject(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() body?: { reason?: string },
  ) {
    assertAdmin(user);
    return this.tournamentsService.rejectById(id, body?.reason);
  }
}
