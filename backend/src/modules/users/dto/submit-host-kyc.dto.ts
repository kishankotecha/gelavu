import { Transform } from 'class-transformer';
import { IsOptional, IsString, IsUUID, Length, Matches } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { GSTIN_REGEX, INDIAN_MOBILE_REGEX, PAN_REGEX } from '../users.constants';

const trimmedUpper = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toUpperCase() : value;

export class SubmitHostKycDto {
  @ApiProperty({ example: 'Bengaluru Smash Club' })
  @IsString()
  @Length(2, 150)
  organization_name: string;

  @ApiProperty({ example: '9876543210', description: '10-digit Indian mobile number' })
  @IsString()
  @Matches(INDIAN_MOBILE_REGEX, { message: 'contact_phone must be a valid 10-digit Indian mobile number' })
  contact_phone: string;

  @ApiPropertyOptional({ description: 'City UUID from GET /api/cities' })
  @IsOptional()
  @IsUUID()
  city_id?: string;

  @ApiPropertyOptional({ example: 'Kochi', description: 'Any Indian city name (auto-created if new)' })
  @IsOptional()
  @IsString()
  @Length(2, 100)
  city_name?: string;

  @ApiProperty({ example: 'ABCDE1234F' })
  @Transform(trimmedUpper)
  @IsString()
  @Matches(PAN_REGEX, { message: 'pan_number must be a valid PAN (e.g. ABCDE1234F)' })
  pan_number: string;

  @ApiPropertyOptional({ example: '29ABCDE1234F1Z5', nullable: true })
  @IsOptional()
  @Transform(trimmedUpper)
  @IsString()
  @Matches(GSTIN_REGEX, { message: 'gstin must be a valid 15-character GSTIN' })
  gstin?: string | null;

  @ApiPropertyOptional({ example: '123456789012', nullable: true })
  @IsOptional()
  @IsString()
  @Length(6, 32)
  bank_account_number?: string | null;

  @ApiPropertyOptional({ example: 'HDFC0001234', nullable: true })
  @IsOptional()
  @Transform(trimmedUpper)
  @IsString()
  @Matches(/^[A-Z]{4}0[A-Z0-9]{6}$/, { message: 'bank_ifsc must be a valid 11-character IFSC code' })
  bank_ifsc?: string | null;

  @ApiPropertyOptional({ example: 'Bengaluru Smash Club', nullable: true })
  @IsOptional()
  @IsString()
  @Length(2, 100)
  bank_beneficiary_name?: string | null;

  @ApiPropertyOptional({ description: 'PAN card photo proof (data URL or image URL)', nullable: true })
  @IsOptional()
  @IsString()
  pan_doc_image?: string | null;

  @ApiPropertyOptional({ description: 'Bank passbook / cancelled cheque photo proof (data URL or image URL)', nullable: true })
  @IsOptional()
  @IsString()
  bank_doc_image?: string | null;
}
