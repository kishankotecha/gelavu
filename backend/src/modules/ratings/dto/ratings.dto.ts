import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsOptional,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class HostPlayerRatingItemDto {
  @ApiProperty()
  @IsUUID()
  subjectUserId: string;

  @ApiProperty({ minimum: 1, maximum: 5 })
  @IsInt()
  @Min(1)
  @Max(5)
  skillScore: number;
}

export class SubmitHostRatingsDto {
  @ApiProperty({ type: [HostPlayerRatingItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => HostPlayerRatingItemDto)
  ratings: HostPlayerRatingItemDto[];
}

export class SubmitPartnerRatingDto {
  @ApiProperty()
  @IsUUID()
  subjectUserId: string;

  @ApiProperty({ minimum: 1, maximum: 5 })
  @IsInt()
  @Min(1)
  @Max(5)
  skillScore: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 5 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  pairScore?: number;
}
