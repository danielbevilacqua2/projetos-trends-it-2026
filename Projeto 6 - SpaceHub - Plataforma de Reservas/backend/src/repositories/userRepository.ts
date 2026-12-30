import type { DatabaseSync } from 'node:sqlite';
import type { UserRole } from '../services/tokenService.js';

export interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export class UserRepository {
  constructor(private readonly db: DatabaseSync) {}

  toPublicUser(row: Pick<UserRow, 'id' | 'name' | 'email' | 'role' | 'created_at'>): PublicUser {
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      createdAt: row.created_at,
    };
  }

  findByEmail(email: string): UserRow | undefined {
    const stmt = this.db.prepare(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ? LIMIT 1',
    );
    return stmt.get(email) as UserRow | undefined;
  }

  findPublicById(id: number): PublicUser | undefined {
    const stmt = this.db.prepare(
      'SELECT id, name, email, role, created_at FROM users WHERE id = ? LIMIT 1',
    );
    const row = stmt.get(id) as Pick<UserRow, 'id' | 'name' | 'email' | 'role' | 'created_at'> | undefined;
    return row ? this.toPublicUser(row) : undefined;
  }

  create(data: { name: string; email: string; passwordHash: string; role: UserRole }): PublicUser {
    const stmt = this.db.prepare(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
    );
    const result = stmt.run(data.name, data.email, data.passwordHash, data.role);
    const created = this.findPublicById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Falha ao recuperar usuário recém-criado.');
    }
    return created;
  }
}
