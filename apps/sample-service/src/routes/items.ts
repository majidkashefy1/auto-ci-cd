/** CRUD routes for /api/items (validated inputs, async-safe handlers). */

import { Router } from 'express';
import { asyncHandler } from '../async-handler';
import type { Db } from '../db';
import { createItem, deleteItem, getItem, listItems } from '../repositories/items';
import { parsePositiveInt, validateName } from '../validate';

export function itemsRouter(db: Db): Router {
  const router = Router();

  router.get(
    '/',
    asyncHandler(async (_req, res) => {
      const items = await listItems(db);
      res.json({ items });
    }),
  );

  router.post(
    '/',
    asyncHandler(async (req, res) => {
      const parsed = validateName(req.body?.name);
      if (!parsed.ok) {
        res.status(400).json({ error: parsed.error });
        return;
      }
      const item = await createItem(db, parsed.value);
      res.status(201).json({ item });
    }),
  );

  router.get(
    '/:id',
    asyncHandler(async (req, res) => {
      const id = parsePositiveInt(req.params['id']);
      if (id === null) {
        res.status(400).json({ error: 'id must be a positive integer' });
        return;
      }
      const item = await getItem(db, id);
      if (!item) {
        res.status(404).json({ error: 'item not found' });
        return;
      }
      res.json({ item });
    }),
  );

  router.delete(
    '/:id',
    asyncHandler(async (req, res) => {
      const id = parsePositiveInt(req.params['id']);
      if (id === null) {
        res.status(400).json({ error: 'id must be a positive integer' });
        return;
      }
      const deleted = await deleteItem(db, id);
      if (!deleted) {
        res.status(404).json({ error: 'item not found' });
        return;
      }
      res.status(204).send();
    }),
  );

  return router;
}
