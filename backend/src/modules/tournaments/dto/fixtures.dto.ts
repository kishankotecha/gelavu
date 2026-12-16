import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class WheelPlayerDto {
  @ApiProperty()
  @IsString()
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  skillLevel?: string;
}

export class PickerWheelDrawDto {
  @ApiProperty()
  @IsString()
  category: string;

  @ApiProperty({ type: [WheelPlayerDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WheelPlayerDto)
  players: WheelPlayerDto[];
}

export class DrawTeamInputDto {
  @ApiProperty()
  @IsString()
  id: string;

  @ApiProperty()
  @IsString()
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  seed?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  rating?: number;
}

export type TournamentDrawFormat =
  | 'POOLS_KNOCKOUT'
  | 'KNOCKOUT'
  | 'ROUND_ROBIN'
  | 'SWISS'
  | 'COMPASS';

export class GenerateFixturesDto {
  @ApiProperty()
  @IsString()
  category: string;

  @ApiProperty({ enum: ['past_tournament', 'state_national'] })
  @IsIn(['past_tournament', 'state_national'])
  seedingMode: 'past_tournament' | 'state_national';

  @ApiProperty({
    enum: ['POOLS_KNOCKOUT', 'KNOCKOUT', 'ROUND_ROBIN', 'SWISS', 'COMPASS'],
  })
  @IsIn(['POOLS_KNOCKOUT', 'KNOCKOUT', 'ROUND_ROBIN', 'SWISS', 'COMPASS'])
  format: TournamentDrawFormat;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  pastTournamentId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  poolCount?: number;

  @ApiProperty({ type: [DrawTeamInputDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DrawTeamInputDto)
  teams: DrawTeamInputDto[];
}

export class UpdateFixtureMatchDto {
  @ApiProperty()
  @IsString()
  category: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  score?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  winner?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: 'UPCOMING' | 'LIVE' | 'COMPLETED';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  court?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  issueReason?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  token?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  deviceId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  t1Score?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  t2Score?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  servingSide?: 1 | 2;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  pointHistory?: Array<{ t1: number; t2: number; server: 1 | 2 }>;
}

export class MatchQrDto {
  @ApiProperty()
  @IsString()
  category: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  umpireName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  umpireUserId?: string;
}

export class VerifyUmpireQrDto {
  @ApiProperty()
  @IsString()
  tokenOrCode: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  deviceId?: string;
}

export class AcceptMatchQrDto {
  @ApiProperty()
  @IsString()
  category: string;

  @ApiProperty()
  @IsString()
  token: string;

  @ApiProperty()
  @IsString()
  deviceId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  umpireName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  umpireUserId?: string;
}

export class TransferRefereeDto {
  @ApiProperty()
  @IsString()
  category: string;

  @ApiProperty()
  @IsString()
  newUmpireName: string;
}

export class LockFixturesDto {
  @ApiProperty()
  @IsString()
  category: string;

  @ApiProperty()
  @IsBoolean()
  locked: boolean;
}
