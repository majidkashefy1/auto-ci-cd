/** Process entry point: migrate DB, start HTTP server, graceful shutdown on SIGTERM. */

import http from 'http';
import { createApp } from './app';
import { config } from './config';
import { createPool, migrate } from './db';
import { createLogger } from './logger';

const logger = createLogger(config.logLevel, {
  service: 'sample-service',
  env: config.environment,
});

async function main(): Promise<void> {
  const pool = createPool(config.databaseUrl);
  await migrate(pool);
  logger.info('database ready', { migrations: 'applied' });

  const app = createApp({ config, db: pool, logger });
  const server = http.createServer(app);
  // keep timeouts above common load-balancer idle timeouts
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;

  server.listen(config.port, () => {
    logger.info('listening', { port: config.port, version: config.appVersion });
  });

  let shuttingDown = false;
  const shutdown = (signal: string): void => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info('shutting down', { signal });
    const forceTimer = setTimeout(() => process.exit(1), config.shutdownGraceMs);
    if (typeof forceTimer.unref === 'function') forceTimer.unref();
    server.close(() => {
      void pool
        .end()
        .then(() => {
          logger.info('shutdown complete');
          process.exit(0);
        })
        .catch(() => process.exit(1));
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('unhandledRejection', (reason) => {
    logger.error('unhandled rejection', { reason: String(reason) });
  });
}

void main().catch((err: unknown) => {
  logger.error('fatal startup error', { error: err instanceof Error ? err.stack : String(err) });
  process.exit(1);
});
