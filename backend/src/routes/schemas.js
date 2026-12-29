import { z } from 'zod';
import { EVENT_STATUSES } from '../services/events.js';
import { isTimezone } from '../utils/time.js';

const text = (label, max, min = 1) => z
  .string({ error: `${label} is required.` })
  .trim()
  .min(min, min === 1 ? `${label} is required.` : `${label} must be at least ${min} characters.`)
  .max(max, `${label} must be ${max} characters or fewer.`);

const timezone = z
  .string({ error: 'Time zone is required.' })
  .refine(isTimezone, 'Use an IANA time zone such as Asia/Kolkata.');

const id = (message) => z.coerce.number({ error: message }).int(message).positive(message);

export const loginSchema = z.object({
  username: text('Username', 50),
  password: z.string({ error: 'Password is required.' }).min(1, 'Password is required.').max(72, 'Password is too long.'),
  timezone: timezone.optional(),
});

export const profileSchema = z.object({ timezone });

export const eventSchema = z.object({
  title: text('Title', 150, 3),
  description: text('Description', 5000, 10),
  categoryId: id('Choose a category.'),
  publishAt: text('Publish date and time', 40),
  timezone: timezone.optional(),
});

export const listSchema = z.object({
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(150).optional(),
  timezone: timezone.optional(),
});

export const adminListSchema = listSchema.extend({
  status: z.enum(EVENT_STATUSES, { error: `Status must be one of: ${EVENT_STATUSES.join(', ')}.` }).default('all'),
});

export const deleteSchema = z.object({
  mode: z.enum(['temporary', 'permanent'], { error: 'Set mode to temporary or permanent.' }),
});

export const categorySchema = z.object({
  name: text('Name', 100, 2),
  parentId: id('Choose a valid parent category.').nullish().transform((value) => value ?? null),
});
