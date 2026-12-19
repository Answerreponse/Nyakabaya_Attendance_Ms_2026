import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import multer from 'multer';
import config from '../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const uploadRoot = path.resolve(__dirname, '../../', config.uploads.dir);

if (!fs.existsSync(uploadRoot)) {
  fs.mkdirSync(uploadRoot, { recursive: true });
}

const EXTENSION_BY_MIME = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif'],
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadRoot),
  filename: (_req, file, cb) => {
    const extension = EXTENSION_BY_MIME.get(file.mimetype);
    cb(null, `${Date.now()}-${crypto.randomUUID()}${extension}`);
  },
});

export const uploadMemberPhoto = multer({
  storage,
  limits: {
    fileSize: config.uploads.maxMb * 1024 * 1024,
    files: 1,
    fields: 20,
    fieldSize: 16 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    if (!EXTENSION_BY_MIME.has(file.mimetype)) {
      return cb(new Error('Only JPEG, PNG, WEBP or GIF images are allowed'));
    }
    return cb(null, true);
  },
}).single('photo');

export default uploadMemberPhoto;
