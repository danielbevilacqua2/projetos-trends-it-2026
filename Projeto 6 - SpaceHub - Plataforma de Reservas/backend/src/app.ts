import fs from 'node:fs';
import express, { type Express } from 'express';
import cors from 'cors';
import type { DatabaseSync } from 'node:sqlite';
import { env, type EnvConfig } from './config/env.js';
import { createDatabase } from './db/database.js';
import { AppError } from './errors/AppError.js';
import { createRequireAuth } from './middlewares/authMiddleware.js';
import { errorMiddleware } from './middlewares/errorMiddleware.js';
import { createImageUploadMiddleware } from './middlewares/uploadMiddleware.js';
import { UserRepository } from './repositories/userRepository.js';
import { SpaceRepository } from './repositories/spaceRepository.js';
import { BookingRepository } from './repositories/bookingRepository.js';
import { TokenService } from './services/tokenService.js';
import { AuthService } from './services/authService.js';
import { SpaceService } from './services/spaceService.js';
import { BookingService } from './services/bookingService.js';
import { AuthController } from './controllers/authController.js';
import { SpaceController } from './controllers/spaceController.js';
import { BookingController } from './controllers/bookingController.js';
import { createAuthRoutes } from './routes/authRoutes.js';
import { createSpaceRoutes } from './routes/spaceRoutes.js';
import { createBookingRoutes } from './routes/bookingRoutes.js';
import { createStorageService, type StorageService } from './storage/storageService.js';

export interface AppInstance {
  app: Express;
  db: DatabaseSync;
  close: () => void;
}

export function createApp(overrides?: {
  config?: Partial<EnvConfig>;
  storageService?: StorageService;
}): AppInstance {
  const config: EnvConfig = { ...env, ...(overrides?.config ?? {}) };
  const db = createDatabase(config.databasePath);
  const storageService =
    overrides?.storageService ?? createStorageService(config.storageDriver, config.uploadDir);

  fs.mkdirSync(config.uploadDir, { recursive: true });

  const tokenService = new TokenService(config.jwtSecret, config.jwtExpiresIn);
  const userRepository = new UserRepository(db);
  const spaceRepository = new SpaceRepository(db);
  const bookingRepository = new BookingRepository(db);

  const authService = new AuthService(userRepository, tokenService);
  const spaceService = new SpaceService(spaceRepository, storageService, config.maxUploadBytes);
  const bookingService = new BookingService(bookingRepository);

  const authController = new AuthController(authService);
  const spaceController = new SpaceController(spaceService, bookingRepository);
  const bookingController = new BookingController(bookingService);

  const requireAuth = createRequireAuth(tokenService);
  const uploadImage = createImageUploadMiddleware(config.maxUploadBytes);

  const app = express();

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    next();
  });

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || config.corsOrigins.includes('*') || config.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new AppError('Origem não permitida pela política de CORS.', 403, 'CORS_FORBIDDEN'));
      },
      credentials: true,
    }),
  );

  app.use(express.json({ limit: '1mb' }));

  app.use('/uploads', express.static(config.uploadDir, { dotfiles: 'deny', index: false }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'spacehub-api' });
  });

  app.use('/api/auth', createAuthRoutes(authController, requireAuth));
  app.use('/api', createSpaceRoutes(spaceController, requireAuth, uploadImage));
  app.use('/api/bookings', createBookingRoutes(bookingController, requireAuth));

  app.use((_req, _res, next) => {
    next(new AppError('Rota não encontrada.', 404, 'NOT_FOUND'));
  });

  app.use(errorMiddleware);

  return {
    app,
    db,
    close: () => {
      db.close();
    },
  };
}
