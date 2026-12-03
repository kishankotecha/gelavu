import { IsNumber, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class StartMatchDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  tournamentId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  court?: string;
}

export class EndMatchDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  tournamentId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  court?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  fallbackMinutes?: number;
}

export class NotifyPlayersDto {
  @ApiProperty()
  @IsString()
  tournamentId: string;

  @ApiProperty()
  @IsString()
  team1: string;

  @ApiProperty()
  @IsString()
  team2: string;

  @ApiProperty()
  @IsString()
  court: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  venueName?: string;
}
