import { existsSync } from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import { BACKEND_ROOT, env } from './config/env.js';
import { apiNotFound, errorHandler } from './middleware/error.js';
import { adminRouter } from './routes/admin.js';
import { authRouter } from './routes/auth.js';
import { eventsRouter } from './routes/events.js';

const CLIENT_DIR = path.join(BACKEND_ROOT, '../frontend/dist');

export const app = express();

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      'img-src': ["'self'", 'data:', 'blob:'],
      'upgrade-insecure-requests': null, // the app is served over plain http locally
    },
  },
}));

app.use('/uploads', express.static(env.uploads.dir, { index: false, fallthrough: false, maxAge: '7d', immutable: true }));

app.use('/api', express.json({ limit: '50kb' }));
app.get('/api/health', (req, res) => res.json({ success: true, message: 'API is running.' }));
app.use('/api/auth', authRouter);
app.use('/api/admin', adminRouter);
app.use('/api', eventsRouter);
app.use('/api', apiNotFound);

if (existsSync(CLIENT_DIR)) {
  app.use(express.static(CLIENT_DIR));
  app.get('/{*path}', (req, res) => res.sendFile(path.join(CLIENT_DIR, 'index.html')));
}

app.use(errorHandler);
