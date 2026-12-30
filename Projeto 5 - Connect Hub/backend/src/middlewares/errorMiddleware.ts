import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { AppError } from '../errors/AppError.js';

export function asyncHandler(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<void> | void
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

export function notFoundMiddleware(_req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(404, 'ROUTE_NOT_FOUND', 'Rota não encontrada.'));
}

export function errorMiddleware(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
    return;
  }

  // JSON malformado enviado no body
  if (
    err instanceof SyntaxError &&
    'status' in err &&
    (err as { status?: number }).status === 400
  ) {
    res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Corpo da requisição contém JSON inválido.',
      },
    });
    return;
  }

  // Constraint de unicidade do SQLite (fallback contra race condition)
  if (err instanceof Error && /UNIQUE constraint failed: users\.email/i.test(err.message)) {
    res.status(409).json({
      error: {
        code: 'EMAIL_ALREADY_EXISTS',
        message: 'Este e-mail já está cadastrado.',
      },
    });
    return;
  }

  // Erro inesperado: não vaza detalhes internos nem stack trace
  if (process.env.NODE_ENV !== 'test') {
    console.error('[UnhandledError]', err);
  }

  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Erro interno do servidor. Tente novamente mais tarde.',
    },
  });
}
