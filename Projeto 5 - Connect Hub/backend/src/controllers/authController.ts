import type { Request, Response } from 'express';
import type { AuthService } from '../services/authService.js';
import { AppError } from '../errors/AppError.js';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const result = await this.authService.register(req.body ?? {});
    res.status(201).json(result);
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const result = await this.authService.login(req.body ?? {});
    res.status(200).json(result);
  };

  me = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Usuário não autenticado.');
    }
    res.status(200).json({ user: req.user });
  };
}
