/** /healthz (liveness), /readyz (readiness) and /version endpoints. */

import { Router } from 'express';
import type { AppConfig } from '../config';
import { checkDb, type Db } from '../db';

export interface HealthDeps {
  config: AppConfig;
  db: Db;
}

export function healthRouter(deps: HealthDeps): Router {
  const router = Router();
  const startedAt = Date.now();

  router.get('/healthz', (_req, res) => {
    res.json({ status: 'ok' });
  });

  router.get('/readyz', (_req, res) => {
    void checkDb(deps.db).then((ready) => {
      if (!ready) {
        res.status(503).json({ status: 'unavailable', database: 'down' });
        return;
      }
      res.json({ status: 'ready', database: 'up' });
    });
  });

  router.get('/version', (_req, res) => {
    res.json({
      version: deps.config.appVersion,
      gitSha: deps.config.gitSha,
      environment: deps.config.environment,
      uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
    });
  });

  return router;
}
