import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

const id = { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true };

export const User = sequelize.define('User', {
  id,
  name: { type: DataTypes.STRING(100), allowNull: false },
  username: { type: DataTypes.STRING(50), allowNull: false },
  email: { type: DataTypes.STRING(150), allowNull: false },
  passwordHash: { type: DataTypes.STRING(100), allowNull: false },
  role: { type: DataTypes.ENUM('admin', 'user'), allowNull: false, defaultValue: 'user' },
  timezone: { type: DataTypes.STRING(64), allowNull: false, defaultValue: 'UTC' },
}, {
  tableName: 'users',
  indexes: [
    { name: 'uq_users_username', unique: true, fields: ['username'] },
    { name: 'uq_users_email', unique: true, fields: ['email'] },
  ],
});

/** One row per login. A user has at most one row with endedAt = NULL. */
export const Session = sequelize.define('Session', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  browser: { type: DataTypes.STRING(50), allowNull: false },
  os: { type: DataTypes.STRING(50), allowNull: false },
  ip: { type: DataTypes.STRING(45) },
  endedAt: DataTypes.DATE,
  endReason: DataTypes.ENUM('replaced', 'logout'),
}, {
  tableName: 'sessions',
  indexes: [{ name: 'ix_sessions_user_ended', fields: ['user_id', 'ended_at'] }],
});

export const Category = sequelize.define('Category', {
  id,
  name: { type: DataTypes.STRING(100), allowNull: false },
  // parentId, or 0 for top level. NULLs never collide in a unique index, so
  // this column is what stops two top-level categories sharing a name.
  parentKey: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
}, {
  tableName: 'categories',
  indexes: [{ name: 'uq_categories_parent_name', unique: true, fields: ['parent_key', 'name'] }],
  hooks: {
    beforeValidate: (category) => {
      category.parentKey = category.parentId ?? 0;
    },
  },
});

/** `paranoid` gives the temporary delete: deletedAt is set and the row is hidden. */
export const Event = sequelize.define('Event', {
  id,
  title: { type: DataTypes.STRING(150), allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: false },
  publishAt: { type: DataTypes.DATE, allowNull: false },
  timezone: { type: DataTypes.STRING(64), allowNull: false }, // zone the author scheduled in
}, {
  tableName: 'events',
  paranoid: true,
  indexes: [{ name: 'ix_events_deleted_publish', fields: ['deleted_at', 'publish_at'] }],
});

export const EventMedia = sequelize.define('EventMedia', {
  id,
  filename: { type: DataTypes.STRING(100), allowNull: false },
  originalName: { type: DataTypes.STRING(255), allowNull: false },
  mimeType: { type: DataTypes.STRING(50), allowNull: false },
  size: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
}, { tableName: 'event_media', updatedAt: false });

const fk = (name, allowNull = false) => ({ name, allowNull });

User.hasMany(Session, { foreignKey: fk('userId'), onDelete: 'CASCADE' });
Session.belongsTo(User, { as: 'user', foreignKey: fk('userId') });
Session.belongsTo(Session, { as: 'replacedBy', foreignKey: fk('replacedById', true), onDelete: 'SET NULL' });

Category.belongsTo(Category, { as: 'parent', foreignKey: fk('parentId', true), onDelete: 'RESTRICT' });

Event.belongsTo(User, { as: 'user', foreignKey: fk('userId'), onDelete: 'RESTRICT' });
Event.belongsTo(Category, { as: 'category', foreignKey: fk('categoryId'), onDelete: 'RESTRICT' });
Event.hasMany(EventMedia, { as: 'media', foreignKey: fk('eventId'), onDelete: 'CASCADE' });
EventMedia.belongsTo(Event, { foreignKey: fk('eventId') });

export { sequelize };
