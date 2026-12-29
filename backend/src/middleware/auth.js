import { authenticate } from '../services/sessions.js';
import { HttpError } from '../utils/httpError.js';

export const requireAuth = async (req, res, next) => {
  const [scheme, token] = (req.get('authorization') ?? '').split(' ');
  const session = await authenticate(scheme === 'Bearer' ? token : undefined);
  req.session = session;
  req.user = session.user;
  next();
};

export const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') throw new HttpError(403, 'FORBIDDEN', 'Only an admin can do this.');
  next();
};
