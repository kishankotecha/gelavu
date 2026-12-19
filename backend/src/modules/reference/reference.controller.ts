import { BadRequestException, Body, Controller, Get, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { createHmac, timingSafeEqual } from 'crypto';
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
  @ApiOperation({ summary: 'Verify Razorpay payment signature (HMAC-SHA256 in live/order mode, format check in test mode)' })
  verifyRazorpayPayment(
    @Body()
    body: {
      razorpay_payment_id?: string;
      razorpay_order_id?: string;
      razorpay_signature?: string;
    },
  ) {
    const paymentId = (body.razorpay_payment_id || '').trim();
    if (!paymentId || !paymentId.startsWith('pay_')) {
      throw new BadRequestException('Invalid Razorpay payment ID.');
    }

    const keyId = process.env.RAZORPAY_KEY_ID || '';
    const secret = process.env.RAZORPAY_KEY_SECRET || '';
    const isLive = keyId.startsWith('rzp_live_');

    if (body.razorpay_order_id && body.razorpay_signature && secret) {
      const expected = createHmac('sha256', secret)
        .update(`${body.razorpay_order_id}|${paymentId}`)
        .digest('hex');
      const sigBuf = Buffer.from(body.razorpay_signature, 'utf8');
      const expBuf = Buffer.from(expected, 'utf8');
      if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
        throw new BadRequestException('Razorpay signature verification failed.');
      }
      return { verified: true, paymentId, mode: isLive ? 'LIVE' : 'TEST' };
    }

    if (isLive) {
      throw new BadRequestException(
        'Live Razorpay payments require order_id and signature verification.',
      );
    }

    return { verified: true, paymentId, mode: 'TEST' };
  }
}
