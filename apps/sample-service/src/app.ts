/** Express app factory — wires middleware, routes, metrics, chaos and error handling. */

import express, { Express, NextFunction, Request, Response } from 'express';
import { asyncHandler } from './async-handler';
import { applyForcedLatency, shouldFail, type ChaosSettings } from './chaos';
import type { AppConfig } from './config';
import type { Db } from './db';
import type { Logger } from './logger';
import { metricsContentType, observeRequest, renderMetrics, startDefaultMetrics } from './metrics';
import { demoRouter } from './routes/demo';
import { healthRouter } from './routes/health';
import { itemsRouter } from './routes/items';
import { normalizePath } from './validate';

export interface AppDeps {
  config: AppConfig;
  db: Db;
  logger: Logger;
  chaos?: ChaosSettings;
  /** Start Node.js default metrics collection (default true; tests pass false). */
  enableDefaultMetrics?: boolean;
}

export function createApp(deps: AppDeps): Express {
  const app = express();
  const chaos: ChaosSettings = deps.chaos ?? {
    forceErrors: deps.config.forceErrors,
    forcedLatencyMs: deps.config.forcedLatencyMs,
  };
  if (deps.enableDefaultMetrics ?? true) {
    startDefaultMetrics();
  }

  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  // request metrics + structured access log
  app.use((req: Request, res: Response, next: NextFunction) => {
    const start = process.hrtime.bigint();
    res.on('finish', () => {
      const seconds = Number(process.hrtime.bigint() - start) / 1e9;
      observeRequest(normalizePath(req.path), req.method, res.statusCode, seconds);
      deps.logger.info('request', {
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs: Math.round(seconds * 1000),
      });
    });
    next();
  });

  // chaos middleware — makes bad canaries observable (5xx + latency on /api)
  app.use(
    '/api',
    asyncHandler(async (req, res, next) => {
      await applyForcedLatency(chaos.forcedLatencyMs);
      if (shouldFail(chaos.forceErrors, Math.random())) {
        res.status(500).json({ error: 'forced failure (chaos)' });
        return;
      }
      next();
    }),
  );

  app.get(
    '/metrics',
    asyncHandler(async (_req, res) => {
      const body = await renderMetrics();
      res.type(metricsContentType).send(body);
    }),
  );

  app.use('/', healthRouter(deps));
  app.use('/api/items', itemsRouter(deps.db));
  app.use('/api', demoRouter());

  // 404 fallback
  app.use((req: Request, res: Response) => {
    res.status(404).json({ error: 'not found', path: req.path });
  });

  // central error handler
  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    const message = err instanceof Error ? err.message : String(err);
    const isBodyParseError = err instanceof SyntaxError && 'body' in err;
    if (!res.headersSent) {
      deps.logger.error('request error', { path: req.path, error: message });
      res
        .status(isBodyParseError ? 400 : 500)
        .json({ error: isBodyParseError ? 'invalid JSON body' : 'internal server error' });
    }
  });

  return app;
}
