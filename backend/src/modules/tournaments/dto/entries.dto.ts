import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreateTournamentEntryDto {
  @ApiProperty()
  @IsString()
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty()
  @IsString()
  category: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  partnerName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  partnerPhone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  skillLevel?: string;

  @ApiPropertyOptional({ enum: ['CONFIRMED', 'PENDING_PAYMENT', 'WAITLIST'] })
  @IsOptional()
  @IsIn(['CONFIRMED', 'PENDING_PAYMENT', 'WAITLIST'])
  status?: 'CONFIRMED' | 'PENDING_PAYMENT' | 'WAITLIST';

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  feeAmount?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  method?: string;

  @ApiPropertyOptional({ enum: ['PUBLIC', 'HOST_MANUAL', 'EXCEL_IMPORT', 'AI_OCR'] })
  @IsOptional()
  @IsIn(['PUBLIC', 'HOST_MANUAL', 'EXCEL_IMPORT', 'AI_OCR'])
  sourceBadge?: 'PUBLIC' | 'HOST_MANUAL' | 'EXCEL_IMPORT' | 'AI_OCR';
}

export class BulkCreateEntriesDto {
  @ApiProperty({ type: [CreateTournamentEntryDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateTournamentEntryDto)
  entries: CreateTournamentEntryDto[];
}

export class UpdateTournamentEntryDto {
  @ApiPropertyOptional({ enum: ['CONFIRMED', 'PENDING_PAYMENT', 'WAITLIST'] })
  @IsOptional()
  @IsIn(['CONFIRMED', 'PENDING_PAYMENT', 'WAITLIST'])
  status?: 'CONFIRMED' | 'PENDING_PAYMENT' | 'WAITLIST';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  partnerName?: string;
}
