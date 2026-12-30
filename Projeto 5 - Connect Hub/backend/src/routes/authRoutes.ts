import { Router, type RequestHandler } from 'express';
import type { AuthController } from '../controllers/authController.js';
import { asyncHandler } from '../middlewares/errorMiddleware.js';

export function createAuthRoutes(
  authController: AuthController,
  authMiddleware: RequestHandler
): Router {
  const router = Router();

  router.post('/register', asyncHandler(authController.register));
  router.post('/login', asyncHandler(authController.login));
  router.get('/me', authMiddleware, asyncHandler(authController.me));

  return router;
}
