import { checkDb, migrate, type Db } from '../../src/db';
import {
  createItem as createItemRepo,
  deleteItem as deleteItemRepo,
  getItem as getItemRepo,
  listItems as listItemsRepo,
} from '../../src/repositories/items';
import { setupApp, truncateItems } from './helpers';

describe('database integration', () => {
  let db: Db;
  let pool: import('pg').Pool;

  beforeAll(async () => {
    const ctx = await setupApp();
    db = ctx.pool;
    pool = ctx.pool;
  });

  afterAll(async () => {
    await pool.end();
  });

  it('migrations are idempotent', async () => {
    await expect(migrate(db)).resolves.toBeUndefined();
    await expect(migrate(db)).resolves.toBeUndefined();
  });

  it('checkDb succeeds against the real database', async () => {
    await expect(checkDb(db)).resolves.toBe(true);
  });

  it('checkDb returns false for a broken database handle', async () => {
    const broken: Db = {
      query: async () => {
        throw new Error('boom');
      },
    };
    await expect(checkDb(broken)).resolves.toBe(false);
  });

  it('items round-trip through the repository', async () => {
    await truncateItems(pool);

    expect(await listItemsRepo(db)).toEqual([]);

    const created = await createItemRepo(db, 'first-item');
    expect(created.id).toBeGreaterThan(0);
    expect(created.name).toBe('first-item');
    expect(created.createdAt).toBeTruthy();

    const fetched = await getItemRepo(db, created.id);
    expect(fetched).toEqual(created);

    const list = await listItemsRepo(db);
    expect(list).toHaveLength(1);
    expect(list[0]?.name).toBe('first-item');

    expect(await getItemRepo(db, 999_999)).toBeNull();

    expect(await deleteItemRepo(db, created.id)).toBe(true);
    expect(await deleteItemRepo(db, created.id)).toBe(false);
    expect(await listItemsRepo(db)).toEqual([]);
  });
});
