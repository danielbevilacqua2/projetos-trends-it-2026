import jwt from 'jsonwebtoken';
import { AppError } from '../errors/AppError.js';

export type UserRole = 'HOST' | 'GUEST';

export interface TokenPayload {
  userId: number;
  email: string;
  role: UserRole;
  name: string;
}

export class TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: string,
  ) {}

  sign(payload: TokenPayload): string {
    return jwt.sign(
      {
        email: payload.email,
        role: payload.role,
        name: payload.name,
      },
      this.secret,
      {
        subject: String(payload.userId),
        expiresIn: this.expiresIn as jwt.SignOptions['expiresIn'],
      },
    );
  }

  verify(token: string): TokenPayload {
    try {
      const decoded = jwt.verify(token, this.secret) as jwt.JwtPayload;
      const userId = Number(decoded.sub);
      const role = decoded.role as UserRole;
      const email = decoded.email as string;
      const name = decoded.name as string;

      if (!Number.isInteger(userId) || (role !== 'HOST' && role !== 'GUEST') || !email) {
        throw new AppError('Token inválido.', 401, 'INVALID_TOKEN');
      }

      return { userId, email, role, name };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Token inválido ou expirado.', 401, 'UNAUTHORIZED');
    }
  }
}
