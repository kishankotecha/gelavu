import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

function clientKey(req: Request) {
  const forwarded = String(req.headers['x-forwarded-for'] || '')
    .split(',')[0]
    .trim();
  return forwarded || req.ip || req.socket.remoteAddress || 'unknown';
}

function limitFor(path: string) {
  if (path.startsWith('/api/auth/login') || path.startsWith('/api/auth/register') || path.startsWith('/api/auth/google')) {
    return { windowMs: 60_000, max: 8 };
  }
  if (path.startsWith('/api/support/bot') || path.startsWith('/api/ai/')) {
    return { windowMs: 60_000, max: 12 };
  }
  if (path.startsWith('/api/auth/refresh')) {
    return { windowMs: 60_000, max: 20 };
  }
  return { windowMs: 60_000, max: 180 };
}

@Injectable()
export class RateLimitMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const path = req.originalUrl.split('?')[0] || req.path;
    const { windowMs, max } = limitFor(path);
    const key = `${clientKey(req)}:${path.startsWith('/api/auth') || path.startsWith('/api/support/bot') ? path : 'global'}`;
    const now = Date.now();
    const current = buckets.get(key);
    if (!current || current.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    current.count += 1;
    if (current.count > max) {
      res.setHeader('Retry-After', String(Math.ceil((current.resetAt - now) / 1000)));
      res.status(429).json({
        statusCode: 429,
        message: 'Too many requests. Please wait a moment and try again.',
      });
      return;
    }
    next();
  }
}
