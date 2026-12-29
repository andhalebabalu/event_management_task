// Creates backend/.env, the database, the tables and the sample data.
// Safe to run again: existing data is left alone unless --reset is passed.
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import mysql from 'mysql2/promise';

const envFile = new URL('../.env', import.meta.url);
if (!existsSync(envFile)) {
  const example = await readFile(new URL('../.env.example', import.meta.url), 'utf8');
  await writeFile(envFile, example.replace('JWT_SECRET=change-me', `JWT_SECRET=${randomBytes(48).toString('hex')}`));
  console.log('Created backend/.env with a random JWT secret.');
}

const { env } = await import('../src/config/env.js');
const { host, port, user, password, name } = env.db;

try {
  const connection = await mysql.createConnection({ host, port, user, password });
  await connection.query('CREATE DATABASE IF NOT EXISTS ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci', [name]);
  await connection.end();
} catch (err) {
  console.error(`Cannot connect to MySQL at ${host}:${port} as "${user}": ${err.message || err.code}`);
  console.error('Start MySQL and check the DB_ values in backend/.env, then run this again.');
  process.exit(1);
}

const { sequelize, User } = await import('../src/models/index.js');
const { seed } = await import('./seed.js');

if (process.argv.includes('--reset')) {
  await sequelize.query('SET FOREIGN_KEY_CHECKS = 0');
  await sequelize.drop();
  await sequelize.query('SET FOREIGN_KEY_CHECKS = 1');
}
await sequelize.sync();

if (await User.count()) {
  console.log(`Database "${name}" already has data. Use "npm run db:reset" to erase it and start over.`);
} else {
  await seed();
  console.log(`Database "${name}" is ready with sample data.`);
}
await sequelize.close();
