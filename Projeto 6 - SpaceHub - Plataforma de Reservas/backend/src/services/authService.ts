import { AppError } from '../errors/AppError.js';
import type { PublicUser, UserRepository } from '../repositories/userRepository.js';
import { hashPassword, verifyPassword } from './passwordService.js';
import type { TokenService, UserRole } from './tokenService.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface AuthResult {
  token: string;
  user: PublicUser;
}

export class AuthService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly tokenService: TokenService,
  ) {}

  async register(input: {
    name?: unknown;
    email?: unknown;
    password?: unknown;
    role?: unknown;
  }): Promise<AuthResult> {
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';
    const role = typeof input.role === 'string' ? input.role.trim().toUpperCase() : '';

    if (name.length < 2) {
      throw new AppError('O nome deve ter pelo menos 2 caracteres.', 400, 'INVALID_NAME');
    }

    if (!EMAIL_REGEX.test(email)) {
      throw new AppError('Informe um endereço de e-mail válido.', 400, 'INVALID_EMAIL');
    }

    if (password.length < 8) {
      throw new AppError('A senha deve ter no mínimo 8 caracteres.', 400, 'WEAK_PASSWORD');
    }

    if (role !== 'HOST' && role !== 'GUEST') {
      throw new AppError('O papel deve ser HOST (Anfitrião) ou GUEST (Hóspede).', 400, 'INVALID_ROLE');
    }

    const existing = this.userRepository.findByEmail(email);
    if (existing) {
      throw new AppError('Já existe uma conta cadastrada com este e-mail.', 409, 'EMAIL_ALREADY_EXISTS');
    }

    const passwordHash = await hashPassword(password);
    const user = this.userRepository.create({
      name,
      email,
      passwordHash,
      role: role as UserRole,
    });

    const token = this.tokenService.sign({
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    });

    return { token, user };
  }

  async login(input: { email?: unknown; password?: unknown }): Promise<AuthResult> {
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!email || !password) {
      throw new AppError('E-mail e senha são obrigatórios.', 400, 'MISSING_CREDENTIALS');
    }

    const userRow = this.userRepository.findByEmail(email);
    if (!userRow) {
      throw new AppError('E-mail ou senha inválidos.', 401, 'INVALID_CREDENTIALS');
    }

    const valid = await verifyPassword(password, userRow.password_hash);
    if (!valid) {
      throw new AppError('E-mail ou senha inválidos.', 401, 'INVALID_CREDENTIALS');
    }

    const user = this.userRepository.toPublicUser(userRow);
    const token = this.tokenService.sign({
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    });

    return { token, user };
  }

  getProfile(userId: number): PublicUser {
    const user = this.userRepository.findPublicById(userId);
    if (!user) {
      throw new AppError('Usuário não encontrado.', 404, 'USER_NOT_FOUND');
    }
    return user;
  }
}
