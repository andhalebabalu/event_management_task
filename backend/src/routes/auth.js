import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { loginLimiter } from '../middleware/loginLimiter.js';
import { validate } from '../middleware/validate.js';
import { login, logout, publicSession, publicUser } from '../services/sessions.js';
import { loginSchema, profileSchema } from './schemas.js';

export const authRouter = Router();

authRouter.post('/login', validate(loginSchema), loginLimiter, async (req, res) => {
  const data = await login({ ...req.valid.body, userAgent: req.get('user-agent'), ip: req.ip });
  res.json({ success: true, message: 'Logged in.', data });
});

authRouter.post('/logout', requireAuth, async (req, res) => {
  await logout(req.session);
  res.json({ success: true, message: 'Logged out.' });
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ success: true, data: { user: publicUser(req.user), session: publicSession(req.session) } });
});

authRouter.patch('/me', requireAuth, validate(profileSchema), async (req, res) => {
  await req.user.update(req.valid.body);
  res.json({ success: true, message: 'Time zone updated.', data: { user: publicUser(req.user) } });
});
