import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { verifyRazorpayPayment } from '../../common/razorpay-verify';
import { ReferenceService } from './reference.service';

@ApiTags('Reference')
@Controller()
export class ReferenceController {
  constructor(private readonly referenceService: ReferenceService) {}

  @Get('sports')
  @ApiOperation({ summary: 'List active sports with default scoring rules' })
  listSports() {
    return this.referenceService.listSports();
  }

  @Get('cities')
  @ApiOperation({ summary: 'List active cities' })
  listCities() {
    return this.referenceService.listCities();
  }

  @Get('payments/config')
  @ApiOperation({ summary: 'Public Razorpay publishable key & active mode (TEST vs LIVE)' })
  getPaymentConfig() {
    const keyId = process.env.RAZORPAY_KEY_ID || 'rzp_test_demo';
    return {
      keyId,
      mode: keyId.startsWith('rzp_live_') ? 'LIVE' : 'TEST',
    };
  }

  @Post('payments/verify-razorpay')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify Razorpay payment signature for the signed-in payer' })
  verifyRazorpayPayment(
    @Body()
    body: {
      razorpay_payment_id?: string;
      razorpay_order_id?: string;
      razorpay_signature?: string;
    },
  ) {
    return verifyRazorpayPayment(body);
  }
}
