// Runs the real API against a database of its own per test file (<DB_NAME>_test_<file>),
// which is wiped on every run. Separate databases let the files run in parallel.
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before } from 'node:test';
import mysql from 'mysql2/promise';

process.env.JWT_SECRET ||= 'test-secret';
export const { env } = await import('../src/config/env.js');
env.db.name += `_test_${path.basename(process.argv[1], '.test.js')}`;
env.uploads.dir = await mkdtemp(path.join(tmpdir(), 'event-uploads-'));

const { app } = await import('../src/app.js');
const { sequelize } = await import('../src/models/index.js');
const { startRealtime } = await import('../src/realtime.js');
const { seed } = await import('../scripts/seed.js');

export const SAFARI = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15';
export const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
export const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

const server = createServer(app);
export let base;

before(async () => {
  const { host, port, user, password, name } = env.db;
  const connection = await mysql.createConnection({ host, port, user, password });
  await connection.query('DROP DATABASE IF EXISTS ??', [name]);
  await connection.query('CREATE DATABASE ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci', [name]);
  await connection.end();
  await sequelize.sync();
  await seed();
  startRealtime(server);
  await new Promise((resolve) => server.listen(0, resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.closeAllConnections();
  await sequelize.close();
  await rm(env.uploads.dir, { recursive: true, force: true });
});

export const call = async (method, url, { token, body, ua = CHROME } = {}) => {
  const isForm = body instanceof FormData;
  const response = await fetch(`${base}/api${url}`, {
    method,
    headers: {
      'user-agent': ua,
      ...(token && { authorization: `Bearer ${token}` }),
      ...(body && !isForm && { 'content-type': 'application/json' }),
    },
    body: isForm || !body ? body : JSON.stringify(body),
  });
  return { status: response.status, headers: response.headers, ...(await response.json()) };
};

export const login = async (username, ua) => {
  const password = username === 'admin' ? 'Admin@123' : 'User@123';
  return (await call('POST', '/auth/login', { body: { username, password }, ua })).data.token;
};

export const eventForm = (fields = {}, photos = [PNG, PNG]) => {
  const form = new FormData();
  const values = { title: 'Test event', description: 'A description long enough.', categoryId: 1, publishAt: '2020-01-01T10:00', ...fields };
  Object.entries(values).forEach(([key, value]) => value !== undefined && form.append(key, value));
  photos.forEach((photo, index) => form.append('photos', new Blob([photo], { type: 'image/png' }), `photo-${index}.png`));
  return form;
};

export const fieldsOf = (response) => response.errors.map(({ field }) => field).sort();
export const flatten = (nodes) => nodes.flatMap((node) => [node, ...flatten(node.children)]);
