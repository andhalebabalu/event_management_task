import { copyFile, stat } from 'node:fs/promises';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { BACKEND_ROOT, env } from '../src/config/env.js';
import { Category, Event, User } from '../src/models/index.js';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const USERS = [
  { name: 'Asha Admin', username: 'admin', email: 'admin@example.com', password: 'Admin@123', role: 'admin', timezone: 'Asia/Kolkata' },
  { name: 'User A', username: 'usera', email: 'usera@example.com', password: 'User@123', timezone: 'Asia/Kolkata' },
  { name: 'User B', username: 'userb', email: 'userb@example.com', password: 'User@123', timezone: 'America/New_York' },
];

const CATEGORIES = {
  Music: { Jazz: {}, Classical: { Hindustani: {}, Carnatic: {} } },
  'Food and drink': { 'Street food': {} },
  Sports: { Running: { '10K': {}, Marathon: {} } },
  Technology: { 'Web development': { Backend: {}, Frontend: {} } },
  Workshops: { Crafts: { Pottery: {} } },
};

// `offset` is measured from the moment of seeding: negative is already published.
const EVENTS = [
  {
    title: 'Jazz night at the boathouse', category: 'Jazz', user: 'usera', offset: -5 * HOUR, photos: 3,
    slug: 'jazz', description: 'Two sets from a five-piece band on the riverside deck. Doors open at 7 pm and seating is first come, first served.',
  },
  {
    title: 'Riverside sunrise 10K', category: '10K', user: 'userb', offset: -DAY - 3 * HOUR, photos: 2,
    slug: 'run', description: 'A flat, traffic-free loop along the river. Water stations every 2.5 km and breakfast at the finish line.',
  },
  {
    title: 'Old town street food walk', category: 'Street food', user: 'usera', offset: -DAY - 9 * HOUR, photos: 2,
    slug: 'food', description: 'Eight stalls in three hours with a local guide. Come hungry, and tell us about allergies when you book.',
  },
  {
    title: 'Backend developers meetup', category: 'Backend', user: 'userb', offset: 183 * DAY, photos: 2,
    slug: 'meetup', description: 'Three short talks on queues, time zones and database indexes, followed by open questions and pizza.',
  },
  {
    title: 'First bowl: wheel pottery for beginners', category: 'Pottery', user: 'usera', offset: 365 * DAY, photos: 2,
    slug: 'pottery', description: 'Learn to centre clay and throw a small bowl. We glaze and fire it for you to collect two weeks later.',
  },
  {
    title: 'Morning raga recital', category: 'Hindustani', user: 'usera', offset: -4 * DAY, photos: 1, trashed: true,
    slug: 'raga', description: 'An hour of morning ragas on sitar and tabla. This one sits in the trash so that restoring can be tried.',
  },
];

const createCategories = async (tree, parentId = null, ids = {}) => {
  for (const [name, children] of Object.entries(tree)) {
    const { id } = await Category.create({ name, parentId });
    ids[name] = id;
    await createCategories(children, id, ids);
  }
  return ids;
};

const copyPhotos = (slug, count) => Promise.all(Array.from({ length: count }, async (_, index) => {
  const filename = `sample-${slug}-${index + 1}.jpg`;
  const source = path.join(BACKEND_ROOT, 'seed-assets', filename);
  await copyFile(source, path.join(env.uploads.dir, filename));
  return { filename, originalName: `${slug}-${index + 1}.jpg`, mimeType: 'image/jpeg', size: (await stat(source)).size };
}));

export const seed = async () => {
  const users = {};
  for (const { password, ...user } of USERS) {
    users[user.username] = await User.create({ ...user, passwordHash: await bcrypt.hash(password, 10) });
  }
  const categoryIds = await createCategories(CATEGORIES);
  const now = Math.floor(Date.now() / 60_000) * 60_000;

  for (const { title, description, category, user, offset, photos, slug, trashed } of EVENTS) {
    const event = await Event.create({
      title,
      description,
      categoryId: categoryIds[category],
      userId: users[user].id,
      timezone: users[user].timezone,
      publishAt: new Date(now + offset),
      media: await copyPhotos(slug, photos),
    }, { include: ['media'] });
    if (trashed) await event.destroy();
  }
};
