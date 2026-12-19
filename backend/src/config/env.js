import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const toInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

const requiredInProduction = ['JWT_SECRET', 'DB_HOST', 'DB_USER', 'DB_NAME', 'ADMIN_PASSWORD'];

const isProduction = process.env.NODE_ENV === 'production';

if (isProduction) {
  const missing = requiredInProduction.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
  if (process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters in production');
  }
}

function parseCorsOrigins(value) {
  const candidates = (value || 'http://localhost:5173').split(',').map((origin) => origin.trim()).filter(Boolean);
  const valid = [];
  for (const origin of candidates) {
    if (origin === '*') {
      console.warn('Ignoring wildcard CORS origin: credentials cannot be used with "*".');
      continue;
    }
    try {
      const parsed = new URL(origin);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') valid.push(origin);
      else console.warn(`Ignoring unsupported CORS origin: ${origin}`);
    } catch {
      console.warn(`Ignoring malformed CORS origin: ${origin}`);
    }
  }
  return valid.length > 0 ? valid : ['http://localhost:5173'];
}

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: toInt(process.env.PORT, 5000),
  logHttpRequests: process.env.LOG_HTTP_REQUESTS !== 'false',
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: toInt(process.env.DB_PORT, 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'nyakabaya_attendance',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'development-only-secret-change-me-please-32chars',
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  },
  admin: {
    fullName: process.env.ADMIN_FULL_NAME || 'System Administrator',
    email: process.env.ADMIN_EMAIL || 'admin@nyakabaya.rw',
    username: process.env.ADMIN_USERNAME || 'admin',
    password: process.env.ADMIN_PASSWORD || 'Admin@12345',
  },
  corsOrigin: parseCorsOrigins(process.env.CORS_ORIGIN),
  uploads: {
    dir: process.env.UPLOAD_DIR || 'uploads',
    maxMb: toInt(process.env.MAX_UPLOAD_MB, 2),
  },
  rateLimit: {
    windowMinutes: toInt(process.env.RATE_LIMIT_WINDOW_MINUTES, 15),
    max: toInt(process.env.RATE_LIMIT_MAX, 300),
    loginMax: toInt(process.env.LOGIN_RATE_LIMIT_MAX, 20),
  },
};

export default config;
