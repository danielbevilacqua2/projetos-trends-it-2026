import { Router, type RequestHandler } from 'express';
import type { AuthController } from '../controllers/authController.js';

export function createAuthRoutes(
  authController: AuthController,
  requireAuth: RequestHandler,
): Router {
  const router = Router();

  router.post('/register', authController.register);
  router.post('/login', authController.login);
  router.get('/me', requireAuth, authController.me);
  router.post('/logout', requireAuth, authController.logout);

  return router;
}
