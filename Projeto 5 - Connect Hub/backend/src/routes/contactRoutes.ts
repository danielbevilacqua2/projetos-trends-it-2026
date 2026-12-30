import { Router, type RequestHandler } from 'express';
import type { ContactController } from '../controllers/contactController.js';
import { asyncHandler } from '../middlewares/errorMiddleware.js';

export function createContactRoutes(
  contactController: ContactController,
  authMiddleware: RequestHandler
): Router {
  const router = Router();

  // RF-003 / RI-002: Todas as rotas de negócio exigem JWT válido
  router.use(authMiddleware);

  router.get('/', asyncHandler(contactController.list));
  router.get('/:id', asyncHandler(contactController.getById));
  router.post('/', asyncHandler(contactController.create));
  router.put('/:id', asyncHandler(contactController.update));
  router.delete('/:id', asyncHandler(contactController.remove));

  return router;
}
