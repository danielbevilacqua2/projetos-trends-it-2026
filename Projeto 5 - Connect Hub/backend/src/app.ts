import cors from 'cors';
import express, { type Express } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import type { AppConfig } from './config/env.js';
import { AuthController } from './controllers/authController.js';
import { ContactController } from './controllers/contactController.js';
import { createAuthMiddleware } from './middlewares/authMiddleware.js';
import { errorMiddleware, notFoundMiddleware } from './middlewares/errorMiddleware.js';
import { ContactRepository } from './repositories/contactRepository.js';
import { UserRepository } from './repositories/userRepository.js';
import { createAuthRoutes } from './routes/authRoutes.js';
import { createContactRoutes } from './routes/contactRoutes.js';
import { AuthService } from './services/authService.js';
import { ContactService } from './services/contactService.js';

export interface CreateAppOptions {
  db: DatabaseSync;
  config: AppConfig;
}

export function createApp({ db, config }: CreateAppOptions): Express {
  const app = express();

  app.use(
    cors({
      origin: (origin, callback) => {
        // Permite requisições sem Origin (curl, Supertest, server-to-server)
        if (!origin) {
          callback(null, true);
          return;
        }
        if (config.corsOrigins.includes('*') || config.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '100kb' }));

  // Injeção de dependências entre camadas (RNF-001)
  const userRepository = new UserRepository(db);
  const contactRepository = new ContactRepository(db);

  const authService = new AuthService(
    userRepository,
    config.jwtSecret,
    config.jwtExpiresIn
  );
  const contactService = new ContactService(contactRepository);

  const authMiddleware = createAuthMiddleware(config.jwtSecret, userRepository);

  const authController = new AuthController(authService);
  const contactController = new ContactController(contactService);

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'connect-hub-api',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', createAuthRoutes(authController, authMiddleware));
  app.use('/api/contacts', createContactRoutes(contactController, authMiddleware));

  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
}
