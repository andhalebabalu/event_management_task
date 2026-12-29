import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

const { maxAttempts, windowMinutes } = env.login;

const limiter = (limit, keyGenerator) => rateLimit({
  windowMs: windowMinutes * 60_000,
  limit,
  keyGenerator,
  skipSuccessfulRequests: true, // only failed attempts count
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res) => {
    const seconds = Math.max(1, Math.ceil((req.rateLimit.resetTime - Date.now()) / 1000));
    const minutes = Math.ceil(seconds / 60);
    res.status(429).set('Retry-After', String(seconds)).json({
      success: false,
      code: 'TOO_MANY_ATTEMPTS',
      message: `Too many failed logins. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
      retryAfterSeconds: seconds,
    });
  },
});

const ip = (req) => ipKeyGenerator(req.ip);

export const loginLimiter = [
  // Stops password spraying across many usernames from one address.
  limiter(maxAttempts * 10, ip),
  // Stops guessing one account, without locking out others on the same network.
  limiter(maxAttempts, (req) => `${ip(req)}|${String(req.body?.username ?? '').trim().toLowerCase()}`),
];
