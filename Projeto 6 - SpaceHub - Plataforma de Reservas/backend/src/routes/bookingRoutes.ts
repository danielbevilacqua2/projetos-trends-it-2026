import { Router, type RequestHandler } from 'express';
import type { BookingController } from '../controllers/bookingController.js';

export function createBookingRoutes(
  bookingController: BookingController,
  requireAuth: RequestHandler,
): Router {
  const router = Router();

  router.post('/', requireAuth, bookingController.create);
  router.get('/me', requireAuth, bookingController.listMine);
  router.patch('/:id/cancel', requireAuth, bookingController.cancel);

  return router;
}
