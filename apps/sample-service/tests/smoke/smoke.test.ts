/**
 * Smoke tests — black-box checks against a DEPLOYED environment.
 * Point them at any running instance:
 *   SMOKE_BASE_URL=http://staging.example.com npm run test:smoke
 * The main-cd workflow runs these against staging after deployment.
 */
const BASE_URL = process.env.SMOKE_BASE_URL;

const describeSmoke = BASE_URL ? describe : describe.skip;

describeSmoke('staging smoke tests', () => {
  const base = (BASE_URL ?? '').replace(/\/+$/, '');

  beforeAll(() => {
    if (!base) {
      throw new Error('SMOKE_BASE_URL is required to run smoke tests');
    }
  });

  it('GET /healthz returns 200 ok', async () => {
    const res = await fetch(`${base}/healthz`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { status?: string };
    expect(body.status).toBe('ok');
  });

  it('GET /readyz returns 200 ready', async () => {
    const res = await fetch(`${base}/readyz`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { status?: string };
    expect(body.status).toBe('ready');
  });

  it('GET /version reports build metadata', async () => {
    const res = await fetch(`${base}/version`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { version?: string; gitSha?: string };
    expect(body.version).toBeTruthy();
    expect(body.gitSha).toBeTruthy();
  });

  it('GET /metrics exposes Prometheus metrics', async () => {
    const res = await fetch(`${base}/metrics`);
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).toContain('http_requests_total');
  });

  it('performs an item CRUD round-trip', async () => {
    const createRes = await fetch(`${base}/api/items`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: `smoke-${Date.now()}` }),
    });
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as { item?: { id?: number } };
    const id = created.item?.id;
    expect(typeof id).toBe('number');

    const getRes = await fetch(`${base}/api/items/${id}`);
    expect(getRes.status).toBe(200);

    const deleteRes = await fetch(`${base}/api/items/${id}`, { method: 'DELETE' });
    expect(deleteRes.status).toBe(204);
  });

  it('GET /api/simulate/slow responds within the smoke timeout', async () => {
    const res = await fetch(`${base}/api/simulate/slow?ms=50`);
    expect(res.status).toBe(200);
  });
});
