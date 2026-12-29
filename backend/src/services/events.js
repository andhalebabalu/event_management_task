import { Op } from 'sequelize';
import { removeFiles } from '../middleware/upload.js';
import { Category, Event, EventMedia, sequelize } from '../models/index.js';
import { invalid, notFound } from '../utils/httpError.js';
import { describeInstant, parsePublishAt } from '../utils/time.js';
import { getPathResolver } from './categories.js';

/** Status is derived from the clock, never stored, so an event publishes itself on time. */
const STATUS_FILTERS = {
  all: () => ({}),
  published: () => ({ publishAt: { [Op.lte]: new Date() } }),
  not_published: () => ({ publishAt: { [Op.gt]: new Date() } }),
  trash: () => ({ deletedAt: { [Op.ne]: null } }),
};
export const EVENT_STATUSES = Object.keys(STATUS_FILTERS);

const DETAILS = [
  { association: 'user', attributes: ['id', 'name', 'username', 'email'] },
  // A separate query keeps LIMIT counting events rather than event-photo pairs.
  { association: 'media', separate: true, order: [['id', 'ASC']] },
];

const present = (event, { timezone, pathOf, isAdmin }) => ({
  id: event.id,
  title: event.title,
  description: event.description,
  category: { id: event.categoryId, path: pathOf(event.categoryId) },
  status: event.publishAt <= new Date() ? 'published' : 'not_published',
  publishAt: describeInstant(event.publishAt, timezone),
  user: isAdmin ? event.user : { id: event.user.id, name: event.user.name },
  media: event.media.map((item) => ({
    id: item.id,
    url: `/uploads/${item.filename}`,
    originalName: item.originalName,
    ...(isAdmin && { mimeType: item.mimeType, size: item.size }),
  })),
  ...(isAdmin && {
    authorTimezone: event.timezone,
    createdAt: event.createdAt,
    deletedAt: event.deletedAt,
  }),
});

export const listEvents = async ({ status, search, page, limit, timezone, userId, isAdmin = false }) => {
  const where = { ...STATUS_FILTERS[status]() };
  if (userId) where.userId = userId;
  if (search) where.title = { [Op.like]: `%${search.replace(/[\\%_]/g, '\\$&')}%` };

  const [{ rows, count }, pathOf] = await Promise.all([
    Event.findAndCountAll({
      where,
      include: DETAILS,
      paranoid: status !== 'trash',
      order: [['publishAt', status === 'not_published' ? 'ASC' : 'DESC'], ['id', 'DESC']],
      limit,
      offset: (page - 1) * limit,
    }),
    getPathResolver(),
  ]);

  return {
    events: rows.map((event) => present(event, { timezone, pathOf, isAdmin })),
    pagination: { page, limit, total: count, pages: Math.max(1, Math.ceil(count / limit)) },
    timezone,
  };
};

export const countByStatus = async () => {
  const [all, published, trash] = await Promise.all([
    Event.count(),
    Event.count({ where: STATUS_FILTERS.published() }),
    Event.count({ where: STATUS_FILTERS.trash(), paranoid: false }),
  ]);
  return { all, published, not_published: all - published, trash };
};

export const createEvent = async ({ input, files, user }) => {
  const timezone = input.timezone ?? user.timezone;
  const { date, error } = parsePublishAt(input.publishAt, timezone);
  const errors = [];
  if (error) errors.push({ field: 'publishAt', message: error });
  if (!files.length) errors.push({ field: 'photos', message: 'Add at least one photo.' });
  if (!(await Category.findByPk(input.categoryId))) {
    errors.push({ field: 'categoryId', message: 'Choose an existing category.' });
  }
  if (errors.length) throw invalid(errors);

  const { title, description, categoryId } = input;
  const event = await sequelize.transaction((transaction) =>
    Event.create({
      title,
      description,
      categoryId,
      publishAt: date,
      timezone,
      userId: user.id,
      media: files.map((file) => ({
        filename: file.filename,
        originalName: file.originalname.slice(-255),
        mimeType: file.mimetype,
        size: file.size,
      })),
    }, { include: ['media'], transaction }));

  event.user = user;
  return present(event, { timezone, pathOf: await getPathResolver(), isAdmin: false });
};

/** Temporary delete. With `ownerId`, other people's events look as if they do not exist. */
export const trashEvent = async (id, ownerId) => {
  const count = await Event.destroy({ where: ownerId ? { id, userId: ownerId } : { id } });
  if (!count) throw notFound('Event');
};

export const restoreEvent = async (id) => {
  const event = await Event.findOne({ where: { id, ...STATUS_FILTERS.trash() }, paranoid: false });
  if (!event) throw notFound('Deleted event');
  await event.restore();
};

export const purgeEvent = async (id) => {
  const media = await EventMedia.findAll({ where: { eventId: id }, attributes: ['filename'], raw: true });
  const count = await Event.destroy({ where: { id }, force: true }); // media rows go by cascade
  if (!count) throw notFound('Event');
  await removeFiles(media.map(({ filename }) => filename));
};
