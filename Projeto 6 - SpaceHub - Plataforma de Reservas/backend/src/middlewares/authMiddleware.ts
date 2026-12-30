import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError.js';
import type { TokenPayload, TokenService, UserRole } from '../services/tokenService.js';

declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

export function createRequireAuth(tokenService: TokenService) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        throw new AppError('Autenticação necessária. Envie um token Bearer.', 401, 'UNAUTHORIZED');
      }

      const token = authHeader.slice('Bearer '.length).trim();
      if (!token) {
        throw new AppError('Token de autenticação ausente.', 401, 'UNAUTHORIZED');
      }

      req.user = tokenService.verify(token);
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Autenticação necessária.', 401, 'UNAUTHORIZED'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          'Você não tem permissão para executar esta ação com o seu perfil atual.',
          403,
          'FORBIDDEN',
        ),
      );
      return;
    }

    next();
  };
}
