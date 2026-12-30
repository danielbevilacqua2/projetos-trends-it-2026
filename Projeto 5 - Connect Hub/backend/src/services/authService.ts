import { AppError } from '../errors/AppError.js';
import {
  toPublicUser,
  type PublicUser,
  type UserRepository,
} from '../repositories/userRepository.js';
import { hashPassword, verifyPassword } from './passwordService.js';
import { signToken } from './tokenService.js';

export interface AuthResult {
  token: string;
  user: PublicUser;
}

export interface RegisterInput {
  name?: unknown;
  email?: unknown;
  password?: unknown;
}

export interface LoginInput {
  email?: unknown;
  password?: unknown;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class AuthService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly jwtSecret: string,
    private readonly jwtExpiresIn: string
  ) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const details: Record<string, string> = {};

    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (name.length < 2 || name.length > 100) {
      details.name = 'O nome deve ter entre 2 e 100 caracteres.';
    }

    if (!email || email.length > 150 || !EMAIL_REGEX.test(email)) {
      details.email = 'Informe um endereço de e-mail válido.';
    }

    if (password.length < 8 || password.length > 128) {
      details.password = 'A senha deve ter entre 8 e 128 caracteres.';
    }

    if (Object.keys(details).length > 0) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Verifique os dados informados.', details);
    }

    const existing = this.userRepository.findByEmail(email);
    if (existing) {
      throw new AppError(409, 'EMAIL_ALREADY_EXISTS', 'Este e-mail já está cadastrado.');
    }

    const passwordHash = await hashPassword(password);
    const createdAt = new Date().toISOString();

    const userRow = this.userRepository.create({
      name,
      email,
      password_hash: passwordHash,
      created_at: createdAt,
    });

    const user = toPublicUser(userRow);
    const token = signToken(
      { sub: user.id, email: user.email },
      this.jwtSecret,
      this.jwtExpiresIn
    );

    return { token, user };
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const details: Record<string, string> = {};

    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!email || !EMAIL_REGEX.test(email)) {
      details.email = 'Informe um endereço de e-mail válido.';
    }

    if (!password) {
      details.password = 'Informe sua senha.';
    }

    if (Object.keys(details).length > 0) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Verifique os dados informados.', details);
    }

    const userRow = this.userRepository.findByEmail(email);
    if (!userRow) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'E-mail ou senha inválidos.');
    }

    const isValid = await verifyPassword(password, userRow.password_hash);
    if (!isValid) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'E-mail ou senha inválidos.');
    }

    const user = toPublicUser(userRow);
    const token = signToken(
      { sub: user.id, email: user.email },
      this.jwtSecret,
      this.jwtExpiresIn
    );

    return { token, user };
  }
}
