import { Router } from 'express';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { idParam, validate } from '../middleware/validate.js';
import { createCategory, getCategoryTree } from '../services/categories.js';
import { countByStatus, listEvents, purgeEvent, restoreEvent, trashEvent } from '../services/events.js';
import { adminListSchema, categorySchema, deleteSchema } from './schemas.js';

export const adminRouter = Router();
adminRouter.use(requireAuth, requireAdmin);

adminRouter.get('/events', validate(adminListSchema, 'query'), async (req, res) => {
  const { query } = req.valid;
  const [list, counts] = await Promise.all([
    listEvents({ ...query, timezone: query.timezone ?? req.user.timezone, isAdmin: true }),
    countByStatus(),
  ]);
  res.json({ success: true, data: { ...list, counts } });
});

adminRouter.delete('/events/:id', idParam, validate(deleteSchema, 'query'), async (req, res) => {
  const permanent = req.valid.query.mode === 'permanent';
  await (permanent ? purgeEvent : trashEvent)(req.valid.params.id);
  res.json({ success: true, message: permanent ? 'Event deleted permanently.' : 'Event moved to trash.' });
});

adminRouter.post('/events/:id/restore', idParam, async (req, res) => {
  await restoreEvent(req.valid.params.id);
  res.json({ success: true, message: 'Event restored.' });
});

adminRouter.get('/categories', async (req, res) => {
  res.json({ success: true, data: { categories: await getCategoryTree() } });
});

adminRouter.post('/categories', validate(categorySchema), async (req, res) => {
  const category = await createCategory(req.valid.body);
  res.status(201).json({ success: true, message: `Category "${category.name}" added.`, data: { category } });
});
