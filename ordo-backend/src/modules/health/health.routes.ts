import { Router } from 'express';
import { query } from '../../db/pool';
import { asyncHandler } from '../../shared/async-handler';

export const healthRouter = Router();

/** Liveness: the process is up. Used by the container healthcheck. */
healthRouter.get('/', (_req, res) => {
  res.status(200).json({ status: 'ok', uptime: process.uptime() });
});

/** Readiness: the process can actually serve traffic, database included. */
healthRouter.get(
  '/ready',
  asyncHandler(async (_req, res) => {
    try {
      await query('SELECT 1');
      res.status(200).json({ status: 'ready', database: 'up' });
    } catch {
      res.status(503).json({ status: 'not-ready', database: 'down' });
    }
  }),
);
