import jwt, { type SignOptions } from 'jsonwebtoken';
import { AppError } from '../errors/AppError.js';

export interface TokenPayload {
  sub: number;
  email: string;
}

export function signToken(
  payload: TokenPayload,
  secret: string,
  expiresIn: string
): string {
  const options: SignOptions = {
    algorithm: 'HS256',
    expiresIn: expiresIn as SignOptions['expiresIn'],
  };
  return jwt.sign({ email: payload.email }, secret, {
    ...options,
    subject: String(payload.sub),
  });
}

export function verifyToken(token: string, secret: string): TokenPayload {
  try {
    const decoded = jwt.verify(token, secret, { algorithms: ['HS256'] });
    if (typeof decoded === 'string' || !decoded.sub || typeof decoded.email !== 'string') {
      throw new AppError(401, 'INVALID_TOKEN', 'Token de autenticação inválido.');
    }

    const userId = Number(decoded.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new AppError(401, 'INVALID_TOKEN', 'Token de autenticação inválido.');
    }

    return {
      sub: userId,
      email: decoded.email,
    };
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    throw new AppError(401, 'UNAUTHORIZED', 'Sessão inválida ou expirada. Faça login novamente.');
  }
}
