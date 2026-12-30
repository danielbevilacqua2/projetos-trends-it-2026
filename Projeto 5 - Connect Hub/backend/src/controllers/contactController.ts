import type { Request, Response } from 'express';
import { AppError } from '../errors/AppError.js';
import type { ContactService } from '../services/contactService.js';

function getAuthenticatedUserId(req: Request): number {
  if (!req.user) {
    throw new AppError(401, 'UNAUTHORIZED', 'Usuário não autenticado.');
  }
  return req.user.id;
}

export class ContactController {
  constructor(private readonly contactService: ContactService) {}

  list = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const contacts = this.contactService.list(userId, search);
    res.status(200).json({ contacts });
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const contact = this.contactService.getById(String(req.params.id), userId);
    res.status(200).json({ contact });
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const contact = this.contactService.create(userId, req.body ?? {});
    res.status(201).json({ contact });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const contact = this.contactService.update(String(req.params.id), userId, req.body ?? {});
    res.status(200).json({ contact });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    this.contactService.remove(String(req.params.id), userId);
    res.status(204).send();
  };
}
