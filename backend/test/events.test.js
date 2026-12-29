import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { call, env, eventForm, fieldsOf, flatten, login, PNG } from './helpers.js';

test('a scheduled event stays out of the list until its time passes', async () => {
  const token = await login('usera');
  const titles = async () => (await call('GET', '/events?limit=100', { token })).data.events.map(({ title }) => title);
  const publishAt = new Date(Date.now() + 2500).toISOString();
  const created = await call('POST', '/events', { token, body: eventForm({ title: 'Publishes soon', publishAt }) });
  assert.equal(created.status, 201);
  assert.equal(created.data.event.status, 'not_published');
  assert.equal(created.data.event.media.length, 2);
  assert.ok(!(await titles()).includes('Publishes soon'));
  await new Promise((resolve) => setTimeout(resolve, 3000));
  assert.ok((await titles()).includes('Publishes soon'));
});

test('publish time is read in the author zone and shown in the viewer zone', async () => {
  const token = await login('usera');
  const { data } = await call('POST', '/events', { token, body: eventForm({ title: 'Zoned', publishAt: '2020-07-01T20:00', timezone: 'Asia/Kolkata' }) });
  assert.equal(data.event.publishAt.utc, '2020-07-01T14:30:00.000Z');

  const inZone = async (zone) => (await call('GET', `/events?search=Zoned&timezone=${zone}`, { token })).data.events[0].publishAt;
  assert.equal((await inZone('America/New_York')).local, '2020-07-01T10:30:00-04:00');
  assert.equal((await inZone('Asia/Tokyo')).display, '1 Jul 2020, 11:30 pm');
  assert.equal((await call('GET', '/events?timezone=Mars/Base', { token })).status, 422);

  assert.equal((await call('PATCH', '/auth/me', { token, body: { timezone: 'Europe/London' } })).status, 200);
  const saved = await call('GET', '/events?search=Zoned', { token });
  assert.equal(saved.data.events[0].publishAt.local, '2020-07-01T15:30:00+01:00');
});

test('event creation rejects bad input and keeps no files', async () => {
  const token = await login('usera');
  const before = (await readdir(env.uploads.dir)).length;
  const post = (fields, photos) => call('POST', '/events', { token, body: eventForm(fields, photos) });

  assert.deepEqual(fieldsOf(await post({ title: '', description: undefined, categoryId: 'x', publishAt: '' })), ['categoryId', 'description', 'publishAt', 'title']);
  assert.deepEqual(fieldsOf(await post({ categoryId: 9999 }, [])), ['categoryId', 'photos']);
  assert.deepEqual(fieldsOf(await post({ publishAt: '2026-02-30T10:00' })), ['publishAt']);
  // 02:30 is skipped when New York clocks go forward.
  assert.deepEqual(fieldsOf(await post({ publishAt: '2026-03-08T02:30', timezone: 'America/New_York' })), ['publishAt']);
  assert.deepEqual(fieldsOf(await post({}, [Buffer.from('<script>alert(1)</script>')])), ['photos']);
  assert.deepEqual(fieldsOf(await post({}, Array(env.uploads.maxPhotos + 1).fill(PNG))), ['photos']);
  await new Promise((resolve) => setTimeout(resolve, 300));
  assert.equal((await readdir(env.uploads.dir)).length, before);
});

test('users delete only their own events', async () => {
  const [a, b] = [await login('usera'), await login('userb')];
  const { data } = await call('POST', '/events', { token: a, body: eventForm() });
  const url = `/events/${data.event.id}`;
  assert.equal((await call('DELETE', url, { token: b })).status, 404);
  assert.equal((await call('DELETE', url, { token: a })).status, 200);
  assert.equal((await call('DELETE', url, { token: a })).status, 404);
  assert.equal((await call('DELETE', '/events/abc', { token: a })).status, 422);
});

test('admin filters events and sees user and media details', async () => {
  assert.equal((await call('GET', '/admin/events', { token: await login('usera') })).status, 403);
  const token = await login('admin');
  const list = async (status) => (await call('GET', `/admin/events?limit=100&status=${status}`, { token })).data;
  const [published, waiting, trash] = [await list('published'), await list('not_published'), await list('trash')];
  assert.ok(published.events.length && published.events.every(({ status, deletedAt }) => status === 'published' && !deletedAt));
  assert.ok(waiting.events.length && waiting.events.every(({ status }) => status === 'not_published'));
  assert.ok(trash.events.length && trash.events.every(({ deletedAt }) => deletedAt));
  assert.equal(published.counts.published, published.pagination.total);
  assert.equal(published.counts.trash, trash.pagination.total);
  assert.ok(published.events[0].user.email && published.events[0].media[0].size > 0);
  assert.equal((await call('GET', '/admin/events?status=wrong', { token })).status, 422);
});

test('admin deletes temporarily, restores, then deletes permanently', async () => {
  const { data } = await call('POST', '/events', { token: await login('usera'), body: eventForm() });
  const token = await login('admin');
  const url = `/admin/events/${data.event.id}`;
  const files = data.event.media.map((item) => path.basename(item.url));
  const onDisk = async () => (await readdir(env.uploads.dir)).filter((name) => files.includes(name)).length;

  assert.equal((await call('DELETE', url, { token })).status, 422);
  assert.equal((await call('DELETE', `${url}?mode=temporary`, { token })).status, 200);
  assert.equal(await onDisk(), 2);
  assert.equal((await call('POST', `${url}/restore`, { token })).status, 200);
  assert.equal((await call('POST', `${url}/restore`, { token })).status, 404);
  await call('DELETE', `${url}?mode=temporary`, { token });
  assert.equal((await call('DELETE', `${url}?mode=permanent`, { token })).status, 200);
  assert.equal(await onDisk(), 0);
  assert.equal((await call('POST', `${url}/restore`, { token })).status, 404);
});

test('categories nest to any depth and names are unique per level', async () => {
  const token = await login('admin');
  const add = (name, parentId) => call('POST', '/admin/categories', { token, body: { name, parentId } });
  let parentId = null;
  for (let depth = 1; depth <= 15; depth += 1) parentId = (await add('Nested', parentId)).data.category.id;

  const { categories } = (await call('GET', '/admin/categories', { token })).data;
  assert.equal(flatten(categories).filter(({ name }) => name === 'Nested').length, 15);
  assert.deepEqual(fieldsOf(await add('nested', null)), ['name']);
  assert.deepEqual(fieldsOf(await add('  ', null)), ['name']);
  assert.deepEqual(fieldsOf(await add('Orphan', 9999)), ['parentId']);
  assert.equal((await call('POST', '/admin/categories', { token: await login('usera'), body: { name: 'Nope' } })).status, 403);
});
