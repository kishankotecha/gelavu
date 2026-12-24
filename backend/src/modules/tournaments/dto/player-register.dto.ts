import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class PlayerRegisterDto {
  @ApiProperty()
  @IsString()
  @MaxLength(120)
  category: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  partnerName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(20)
  partnerPhone?: string;

  @ApiProperty({ enum: ['RAZORPAY', 'WALLET'] })
  @IsIn(['RAZORPAY', 'WALLET'])
  paymentMethod: 'RAZORPAY' | 'WALLET';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  razorpayPaymentId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  razorpayOrderId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  razorpaySignature?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  walletTransactionId?: string;
}
