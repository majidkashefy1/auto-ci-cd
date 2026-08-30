/** Items repository — the only place that talks SQL about items. */

import type { Db } from '../db';

export type ItemRow = {
  id: number;
  name: string;
  created_at: Date | string;
};

export interface Item {
  id: number;
  name: string;
  createdAt: string;
}

function mapRow(row: ItemRow): Item {
  return {
    id: row.id,
    name: row.name,
    createdAt: typeof row.created_at === 'string' ? row.created_at : row.created_at.toISOString(),
  };
}

export async function listItems(db: Db): Promise<Item[]> {
  const result = await db.query<ItemRow>('SELECT id, name, created_at FROM items ORDER BY id ASC');
  return result.rows.map(mapRow);
}

export async function createItem(db: Db, name: string): Promise<Item> {
  const result = await db.query<ItemRow>(
    'INSERT INTO items (name) VALUES ($1) RETURNING id, name, created_at',
    [name],
  );
  const row = result.rows[0];
  if (!row) throw new Error('insert returned no rows');
  return mapRow(row);
}

export async function getItem(db: Db, id: number): Promise<Item | null> {
  const result = await db.query<ItemRow>('SELECT id, name, created_at FROM items WHERE id = $1', [
    id,
  ]);
  const row = result.rows[0];
  return row ? mapRow(row) : null;
}

export async function deleteItem(db: Db, id: number): Promise<boolean> {
  const result = await db.query('DELETE FROM items WHERE id = $1', [id]);
  return Boolean(result.rowCount && result.rowCount > 0);
}
