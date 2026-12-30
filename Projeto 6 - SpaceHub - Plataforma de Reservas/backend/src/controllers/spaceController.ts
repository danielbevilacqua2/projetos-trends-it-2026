import type { NextFunction, Request, Response } from 'express';
import type { BookingRepository } from '../repositories/bookingRepository.js';
import type { SpaceService } from '../services/spaceService.js';

export class SpaceController {
  constructor(
    private readonly spaceService: SpaceService,
    private readonly bookingRepository: BookingRepository,
  ) {}

  search = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const spaces = this.spaceService.searchSpaces({
        location: typeof req.query.location === 'string' ? req.query.location : undefined,
        amenities: typeof req.query.amenities === 'string' ? req.query.amenities : undefined,
        checkIn: typeof req.query.checkIn === 'string' ? req.query.checkIn : undefined,
        checkOut: typeof req.query.checkOut === 'string' ? req.query.checkOut : undefined,
      });
      res.status(200).json({ spaces });
    } catch (error) {
      next(error);
    }
  };

  getById = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const id = Number(req.params.id);
      const space = this.spaceService.getSpaceById(id);
      const bookedRanges = this.bookingRepository.findConfirmedRangesBySpaceId(space.id);
      res.status(200).json({ space, bookedRanges });
    } catch (error) {
      next(error);
    }
  };

  listHostSpaces = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const spaces = this.spaceService.listHostSpaces(req.user!.userId);
      res.status(200).json({ spaces });
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const space = await this.spaceService.createSpace(req.user!.userId, req.body ?? {}, req.file);
      res.status(201).json({ space });
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      const space = await this.spaceService.updateSpace(
        id,
        req.user!.userId,
        req.body ?? {},
        req.file,
      );
      res.status(200).json({ space });
    } catch (error) {
      next(error);
    }
  };

  delete = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      await this.spaceService.deleteSpace(id, req.user!.userId);
      res.status(200).json({ message: 'Espaço excluído com sucesso.' });
    } catch (error) {
      next(error);
    }
  };
}
