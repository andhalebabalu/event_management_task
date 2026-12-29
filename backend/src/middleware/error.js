import multer from 'multer';
import { env } from '../config/env.js';
import { HttpError, invalid } from '../utils/httpError.js';

const { maxPhotos, maxPhotoMb } = env.uploads;
const UPLOAD_MESSAGES = {
  LIMIT_FILE_SIZE: `Each photo must be ${maxPhotoMb} MB or smaller.`,
  LIMIT_FILE_COUNT: `Add at most ${maxPhotos} photos.`,
  LIMIT_UNEXPECTED_FILE: 'Send photos in the "photos" field.',
};

const normalise = (err) => {
  if (err instanceof HttpError) return err;
  if (err instanceof multer.MulterError) {
    return invalid([{ field: 'photos', message: UPLOAD_MESSAGES[err.code] ?? err.message }]);
  }
  // Malformed JSON, oversized or broken bodies: raised by the parsers with a 4xx status.
  if (err.status >= 400 && err.status < 500) return new HttpError(err.status, 'BAD_REQUEST', err.message);
  if (/^(Unexpected end of form|Multipart: )/.test(err.message)) {
    return new HttpError(400, 'BAD_REQUEST', 'The upload is incomplete or malformed.');
  }
  console.error(err);
  return new HttpError(500, 'SERVER_ERROR', 'Something went wrong on the server.');
};

export const apiNotFound = (req) => {
  throw new HttpError(404, 'NOT_FOUND', `No API route for ${req.method} ${req.originalUrl}.`);
};

// Express recognises error handlers by their four parameters.
export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  const { status, code, message, extra } = normalise(err);
  return res.status(status).json({ success: false, code, message, ...extra });
};
