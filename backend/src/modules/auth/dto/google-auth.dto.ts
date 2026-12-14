import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsIn, IsOptional, IsString } from 'class-validator';

export class GoogleAuthDto {
  @ApiPropertyOptional({ description: 'Google ID token (JWT credential from GIS)' })
  @IsOptional()
  @IsString()
  credential?: string;

  @ApiPropertyOptional({ description: 'Google OAuth2 access token from popup flow' })
  @IsOptional()
  @IsString()
  accessToken?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  googleId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  avatarUrl?: string;

  @ApiPropertyOptional({ enum: ['PLAY', 'HOST'] })
  @IsOptional()
  @IsIn(['PLAY', 'HOST'])
  mode?: 'PLAY' | 'HOST';
}
