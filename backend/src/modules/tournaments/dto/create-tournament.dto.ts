import {
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateTournamentDto {
  @ApiProperty()
  @IsString()
  title: string;

  @ApiPropertyOptional({ default: 'BADMINTON' })
  @IsOptional()
  @IsString()
  sport?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  tier?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  hostName?: string;

  @ApiProperty()
  @IsString()
  city: string;

  @ApiProperty()
  @IsString()
  venueName: string;

  @ApiProperty()
  @IsString()
  address: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  placeId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  area?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  lat?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  lng?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  locationSource?: string;

  @ApiProperty()
  @IsString()
  startDate: string;

  @ApiProperty()
  @IsString()
  endDate: string;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  entryFee: number;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  prizePool: number;

  @ApiProperty()
  @IsNumber()
  @Min(2)
  maxEntries: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  courtsCount?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  courtType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  categories?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  rulesSummary?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  drawMode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  fixtureFormat?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  partnerDrawEnabled?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  scoringFormat?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  equipment?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  prizeBreakdown?: Record<string, number>;

  @ApiPropertyOptional({ enum: ['PUBLIC_CIRCUIT', 'PRIVATE_ROOM'] })
  @IsOptional()
  @IsIn(['PUBLIC_CIRCUIT', 'PRIVATE_ROOM'])
  commercialMode?: 'PUBLIC_CIRCUIT' | 'PRIVATE_ROOM';
}

export class UpdateTournamentDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  tier?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  venueName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  area?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  lat?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  lng?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  startDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  endDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  prizePool?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  prizeBreakdown?: Record<string, number>;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  rulesSummary?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: string;
}
