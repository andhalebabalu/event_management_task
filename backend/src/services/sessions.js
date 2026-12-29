import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { sequelize, Session, User } from '../models/index.js';
import { notifySessionEnded } from '../realtime.js';
import { HttpError } from '../utils/httpError.js';
import { parseUserAgent } from '../utils/userAgent.js';

// Compared against when the username is unknown, so both cases take equally long.
const DUMMY_HASH = bcrypt.hashSync('no-such-user', 10);

export const publicUser = ({ id, name, username, email, role, timezone }) => ({ id, name, username, email, role, timezone });

export const publicSession = ({ id, browser, os, createdAt }) => ({ id, browser, os, loggedInAt: createdAt });

const replacedPayload = ({ browser, os, createdAt }) => ({
  code: 'SESSION_REPLACED',
  message: `You logged in from another browser (${browser} on ${os}), so you have been logged out here.`,
  replacedBy: { browser, os, at: createdAt },
});

export const login = async ({ username, password, timezone, userAgent, ip }) => {
  const found = await User.findOne({ where: { username } });
  const matches = await bcrypt.compare(password, found?.passwordHash ?? DUMMY_HASH);
  if (!found || !matches) throw new HttpError(401, 'INVALID_CREDENTIALS', 'Username or password is incorrect.');

  const { user, session, replaced } = await sequelize.transaction(async (transaction) => {
    // Locking the user row makes simultaneous logins take turns, so only one session stays active.
    const locked = await User.findByPk(found.id, { transaction, lock: transaction.LOCK.UPDATE });
    const active = await Session.findAll({ where: { userId: locked.id, endedAt: null }, transaction });
    const created = await Session.create({ userId: locked.id, ip, ...parseUserAgent(userAgent) }, { transaction });
    await Session.update(
      { endedAt: new Date(), endReason: 'replaced', replacedById: created.id },
      { where: { id: active.map(({ id }) => id) }, transaction },
    );
    if (timezone) await locked.update({ timezone }, { transaction });
    return { user: locked, session: created, replaced: active };
  });

  replaced.forEach(({ id }) => notifySessionEnded(id, replacedPayload(session)));

  const token = jwt.sign({ sid: session.id }, env.jwt.secret, { subject: String(user.id), expiresIn: env.jwt.expiresIn });
  return { token, user: publicUser(user), session: publicSession(session), loggedOutSessions: replaced.length };
};

export const logout = async (session) => {
  await session.update({ endedAt: new Date(), endReason: 'logout' });
  notifySessionEnded(session.id, { code: 'SESSION_ENDED', message: 'You have been logged out.' });
};

/** Resolves a token to its live session (with user), or throws a 401 that says why it is not live. */
export const authenticate = async (token) => {
  if (!token) throw new HttpError(401, 'UNAUTHENTICATED', 'Log in to continue.');
  let claims;
  try {
    claims = jwt.verify(token, env.jwt.secret, { algorithms: ['HS256'] });
  } catch {
    throw new HttpError(401, 'SESSION_EXPIRED', 'Your session has expired. Log in again.');
  }
  const session = await Session.findByPk(claims.sid, { include: ['user', 'replacedBy'] });
  if (session && !session.endedAt) return session;
  if (session?.replacedBy) {
    const { message, code, replacedBy } = replacedPayload(session.replacedBy);
    throw new HttpError(401, code, message, { replacedBy });
  }
  throw new HttpError(401, 'SESSION_ENDED', 'You have been logged out. Log in again.');
};
