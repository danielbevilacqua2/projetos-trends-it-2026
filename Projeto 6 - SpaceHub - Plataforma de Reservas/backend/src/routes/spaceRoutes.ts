import { Router, type RequestHandler } from 'express';
import type { SpaceController } from '../controllers/spaceController.js';
import { requireRole } from '../middlewares/authMiddleware.js';

export function createSpaceRoutes(
  spaceController: SpaceController,
  requireAuth: RequestHandler,
  uploadImage: RequestHandler,
): Router {
  const router = Router();

  // Public catalog search & details
  router.get('/spaces', spaceController.search);
  router.get('/spaces/:id', spaceController.getById);

  // Host-only management routes
  router.get('/host/spaces', requireAuth, requireRole('HOST'), spaceController.listHostSpaces);
  router.post('/spaces', requireAuth, requireRole('HOST'), uploadImage, spaceController.create);
  router.put('/spaces/:id', requireAuth, requireRole('HOST'), uploadImage, spaceController.update);
  router.delete('/spaces/:id', requireAuth, requireRole('HOST'), spaceController.delete);

  return router;
}
