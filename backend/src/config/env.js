import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

export const BACKEND_ROOT = fileURLToPath(new URL('../../', import.meta.url));
dotenv.config({ path: `${BACKEND_ROOT}.env`, quiet: true });

const required = (name) => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name}. Run "npm run db:setup" or copy backend/.env.example to backend/.env.`);
  return value;
};

const number = (name, fallback) => {
  const value = Number(process.env[name] || fallback);
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${name} must be a positive number.`);
  return value;
};

const jwtSecret = required('JWT_SECRET');
if (jwtSecret === 'change-me') {
  throw new Error('JWT_SECRET is still the placeholder. Set a long random value in backend/.env.');
}

export const env = {
  port: number('PORT', 4000),
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: number('DB_PORT', 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    name: process.env.DB_NAME || 'event_publisher',
  },
  jwt: { secret: jwtSecret, expiresIn: process.env.JWT_EXPIRES_IN || '12h' },
  login: {
    maxAttempts: number('LOGIN_MAX_ATTEMPTS', 5),
    windowMinutes: number('LOGIN_WINDOW_MINUTES', 15),
  },
  uploads: {
    dir: `${BACKEND_ROOT}uploads`,
    maxPhotos: number('MAX_PHOTOS', 10),
    maxPhotoMb: number('MAX_PHOTO_MB', 5),
  },
};
