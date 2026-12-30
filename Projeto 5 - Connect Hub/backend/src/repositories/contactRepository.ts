import type { DatabaseSync } from 'node:sqlite';

export interface ContactRow {
  id: number;
  user_id: number;
  name: string;
  email: string;
  phone: string;
  company: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface CreateContactData {
  user_id: number;
  name: string;
  email: string;
  phone: string;
  company: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface UpdateContactData {
  name: string;
  email: string;
  phone: string;
  company: string;
  notes: string;
  updated_at: string;
}

export class ContactRepository {
  constructor(private readonly db: DatabaseSync) {}

  listByUser(userId: number, search?: string): ContactRow[] {
    const trimmedSearch = search?.trim();
    if (trimmedSearch) {
      const pattern = `%${trimmedSearch}%`;
      const stmt = this.db.prepare(`
        SELECT id, user_id, name, email, phone, company, notes, created_at, updated_at
        FROM contacts
        WHERE user_id = ?
          AND (
            name LIKE ? COLLATE NOCASE
            OR email LIKE ? COLLATE NOCASE
            OR phone LIKE ? COLLATE NOCASE
            OR company LIKE ? COLLATE NOCASE
            OR notes LIKE ? COLLATE NOCASE
          )
        ORDER BY updated_at DESC, id DESC
      `);
      return stmt.all(userId, pattern, pattern, pattern, pattern, pattern) as unknown as ContactRow[];
    }

    const stmt = this.db.prepare(`
      SELECT id, user_id, name, email, phone, company, notes, created_at, updated_at
      FROM contacts
      WHERE user_id = ?
      ORDER BY updated_at DESC, id DESC
    `);
    return stmt.all(userId) as unknown as ContactRow[];
  }

  findByIdAndUser(id: number, userId: number): ContactRow | null {
    const stmt = this.db.prepare(`
      SELECT id, user_id, name, email, phone, company, notes, created_at, updated_at
      FROM contacts
      WHERE id = ? AND user_id = ?
    `);
    const row = stmt.get(id, userId) as ContactRow | undefined;
    return row ?? null;
  }

  create(data: CreateContactData): ContactRow {
    const stmt = this.db.prepare(`
      INSERT INTO contacts (user_id, name, email, phone, company, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      data.user_id,
      data.name,
      data.email,
      data.phone,
      data.company,
      data.notes,
      data.created_at,
      data.updated_at
    );
    const insertedId = Number(result.lastInsertRowid);
    const created = this.findByIdAndUser(insertedId, data.user_id);
    if (!created) {
      throw new Error('Falha ao recuperar contato recém-criado.');
    }
    return created;
  }

  update(id: number, userId: number, data: UpdateContactData): ContactRow | null {
    const stmt = this.db.prepare(`
      UPDATE contacts
      SET name = ?, email = ?, phone = ?, company = ?, notes = ?, updated_at = ?
      WHERE id = ? AND user_id = ?
    `);
    const result = stmt.run(
      data.name,
      data.email,
      data.phone,
      data.company,
      data.notes,
      data.updated_at,
      id,
      userId
    );
    if (result.changes === 0) {
      return null;
    }
    return this.findByIdAndUser(id, userId);
  }

  remove(id: number, userId: number): boolean {
    const stmt = this.db.prepare('DELETE FROM contacts WHERE id = ? AND user_id = ?');
    const result = stmt.run(id, userId);
    return Number(result.changes) > 0;
  }
}
