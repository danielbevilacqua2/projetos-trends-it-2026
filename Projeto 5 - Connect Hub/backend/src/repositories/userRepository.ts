import type { DatabaseSync } from 'node:sqlite';

export interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  created_at: string;
}

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  created_at: string;
}

export interface CreateUserData {
  name: string;
  email: string;
  password_hash: string;
  created_at: string;
}

export function toPublicUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    created_at: row.created_at,
  };
}

export class UserRepository {
  constructor(private readonly db: DatabaseSync) {}

  findByEmail(email: string): UserRow | null {
    const stmt = this.db.prepare(
      'SELECT id, name, email, password_hash, created_at FROM users WHERE email = ?'
    );
    const row = stmt.get(email) as UserRow | undefined;
    return row ?? null;
  }

  findById(id: number): UserRow | null {
    const stmt = this.db.prepare(
      'SELECT id, name, email, password_hash, created_at FROM users WHERE id = ?'
    );
    const row = stmt.get(id) as UserRow | undefined;
    return row ?? null;
  }

  create(data: CreateUserData): UserRow {
    const stmt = this.db.prepare(
      'INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)'
    );
    const result = stmt.run(data.name, data.email, data.password_hash, data.created_at);
    const insertedId = Number(result.lastInsertRowid);
    const created = this.findById(insertedId);
    if (!created) {
      throw new Error('Falha ao recuperar usuário recém-criado.');
    }
    return created;
  }
}
