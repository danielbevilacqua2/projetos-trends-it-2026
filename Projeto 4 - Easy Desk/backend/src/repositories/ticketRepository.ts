import type { DatabaseSync } from 'node:sqlite';
import type {
  Ticket,
  TicketInput,
  TicketListFilters,
  TicketSort,
  TicketStatus,
  TicketSummary,
} from '../domain/ticket.js';

const ORDER_BY_MAP: Record<TicketSort, string> = {
  priority_desc: `
    CASE prioridade
      WHEN 'Crítica' THEN 4
      WHEN 'Alta' THEN 3
      WHEN 'Média' THEN 2
      WHEN 'Baixa' THEN 1
      ELSE 0
    END DESC,
    created_at DESC,
    id DESC
  `,
  created_desc: 'created_at DESC, id DESC',
  created_asc: 'created_at ASC, id ASC',
};

export class TicketRepository {
  constructor(private readonly db: DatabaseSync) {}

  create(input: TicketInput, nowIso: string): Ticket {
    const stmt = this.db.prepare(`
      INSERT INTO tickets (
        solicitante, titulo, descricao, categoria, prioridade, status, created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, 'Pendente', ?, ?)
    `);

    const info = stmt.run(
      input.solicitante,
      input.titulo,
      input.descricao,
      input.categoria,
      input.prioridade,
      nowIso,
      nowIso
    );

    const created = this.findById(Number(info.lastInsertRowid));
    if (!created) {
      throw new Error('Falha ao recuperar chamado recém-criado.');
    }
    return created;
  }

  findById(id: number): Ticket | null {
    const stmt = this.db.prepare('SELECT * FROM tickets WHERE id = ?');
    const row = stmt.get(id) as Ticket | undefined;
    return row ?? null;
  }

  findAll(filters: TicketListFilters): Ticket[] {
    const conditions: string[] = [];
    const params: string[] = [];

    if (filters.status) {
      conditions.push('status = ?');
      params.push(filters.status);
    }
    if (filters.prioridade) {
      conditions.push('prioridade = ?');
      params.push(filters.prioridade);
    }
    if (filters.categoria) {
      conditions.push('categoria = ?');
      params.push(filters.categoria);
    }
    if (filters.q) {
      const pattern = `%${filters.q}%`;
      conditions.push(
        '(LOWER(titulo) LIKE LOWER(?) OR LOWER(solicitante) LIKE LOWER(?) OR LOWER(descricao) LIKE LOWER(?))'
      );
      params.push(pattern, pattern, pattern);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderByClause =
      ORDER_BY_MAP[filters.sort] ?? ORDER_BY_MAP.priority_desc;

    const sql = `SELECT * FROM tickets ${whereClause} ORDER BY ${orderByClause}`;
    const stmt = this.db.prepare(sql);
    return stmt.all(...params) as unknown as Ticket[];
  }

  update(id: number, input: TicketInput, nowIso: string): Ticket | null {
    const stmt = this.db.prepare(`
      UPDATE tickets
      SET solicitante = ?,
          titulo = ?,
          descricao = ?,
          categoria = ?,
          prioridade = ?,
          updated_at = ?
      WHERE id = ?
    `);

    const info = stmt.run(
      input.solicitante,
      input.titulo,
      input.descricao,
      input.categoria,
      input.prioridade,
      nowIso,
      id
    );

    if (info.changes === 0) {
      return null;
    }

    return this.findById(id);
  }

  updateStatus(id: number, status: TicketStatus, nowIso: string): Ticket | null {
    const stmt = this.db.prepare(`
      UPDATE tickets
      SET status = ?, updated_at = ?
      WHERE id = ?
    `);

    const info = stmt.run(status, nowIso, id);
    if (info.changes === 0) {
      return null;
    }

    return this.findById(id);
  }

  delete(id: number): boolean {
    const stmt = this.db.prepare('DELETE FROM tickets WHERE id = ?');
    const info = stmt.run(id);
    return info.changes > 0;
  }

  getSummary(): TicketSummary {
    const stmt = this.db.prepare(`
      SELECT
        COUNT(*) AS total,
        COALESCE(SUM(CASE WHEN status = 'Pendente' THEN 1 ELSE 0 END), 0) AS pendente,
        COALESCE(SUM(CASE WHEN status = 'Em Andamento' THEN 1 ELSE 0 END), 0) AS emAndamento,
        COALESCE(SUM(CASE WHEN status = 'Concluído' THEN 1 ELSE 0 END), 0) AS concluido
      FROM tickets
    `);

    const row = stmt.get() as unknown as {
      total: number;
      pendente: number;
      emAndamento: number;
      concluido: number;
    };

    return {
      total: Number(row.total ?? 0),
      pendente: Number(row.pendente ?? 0),
      emAndamento: Number(row.emAndamento ?? 0),
      concluido: Number(row.concluido ?? 0),
    };
  }
}
