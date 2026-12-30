import 'dotenv/config';
import path from 'node:path';

export type StorageDriver = 'local' | 'cloudinary' | 's3';

export interface EnvConfig {
  port: number;
  nodeEnv: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  corsOrigins: string[];
  databasePath: string;
  storageDriver: StorageDriver;
  uploadDir: string;
  maxUploadBytes: number;
}

const nodeEnv = process.env.NODE_ENV ?? 'development';
const rawJwtSecret = process.env.JWT_SECRET;

if (nodeEnv === 'production' && (!rawJwtSecret || rawJwtSecret.length < 16)) {
  throw new Error('JWT_SECRET obrigatório (mínimo 16 caracteres) em produção.');
}

const rawOrigins = process.env.CORS_ORIGIN ?? 'http://localhost:5173';
const corsOrigins = rawOrigins
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const storageDriver = (process.env.STORAGE_DRIVER ?? 'local') as StorageDriver;

export const env: EnvConfig = {
  port: Number(process.env.PORT ?? 3333),
  nodeEnv,
  jwtSecret: rawJwtSecret ?? 'dev-only-spacehub-secret-change-in-production-2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '8h',
  corsOrigins,
  databasePath: process.env.DATABASE_PATH ?? path.resolve(process.cwd(), 'data', 'spacehub.sqlite'),
  storageDriver,
  uploadDir: process.env.UPLOAD_DIR ?? path.resolve(process.cwd(), 'uploads'),
  maxUploadBytes: Number(process.env.MAX_UPLOAD_BYTES ?? 2 * 1024 * 1024), // 2MB
};
