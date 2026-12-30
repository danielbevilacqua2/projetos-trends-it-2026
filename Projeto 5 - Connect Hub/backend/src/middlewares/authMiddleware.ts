import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { AppError } from '../errors/AppError.js';
import { verifyToken } from '../services/tokenService.js';
import type { PublicUser, UserRepository } from '../repositories/userRepository.js';

declare global {
  namespace Express {
    interface Request {
      user?: PublicUser;
    }
  }
}

export function createAuthMiddleware(
  jwtSecret: string,
  userRepository: UserRepository
): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        throw new AppError(401, 'UNAUTHORIZED', 'Token de autenticação não fornecido.');
      }

      const token = authHeader.slice('Bearer '.length).trim();
      if (!token) {
        throw new AppError(401, 'UNAUTHORIZED', 'Token de autenticação não fornecido.');
      }

      const payload = verifyToken(token, jwtSecret);
      const user = userRepository.findById(payload.sub);

      if (!user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Usuário autenticado não encontrado.');
      }

      // RI-001: Nunca incluir password_hash no req.user
      req.user = {
        id: user.id,
        name: user.name,
        email: user.email,
        created_at: user.created_at,
      };

      next();
    } catch (err) {
      next(err);
    }
  };
}
