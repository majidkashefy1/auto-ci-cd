/** Demo/fault-injection routes used to exercise monitoring and auto-rollback. */

import { Router } from 'express';
import { sleep } from '../chaos';
import { parsePositiveInt } from '../validate';

const MAX_DELAY_MS = 10_000;
const MAX_BURN_MS = 5_000;
const MAX_LEAK_BYTES = 512 * 1024 * 1024;

export function demoRouter(): Router {
  const router = Router();
  const leakedBuffers: Buffer[] = [];
  let leakedBytes = 0;

  router.get('/simulate/error', (_req, res) => {
    res.status(500).json({ error: 'simulated failure' });
  });

  router.get('/simulate/slow', (req, res) => {
    const ms = Math.min(parsePositiveInt(req.query['ms']) ?? 1000, MAX_DELAY_MS);
    void sleep(ms).then(() => {
      res.json({ delayedMs: ms });
    });
  });

  router.post('/demo/burn', (req, res) => {
    const ms = Math.min(parsePositiveInt(req.body?.ms) ?? 200, MAX_BURN_MS);
    const start = Date.now();
    while (Date.now() - start < ms) {
      // busy-wait to burn CPU (used to demo CPU alerts / HPA)
    }
    res.json({ burnedMs: ms });
  });

  router.post('/demo/leak', (req, res) => {
    const mb = Math.min(parsePositiveInt(req.body?.mb) ?? 32, 256);
    if (leakedBytes + mb * 1024 * 1024 > MAX_LEAK_BYTES) {
      res.status(409).json({ error: 'leak cap reached', leakedBytes });
      return;
    }
    leakedBuffers.push(Buffer.alloc(mb * 1024 * 1024, 1));
    leakedBytes += mb * 1024 * 1024;
    res.json({ leakedMb: mb, totalLeakedMb: leakedBytes / (1024 * 1024) });
  });

  router.post('/demo/release', (_req, res) => {
    leakedBuffers.length = 0;
    const releasedMb = leakedBytes / (1024 * 1024);
    leakedBytes = 0;
    res.json({ releasedMb });
  });

  return router;
}
