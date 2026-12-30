import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createDatabase } from '../src/db/database.js';

describe('Easy Desk API Integration (RF-001..RF-005, RNF-003, RNF-004, RI-001, RI-003, RI-005)', () => {
  let db: DatabaseSync;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    db = createDatabase(':memory:');
    app = createApp(db);
  });

  afterEach(() => {
    db.close();
  });

  it('GET /api/health responde 200 ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('CT-001 / RI-003: cria chamado válido com status Pendente, timestamps e atualiza summary', async () => {
    const res = await request(app).post('/api/tickets').send({
      solicitante: 'Carlos Lima',
      titulo: 'Monitor piscando',
      descricao: 'Monitor da estação 12 pisca ao ligar pela manhã.',
      categoria: 'Hardware',
      prioridade: 'Alta',
    });

    expect(res.status).toBe(201);
    expect(res.body.ticket).toMatchObject({
      id: 1,
      solicitante: 'Carlos Lima',
      titulo: 'Monitor piscando',
      categoria: 'Hardware',
      prioridade: 'Alta',
      status: 'Pendente',
    });
    expect(res.body.ticket.created_at).toBeTruthy();
    expect(res.body.ticket.updated_at).toBeTruthy();
    expect(res.body.summary).toEqual({
      total: 1,
      pendente: 1,
      emAndamento: 0,
      concluido: 0,
    });
  });

  it('CT-002 / RI-001: rejeita criação com campos vazios/espaços ou enums inválidos sem persistir', async () => {
    const res = await request(app).post('/api/tickets').send({
      solicitante: '   ',
      titulo: '',
      descricao: '   ',
      categoria: 'Invalida',
      prioridade: 'Maxima',
    });

    expect(res.status).toBe(400);
    expect(res.body.fields).toMatchObject({
      solicitante: expect.any(String),
      titulo: expect.any(String),
      descricao: expect.any(String),
      categoria: expect.any(String),
      prioridade: expect.any(String),
    });

    const listRes = await request(app).get('/api/tickets');
    expect(listRes.body.tickets).toHaveLength(0);
    expect(listRes.body.summary.total).toBe(0);
  });

  it('RI-001 (Integridade SQLite): constraints CHECK bloqueiam inserção inválida direto no banco', () => {
    const stmt = db.prepare(`
      INSERT INTO tickets (solicitante, titulo, descricao, categoria, prioridade, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    expect(() =>
      stmt.run('   ', 'Titulo', 'Descricao valida', 'Hardware', 'Alta', 'Pendente', '2026-01-01', '2026-01-01')
    ).toThrow();
    expect(() =>
      stmt.run('Ana', 'Titulo', 'Descricao valida', 'Hardware', 'Urgente', 'Pendente', '2026-01-01', '2026-01-01')
    ).toThrow();
  });

  it('CT-005 / CT-006 / RI-005: ciclo de vida completo, bloqueio 409 ao editar Concluído e desbloqueio após reabertura', async () => {
    const created = await request(app).post('/api/tickets').send({
      solicitante: 'Fernanda Souza',
      titulo: 'Sem acesso ao ERP',
      descricao: 'Usuário recebe erro 503 ao tentar logar no ERP.',
      categoria: 'Software',
      prioridade: 'Crítica',
    });
    const id = created.body.ticket.id;

    // Pendente -> Em Andamento
    const inProgress = await request(app)
      .patch(`/api/tickets/${id}/status`)
      .send({ status: 'Em Andamento' });
    expect(inProgress.status).toBe(200);
    expect(inProgress.body.ticket.status).toBe('Em Andamento');
    expect(inProgress.body.summary).toEqual({
      total: 1,
      pendente: 0,
      emAndamento: 1,
      concluido: 0,
    });

    // Edição permitida em Em Andamento
    const editedOpen = await request(app).put(`/api/tickets/${id}`).send({
      solicitante: 'Fernanda Souza',
      titulo: 'Sem acesso ao ERP (módulo fiscal)',
      descricao: 'Usuário recebe erro 503 especificamente no módulo fiscal.',
      categoria: 'Software',
      prioridade: 'Crítica',
    });
    expect(editedOpen.status).toBe(200);
    expect(editedOpen.body.ticket.titulo).toBe('Sem acesso ao ERP (módulo fiscal)');

    // Em Andamento -> Concluído
    const done = await request(app)
      .patch(`/api/tickets/${id}/status`)
      .send({ status: 'Concluído' });
    expect(done.status).toBe(200);
    expect(done.body.summary).toEqual({
      total: 1,
      pendente: 0,
      emAndamento: 0,
      concluido: 1,
    });

    // RI-005: Tentativa de editar chamado Concluído deve falhar com 409 Conflict
    const blockedEdit = await request(app).put(`/api/tickets/${id}`).send({
      solicitante: 'Fernanda Souza',
      titulo: 'Tentativa ilegal',
      descricao: 'Não deveria permitir alterar chamado concluído.',
      categoria: 'Software',
      prioridade: 'Baixa',
    });
    expect(blockedEdit.status).toBe(409);
    expect(blockedEdit.body.error).toContain('Reabra o chamado');

    // Reabertura: Concluído -> Pendente
    const reopened = await request(app)
      .patch(`/api/tickets/${id}/status`)
      .send({ status: 'Pendente' });
    expect(reopened.status).toBe(200);
    expect(reopened.body.ticket.status).toBe('Pendente');
    expect(reopened.body.summary.pendente).toBe(1);
    expect(reopened.body.summary.concluido).toBe(0);

    // Após reabrir, edição volta a ser permitida
    const editedAfterReopen = await request(app).put(`/api/tickets/${id}`).send({
      solicitante: 'Fernanda Souza',
      titulo: 'Reaberto — falha intermitente ERP',
      descricao: 'O erro 503 retornou após a virada do turno.',
      categoria: 'Software',
      prioridade: 'Alta',
    });
    expect(editedAfterReopen.status).toBe(200);
    expect(editedAfterReopen.body.ticket.titulo).toBe(
      'Reaberto — falha intermitente ERP'
    );
  });

  it('CT-007 / CT-008: filtros combinados, busca case-insensitive e ordenação por prioridade e data', async () => {
    const insert = db.prepare(`
      INSERT INTO tickets (solicitante, titulo, descricao, categoria, prioridade, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insert.run('Ana', 'Teclado quebrado', 'Tecla enter solta', 'Hardware', 'Baixa', 'Pendente', '2026-01-01T10:00:00.000Z', '2026-01-01T10:00:00.000Z');
    insert.run('Bruno', 'Queda de link VPN', 'Sem conexão matriz', 'Rede', 'Crítica', 'Pendente', '2026-01-02T10:00:00.000Z', '2026-01-02T10:00:00.000Z');
    insert.run('Carla', 'Switch sala 3', 'Porta 8 sem sinal de rede', 'Rede', 'Alta', 'Em Andamento', '2026-01-03T10:00:00.000Z', '2026-01-03T10:00:00.000Z');
    insert.run('Diego', 'Troca de lâmpada', 'Corredor escuro', 'Manutenção', 'Média', 'Concluído', '2026-01-04T10:00:00.000Z', '2026-01-04T10:00:00.000Z');

    // Ordenação padrão: priority_desc (Crítica -> Alta -> Média -> Baixa)
    const byPriority = await request(app).get('/api/tickets');
    expect(byPriority.status).toBe(200);
    expect(byPriority.body.tickets.map((t: { prioridade: string }) => t.prioridade)).toEqual([
      'Crítica',
      'Alta',
      'Média',
      'Baixa',
    ]);
    expect(byPriority.body.summary).toEqual({
      total: 4,
      pendente: 2,
      emAndamento: 1,
      concluido: 1,
    });

    // Ordenação created_asc
    const oldestFirst = await request(app).get('/api/tickets?sort=created_asc');
    expect(oldestFirst.body.tickets.map((t: { solicitante: string }) => t.solicitante)).toEqual([
      'Ana',
      'Bruno',
      'Carla',
      'Diego',
    ]);

    // Ordenação created_desc
    const newestFirst = await request(app).get('/api/tickets?sort=created_desc');
    expect(newestFirst.body.tickets.map((t: { solicitante: string }) => t.solicitante)).toEqual([
      'Diego',
      'Carla',
      'Bruno',
      'Ana',
    ]);

    // Filtros combinados: categoria=Rede + busca case-insensitive "vpn"
    const filtered = await request(app).get('/api/tickets?categoria=Rede&q=VPN');
    expect(filtered.status).toBe(200);
    expect(filtered.body.totalFiltered).toBe(1);
    expect(filtered.body.tickets[0].solicitante).toBe('Bruno');
    // Summary permanece global!
    expect(filtered.body.summary.total).toBe(4);
  });

  it('CT-010: exclusão remove registro e atualiza summary; ID inexistente retorna 404', async () => {
    const created = await request(app).post('/api/tickets').send({
      solicitante: 'João Pedro',
      titulo: 'Mouse falhando',
      descricao: 'Botão esquerdo apresenta clique duplo.',
      categoria: 'Hardware',
      prioridade: 'Baixa',
    });
    const id = created.body.ticket.id;

    const del = await request(app).delete(`/api/tickets/${id}`);
    expect(del.status).toBe(200);
    expect(del.body).toEqual({
      deletedId: id,
      summary: { total: 0, pendente: 0, emAndamento: 0, concluido: 0 },
    });

    const delAgain = await request(app).delete(`/api/tickets/${id}`);
    expect(delAgain.status).toBe(404);
  });

  it('CT-014 / RNF-004: payload de SQL Injection na busca e criação é tratado como texto literal', async () => {
    await request(app).post('/api/tickets').send({
      solicitante: "Robert'); DROP TABLE tickets;--",
      titulo: 'Teste segurança',
      descricao: 'Descrição com tentativa de SQL injection literal.',
      categoria: 'Outros',
      prioridade: 'Média',
    });

    const sqliSearch = await request(app)
      .get('/api/tickets')
      .query({ q: "' OR 1=1; DROP TABLE tickets; --" });
    expect(sqliSearch.status).toBe(200);
    expect(sqliSearch.body.tickets).toHaveLength(0);

    // Tabela intacta com 1 registro
    const after = await request(app).get('/api/tickets');
    expect(after.status).toBe(200);
    expect(after.body.tickets).toHaveLength(1);
    expect(after.body.tickets[0].solicitante).toBe("Robert'); DROP TABLE tickets;--");
  });

  it('CT-013 / RNF-003: persistência em arquivo SQLite sobrevive ao reinício da conexão', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'easy-desk-test-'));
    const dbFile = path.join(tmpDir, 'persist.sqlite');

    try {
      const db1 = createDatabase(dbFile);
      const app1 = createApp(db1);
      const created = await request(app1).post('/api/tickets').send({
        solicitante: 'Luciana Rocha',
        titulo: 'Backup noturno',
        descricao: 'Verificar log do backup automático do servidor.',
        categoria: 'Software',
        prioridade: 'Alta',
      });
      expect(created.status).toBe(201);
      db1.close();

      // Reabre nova conexão no mesmo arquivo
      const db2 = createDatabase(dbFile);
      const app2 = createApp(db2);
      const list = await request(app2).get('/api/tickets');
      expect(list.status).toBe(200);
      expect(list.body.tickets).toHaveLength(1);
      expect(list.body.tickets[0].titulo).toBe('Backup noturno');
      db2.close();
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
