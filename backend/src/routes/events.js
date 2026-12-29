import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { uploadPhotos } from '../middleware/upload.js';
import { idParam, validate } from '../middleware/validate.js';
import { getCategoryTree } from '../services/categories.js';
import { createEvent, listEvents, trashEvent } from '../services/events.js';
import { eventSchema, listSchema } from './schemas.js';

export const eventsRouter = Router();
eventsRouter.use(requireAuth);

const withZone = (req) => ({ ...req.valid.query, timezone: req.valid.query.timezone ?? req.user.timezone });

eventsRouter.get('/events', validate(listSchema, 'query'), async (req, res) => {
  res.json({ success: true, data: await listEvents({ ...withZone(req), status: 'published' }) });
});

eventsRouter.get('/events/mine', validate(listSchema, 'query'), async (req, res) => {
  res.json({ success: true, data: await listEvents({ ...withZone(req), status: 'all', userId: req.user.id }) });
});

eventsRouter.post('/events', uploadPhotos, validate(eventSchema), async (req, res) => {
  const event = await createEvent({ input: req.valid.body, files: req.files ?? [], user: req.user });
  const message = event.status === 'published' ? 'Event published.' : `Event scheduled for ${event.publishAt.display}.`;
  res.status(201).json({ success: true, message, data: { event } });
});

eventsRouter.delete('/events/:id', idParam, async (req, res) => {
  await trashEvent(req.valid.params.id, req.user.id);
  res.json({ success: true, message: 'Event deleted.' });
});

eventsRouter.get('/categories', async (req, res) => {
  res.json({ success: true, data: { categories: await getCategoryTree() } });
});
