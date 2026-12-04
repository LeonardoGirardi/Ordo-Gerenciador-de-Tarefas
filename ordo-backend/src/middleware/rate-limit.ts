import rateLimit, { type Options } from 'express-rate-limit';
import { isTest } from '../config/env';

const shared: Partial<Options> = {
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  // Rate limiting would make test runs order-dependent and flaky.
  skip: () => isTest,
  message: {
    error: { code: 'TOO_MANY_REQUESTS', message: 'Too many requests, try again later' },
  },
};

/** Baseline limit applied to the whole API. */
export const globalLimiter = rateLimit({
  ...shared,
  windowMs: 15 * 60 * 1000,
  limit: 600,
});

/**
 * Credential endpoints get a much tighter budget: this is the difference
 * between a password being guessable overnight and not.
 */
export const authLimiter = rateLimit({
  ...shared,
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
});

export const registerLimiter = rateLimit({
  ...shared,
  windowMs: 60 * 60 * 1000,
  limit: 5,
});
