import pino from 'pino';
import { env, isProduction } from '../config/env';

export const logger = pino({
  level: env.LOG_LEVEL,
  // Pretty output while developing; newline-delimited JSON in production so a
  // log collector can parse it.
  transport: isProduction ? undefined : { target: 'pino-pretty', options: { colorize: true } },
  // Never let credentials or tokens reach the logs.
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
      '*.password',
      '*.currentPassword',
      '*.newPassword',
      '*.token',
      '*.accessToken',
      '*.refreshToken',
    ],
    censor: '[redacted]',
  },
});
