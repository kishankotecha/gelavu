import { BadRequestException } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';

export function verifyRazorpayPayment(body: {
  razorpay_payment_id?: string;
  razorpay_order_id?: string;
  razorpay_signature?: string;
  razorpayPaymentId?: string;
  razorpayOrderId?: string;
  razorpaySignature?: string;
}) {
  const paymentId = (body.razorpay_payment_id || body.razorpayPaymentId || '').trim();
  if (!paymentId || !paymentId.startsWith('pay_')) {
    throw new BadRequestException('A verified Razorpay payment ID is required.');
  }

  const orderId = (body.razorpay_order_id || body.razorpayOrderId || '').trim();
  const signature = (body.razorpay_signature || body.razorpaySignature || '').trim();
  const keyId = process.env.RAZORPAY_KEY_ID || '';
  const secret = process.env.RAZORPAY_KEY_SECRET || '';
  const isLive = keyId.startsWith('rzp_live_');

  if (orderId && signature && secret) {
    const expected = createHmac('sha256', secret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');
    const sigBuf = Buffer.from(signature, 'utf8');
    const expBuf = Buffer.from(expected, 'utf8');
    if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
      throw new BadRequestException('Razorpay signature verification failed.');
    }
    return { verified: true as const, paymentId, orderId, mode: isLive ? 'LIVE' : 'TEST' };
  }

  if (isLive) {
    throw new BadRequestException(
      'Live Razorpay payments require order_id and signature verification.',
    );
  }

  return {
    verified: true as const,
    paymentId,
    orderId: orderId || paymentId,
    mode: 'TEST' as const,
  };
}
