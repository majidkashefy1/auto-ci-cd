import request from 'supertest';
import { createApp } from '../../src/app';
import { loadConfig } from '../../src/config';
import type { Db } from '../../src/db';
import { createLogger } from '../../src/logger';

type Row = Record<string, unknown>;

function queryResult(rows: Row[], rowCount?: number): unknown {
  return { rows, rowCount: rowCount ?? rows.length, command: 'SELECT', oid: 0, fields: [] };
}

/** Deterministic DB stub: routes on the SQL text, returns canned rows. */
function stubDb(): Db {
  const query = jest.fn(async (text: string, params?: unknown[]) => {
    if (text.includes('INSERT INTO items')) {
      return queryResult([
        { id: 7, name: params?.[0], created_at: new Date('2024-01-01T00:00:00Z') },
      ]);
    }
    if (text.includes('FROM items WHERE id')) {
      return queryResult([
        { id: params?.[0], name: 'seeded', created_at: new Date('2024-01-01T00:00:00Z') },
      ]);
    }
    if (text.includes('DELETE FROM items')) {
      return queryResult([], 1);
    }
    return queryResult([]);
  });
  return { query } as unknown as Db;
}

const config = loadConfig({});

function buildApp(
  db: Db,
  chaos?: { forceErrors: number; forcedLatencyMs: number },
): ReturnType<typeof createApp> {
  return createApp({
    config,
    db,
    logger: createLogger('error'),
    chaos,
    enableDefaultMetrics: false,
  });
}

describe('health and meta endpoints', () => {
  it('GET /healthz returns ok', async () => {
    const res = await request(buildApp(stubDb())).get('/healthz');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('GET /version exposes version, git sha and environment', async () => {
    const res = await request(buildApp(stubDb())).get('/version');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ version: 'dev', gitSha: 'unknown', environment: 'local' });
    expect(typeof res.body.uptimeSeconds).toBe('number');
  });

  it('GET /unknown returns 404 JSON', async () => {
    const res = await request(buildApp(stubDb())).get('/unknown');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ error: 'not found', path: '/unknown' });
  });

  it('GET /metrics exposes Prometheus counters and histograms', async () => {
    const app = buildApp(stubDb());
    await request(app).get('/healthz');
    const res = await request(app).get('/metrics');
    expect(res.status).toBe(200);
    expect(res.text).toContain('http_requests_total');
    expect(res.text).toContain('http_request_duration_seconds');
  });
});

describe('items API (stubbed database)', () => {
  it('creates, reads and deletes items', async () => {
    const app = buildApp(stubDb());

    const created = await request(app).post('/api/items').send({ name: 'widget' });
    expect(created.status).toBe(201);
    expect(created.body.item).toMatchObject({ id: 7, name: 'widget' });
    expect(created.body.item.createdAt).toBe('2024-01-01T00:00:00.000Z');

    const listed = await request(app).get('/api/items');
    expect(listed.status).toBe(200);
    expect(listed.body.items).toEqual([]);

    const one = await request(app).get('/api/items/7');
    expect(one.status).toBe(200);
    expect(one.body.item.id).toBe(7);

    const removed = await request(app).delete('/api/items/7');
    expect(removed.status).toBe(204);
  });

  it('rejects invalid payloads and ids', async () => {
    const app = buildApp(stubDb());
    expect((await request(app).post('/api/items').send({})).status).toBe(400);
    expect((await request(app).post('/api/items').send({ name: '' })).status).toBe(400);
    expect(
      (
        await request(app)
          .post('/api/items')
          .send({ name: 'x'.repeat(201) })
      ).status,
    ).toBe(400);
    expect((await request(app).post('/api/items').send({ name: 42 })).status).toBe(400);
    expect((await request(app).get('/api/items/abc')).status).toBe(400);
    expect((await request(app).delete('/api/items/0')).status).toBe(400);
  });

  it('returns 400 for malformed JSON bodies', async () => {
    const res = await request(buildApp(stubDb()))
      .post('/api/items')
      .set('Content-Type', 'application/json')
      .send('{"name":');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('invalid JSON body');
  });
});

describe('chaos middleware', () => {
  it('forces 500s on /api when forceErrors=1 but leaves /healthz healthy', async () => {
    const app = buildApp(stubDb(), { forceErrors: 1, forcedLatencyMs: 0 });
    const failed = await request(app).get('/api/items');
    expect(failed.status).toBe(500);
    expect(failed.body.error).toBe('forced failure (chaos)');
    expect((await request(app).get('/healthz')).status).toBe(200);
  });

  it('never fails when forceErrors=0', async () => {
    const app = buildApp(stubDb(), { forceErrors: 0, forcedLatencyMs: 0 });
    for (let i = 0; i < 10; i += 1) {
      expect((await request(app).get('/api/items')).status).toBe(200);
    }
  });
});

describe('demo and simulate routes', () => {
  it('GET /api/simulate/error returns 500', async () => {
    const res = await request(buildApp(stubDb())).get('/api/simulate/error');
    expect(res.status).toBe(500);
  });

  it('GET /api/simulate/slow delays the response', async () => {
    const res = await request(buildApp(stubDb())).get('/api/simulate/slow?ms=5');
    expect(res.status).toBe(200);
    expect(res.body.delayedMs).toBe(5);
  });

  it('POST /api/demo/burn burns CPU without failing', async () => {
    const res = await request(buildApp(stubDb())).post('/api/demo/burn').send({ ms: 1 });
    expect(res.status).toBe(200);
    expect(res.body.burnedMs).toBeGreaterThan(0);
  });

  it('POST /api/demo/leak allocates and /release frees memory', async () => {
    const app = buildApp(stubDb());
    const leak = await request(app).post('/api/demo/leak').send({ mb: 2 });
    expect(leak.status).toBe(200);
    expect(leak.body.totalLeakedMb).toBe(2);
    const release = await request(app).post('/api/demo/release');
    expect(release.status).toBe(200);
    expect(release.body.releasedMb).toBe(2);
  });
});
