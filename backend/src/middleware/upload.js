import { randomUUID } from 'node:crypto';
import { open, rm } from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import { env } from '../config/env.js';
import { invalid } from '../utils/httpError.js';

const { dir, maxPhotos, maxPhotoMb } = env.uploads;

const EXTENSIONS = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };

const SIGNATURES = {
  'image/jpeg': (b) => b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])),
  'image/png': (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/webp': (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP',
  'image/gif': (b) => /^GIF8[79]a$/.test(b.toString('latin1', 0, 6)),
};

const typeError = (name) => invalid([{ field: 'photos', message: `${name} is not a JPG, PNG, WebP or GIF image.` }]);

const parse = multer({
  storage: multer.diskStorage({
    destination: dir,
    filename: (req, file, done) => done(null, `${randomUUID()}${EXTENSIONS[file.mimetype]}`),
  }),
  limits: { files: maxPhotos, fileSize: maxPhotoMb * 1024 * 1024 },
  defParamCharset: 'utf8',
  fileFilter: (req, file, done) => (EXTENSIONS[file.mimetype] ? done(null, true) : done(typeError(file.originalname))),
}).array('photos');

export const removeFiles = (filenames) =>
  Promise.all(filenames.map((name) => rm(path.join(dir, name), { force: true }).catch(console.error)));

const readHeader = async (file) => {
  const handle = await open(file);
  try {
    const { buffer } = await handle.read(Buffer.alloc(12), 0, 12, 0);
    return buffer;
  } finally {
    await handle.close();
  }
};

/** The declared type comes from the client, so check the file's own signature too. */
const checkContents = async (req, res, next) => {
  await Promise.all((req.files ?? []).map(async (file) => {
    if (!SIGNATURES[file.mimetype](await readHeader(file.path))) throw typeError(file.originalname);
  }));
  next();
};

/** Uploaded files must not outlive a request that ends up rejected. */
const discardOnFailure = (req, res, next) => {
  res.on('finish', () => {
    if (res.statusCode >= 400 && req.files?.length) removeFiles(req.files.map((file) => file.filename));
  });
  next();
};

export const uploadPhotos = [discardOnFailure, parse, checkContents];
