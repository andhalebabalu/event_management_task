import { Sequelize } from 'sequelize';
import { env } from './env.js';

export const sequelize = new Sequelize(env.db.name, env.db.user, env.db.password, {
  host: env.db.host,
  port: env.db.port,
  dialect: 'mysql',
  timezone: '+00:00', // every DATETIME is stored and read as UTC
  logging: false,
  define: { underscored: true, charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
});
