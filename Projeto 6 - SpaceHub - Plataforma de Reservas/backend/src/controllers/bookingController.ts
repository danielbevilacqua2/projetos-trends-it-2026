import type { NextFunction, Request, Response } from 'express';
import type { BookingService } from '../services/bookingService.js';

export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  create = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const booking = this.bookingService.createBooking(req.user!.userId, req.body ?? {});
      res.status(201).json({ booking });
    } catch (error) {
      next(error);
    }
  };

  listMine = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const result = this.bookingService.getMyBookings(req.user!.userId);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  cancel = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const bookingId = Number(req.params.id);
      const booking = this.bookingService.cancelBooking(bookingId, req.user!.userId);
      res.status(200).json({ booking });
    } catch (error) {
      next(error);
    }
  };
}
