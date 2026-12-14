import {
  IsEmail,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateUserDto {
  @ApiPropertyOptional({ example: 'Sachin Nayak' })
  @IsOptional()
  @IsString()
  @Length(2, 100)
  name?: string;

  @ApiPropertyOptional({ example: 'player@gelavu.in' })
  @IsOptional()
  @IsEmail()
  @MaxLength(255)
  email?: string;

  @ApiPropertyOptional({ example: 'https://cdn.gelavu.in/avatars/abc.png', nullable: true })
  @IsOptional()
  @IsString()
  @Matches(/^(https?:\/\/|\/|data:image\/|sticker:|avatar:)/i, {
    message: 'avatar_url must be an http(s) URL, relative path, data image, or sticker key',
  })
  @MaxLength(1500000)
  avatar_url?: string | null;

  @ApiPropertyOptional({
    description: 'City UUID from GET /api/cities. Send null to clear.',
    nullable: true,
  })
  @IsOptional()
  @IsUUID()
  city_id?: string | null;

  @ApiPropertyOptional({ example: 'en' })
  @IsOptional()
  @IsString()
  @Length(2, 10)
  preferred_language?: string;

  @ApiPropertyOptional({ example: { show_phone: false }, nullable: true })
  @IsOptional()
  @IsObject()
  privacy_settings?: Record<string, unknown> | null;
}
