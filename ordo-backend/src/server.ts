import type { Server } from 'node:http';
import { createApp } from './app';
import { env } from './config/env';
import { runMigrations } from './db/migrate';
import { closePool } from './db/pool';
import { logger } from './shared/logger';

async function bootstrap(): Promise<void> {
  // Fail before accepting traffic if the schema cannot be brought up to date.
  await runMigrations();

  const app = createApp();
  const server: Server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, 'Ordo API listening');
  });

  /**
   * Graceful shutdown: stop accepting connections, let in-flight requests
   * finish, then close the pool. Without this, `docker compose down` cuts
   * active requests and leaves Postgres connections to time out.
   */
  const shutdown = (signal: string) => {
    logger.info({ signal }, 'Shutting down');

    const forceExit = setTimeout(() => {
      logger.error('Shutdown timed out, forcing exit');
      process.exit(1);
    }, 10_000);
    forceExit.unref();

    const finish = async (err?: Error): Promise<never> => {
      if (err) {
        logger.error({ err }, 'Error while closing HTTP server');
      }
      try {
        await closePool();
      } catch (poolError) {
        logger.error({ err: poolError }, 'Error while closing database pool');
      }
      process.exit(err ? 1 : 0);
    };

    // `server.close` expects a void callback, so the async work is detached.
    server.close((err) => void finish(err));
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  process.on('unhandledRejection', (reason) => {
    logger.fatal({ err: reason }, 'Unhandled promise rejection');
    shutdown('unhandledRejection');
  });
  process.on('uncaughtException', (error) => {
    logger.fatal({ err: error }, 'Uncaught exception');
    shutdown('uncaughtException');
  });
}

void bootstrap().catch((error) => {
  logger.fatal({ err: error }, 'Failed to start server');
  process.exit(1);
});
