import { setupApp, request, truncateItems } from './helpers';
import type { Pool } from 'pg';
import type { createApp } from '../../src/app';

describe('HTTP API integration (real Postgres)', () => {
  let pool: Pool;
  let app: ReturnType<typeof createApp>;

  beforeAll(async () => {
    const ctx = await setupApp();
    pool = ctx.pool;
    app = ctx.app;
  });

  beforeEach(async () => {
    await truncateItems(pool);
  });

  afterAll(async () => {
    await pool.end();
  });

  it('GET /readyz reports database readiness', async () => {
    const res = await request(app).get('/readyz');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ready', database: 'up' });
  });

  it('GET /version reports build metadata', async () => {
    const res = await request(app).get('/version');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('version');
    expect(res.body).toHaveProperty('gitSha');
  });

  it('performs a full item CRUD cycle over HTTP', async () => {
    const created = await request(app).post('/api/items').send({ name: 'integration-widget' });
    expect(created.status).toBe(201);
    const id: number = created.body.item.id;
    expect(created.body.item.name).toBe('integration-widget');

    const list = await request(app).get('/api/items');
    expect(list.status).toBe(200);
    expect(list.body.items).toHaveLength(1);
    expect(list.body.items[0].name).toBe('integration-widget');

    const one = await request(app).get(`/api/items/${id}`);
    expect(one.status).toBe(200);
    expect(one.body.item.id).toBe(id);

    const removed = await request(app).delete(`/api/items/${id}`);
    expect(removed.status).toBe(204);

    const gone = await request(app).get(`/api/items/${id}`);
    expect(gone.status).toBe(404);
  });

  it('returns 404 when deleting an unknown item', async () => {
    const res = await request(app).delete('/api/items/999999');
    expect(res.status).toBe(404);
  });

  it('exposes Prometheus metrics after traffic', async () => {
    await request(app).get('/healthz');
    const res = await request(app).get('/metrics');
    expect(res.status).toBe(200);
    expect(res.text).toContain('http_requests_total');
    expect(res.text).toContain('sample_service_');
  });
});
