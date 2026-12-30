import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import type { Express } from 'express';
import { createApp } from '../app.js';
import { loadEnv } from '../config/env.js';
import { createDatabase } from '../db/database.js';
import { signToken } from '../services/tokenService.js';

describe('Connect Hub API — Testes de Integração (SQLite Real :memory:)', () => {
  let db: DatabaseSync;
  let app: Express;
  const jwtSecret = 'integration-test-secret-super-seguro-32';

  beforeEach(() => {
    db = createDatabase(':memory:');
    const config = loadEnv({
      NODE_ENV: 'test',
      PORT: '3001',
      DB_PATH: ':memory:',
      JWT_SECRET: jwtSecret,
      JWT_EXPIRES_IN: '1h',
      CORS_ORIGIN: 'http://localhost:5173',
    });
    app = createApp({ db, config });
  });

  afterEach(() => {
    db.close();
  });

  async function registerUser(name: string, email: string, password: string) {
    return request(app).post('/api/auth/register').send({ name, email, password });
  }

  describe('RF-001 & RI-001 — Cadastro de Usuários', () => {
    it('CT-001 / CT-014: cria conta com senha em hash e retorna 201 sem expor password_hash', async () => {
      const res = await registerUser('Maria Silva', 'Maria.Silva@Example.com', 'SenhaForte123');

      expect(res.status).toBe(201);
      expect(res.body.token).toBeTruthy();
      expect(res.body.user).toMatchObject({
        name: 'Maria Silva',
        email: 'maria.silva@example.com',
      });
      expect(res.body.user.password_hash).toBeUndefined();
      expect(res.body.user.password).toBeUndefined();

      // Verifica no banco que a senha não foi salva em texto puro
      const row = db
        .prepare('SELECT email, password_hash FROM users WHERE email = ?')
        .get('maria.silva@example.com') as { email: string; password_hash: string };
      expect(row).toBeDefined();
      expect(row.password_hash).not.toBe('SenhaForte123');
      expect(row.password_hash).toContain(':');
    });

    it('CT-002: rejeita e-mail duplicado (case-insensitive) com HTTP 409', async () => {
      await registerUser('Maria Silva', 'maria@example.com', 'SenhaForte123');
      const dup = await registerUser('Outra Maria', 'MARIA@example.com', 'OutraSenha123');

      expect(dup.status).toBe(409);
      expect(dup.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
    });

    it('CT-003: rejeita dados inválidos (nome curto, e-mail inválido, senha < 8) com HTTP 400', async () => {
      const res = await registerUser('A', 'email-invalido', '1234567');

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details.name).toBeTruthy();
      expect(res.body.error.details.email).toBeTruthy();
      expect(res.body.error.details.password).toBeTruthy();
    });
  });

  describe('RF-002 — Login e Autenticação com JWT', () => {
    it('CT-004: autentica usuário válido e retorna JWT + dados públicos sem password_hash', async () => {
      await registerUser('Carlos Souza', 'carlos@example.com', 'Segredo2026');

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'CARLOS@example.com', password: 'Segredo2026' });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeTruthy();
      expect(res.body.user).toMatchObject({
        name: 'Carlos Souza',
        email: 'carlos@example.com',
      });
      expect(res.body.user.password_hash).toBeUndefined();
    });

    it('CT-005: retorna HTTP 401 com mensagem genérica para e-mail inexistente ou senha errada', async () => {
      await registerUser('Carlos Souza', 'carlos@example.com', 'Segredo2026');

      const wrongPass = await request(app)
        .post('/api/auth/login')
        .send({ email: 'carlos@example.com', password: 'SenhaIncorreta' });
      const unknownEmail = await request(app)
        .post('/api/auth/login')
        .send({ email: 'naoexiste@example.com', password: 'Segredo2026' });

      expect(wrongPass.status).toBe(401);
      expect(unknownEmail.status).toBe(401);
      expect(wrongPass.body.error.message).toBe('E-mail ou senha inválidos.');
      expect(unknownEmail.body.error.message).toBe('E-mail ou senha inválidos.');
    });
  });

  describe('RF-003 & RI-002 — Proteção de Rotas', () => {
    it('CT-006: bloqueia rotas privadas sem token com HTTP 401', async () => {
      const meRes = await request(app).get('/api/auth/me');
      const listRes = await request(app).get('/api/contacts');
      const createRes = await request(app).post('/api/contacts').send({ name: 'Teste' });

      expect(meRes.status).toBe(401);
      expect(listRes.status).toBe(401);
      expect(createRes.status).toBe(401);
    });

    it('CT-007: bloqueia token malformado, assinatura inválida ou expirado com HTTP 401', async () => {
      const created = await registerUser('Ana Lima', 'ana@example.com', 'SenhaForte123');
      const userId = created.body.user.id;

      const expiredToken = signToken({ sub: userId, email: 'ana@example.com' }, jwtSecret, '-5s');
      const wrongSecretToken = signToken({ sub: userId, email: 'ana@example.com' }, 'outro-segredo', '1h');

      const r1 = await request(app)
        .get('/api/contacts')
        .set('Authorization', 'Bearer token-invalido');
      const r2 = await request(app)
        .get('/api/contacts')
        .set('Authorization', `Bearer ${expiredToken}`);
      const r3 = await request(app)
        .get('/api/contacts')
        .set('Authorization', `Bearer ${wrongSecretToken}`);

      expect(r1.status).toBe(401);
      expect(r2.status).toBe(401);
      expect(r3.status).toBe(401);
    });
  });

  describe('RF-004, RI-003 & RI-005 — CRUD Completo, Isolamento Anti-IDOR e SQL Injection', () => {
    it('CT-008 a CT-011: executa CRUD completo e busca textual com persistência SQLite', async () => {
      const auth = await registerUser('João Pedro', 'joao@example.com', 'SenhaForte123');
      const token = auth.body.token;

      // CREATE
      const createRes = await request(app)
        .post('/api/contacts')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Fernanda Costa',
          email: 'fernanda@tech.com',
          phone: '(11) 99999-1234',
          company: 'Tech Corp — CTO',
          notes: 'Contato estratégico',
          user_id: 999, // tentativa de forjar dono deve ser ignorada (RI-003)
        });

      expect(createRes.status).toBe(201);
      expect(createRes.body.contact.user_id).toBe(auth.body.user.id);
      const contactId = createRes.body.contact.id;

      // LIST + SEARCH
      const listRes = await request(app)
        .get('/api/contacts?search=Tech')
        .set('Authorization', `Bearer ${token}`);
      expect(listRes.status).toBe(200);
      expect(listRes.body.contacts).toHaveLength(1);
      expect(listRes.body.contacts[0].name).toBe('Fernanda Costa');

      // UPDATE
      const updateRes = await request(app)
        .put(`/api/contacts/${contactId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Fernanda Costa Silva',
          email: 'fernanda@tech.com',
          phone: '(11) 98888-0000',
          company: 'Tech Corp — VP',
          notes: 'Atualizado',
        });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.contact.name).toBe('Fernanda Costa Silva');

      // DELETE
      const deleteRes = await request(app)
        .delete(`/api/contacts/${contactId}`)
        .set('Authorization', `Bearer ${token}`);
      expect(deleteRes.status).toBe(204);

      const afterDelete = await request(app)
        .get('/api/contacts')
        .set('Authorization', `Bearer ${token}`);
      expect(afterDelete.body.contacts).toHaveLength(0);
    });

    it('CT-012: rejeita contato com nome vazio ou e-mail inválido com HTTP 400', async () => {
      const auth = await registerUser('João Pedro', 'joao@example.com', 'SenhaForte123');
      const res = await request(app)
        .post('/api/contacts')
        .set('Authorization', `Bearer ${auth.body.token}`)
        .send({ name: ' ', email: 'invalido' });

      expect(res.status).toBe(400);
      expect(res.body.error.details.name).toBeTruthy();
      expect(res.body.error.details.email).toBeTruthy();
    });

    it('CT-013 (Anti-IDOR / RI-003): Usuário A não consegue ler, editar ou excluir contato do Usuário B', async () => {
      const userA = await registerUser('Usuário A', 'usera@example.com', 'SenhaForte123');
      const userB = await registerUser('Usuário B', 'userb@example.com', 'SenhaForte123');

      const contactB = await request(app)
        .post('/api/contacts')
        .set('Authorization', `Bearer ${userB.body.token}`)
        .send({ name: 'Contato Privado de B', company: 'Confidencial' });

      const contactBId = contactB.body.contact.id;

      // Usuário A lista: não vê contato de B
      const listA = await request(app)
        .get('/api/contacts')
        .set('Authorization', `Bearer ${userA.body.token}`);
      expect(listA.status).toBe(200);
      expect(listA.body.contacts).toHaveLength(0);

      // Usuário A tenta GET, PUT, DELETE no ID de B
      const getByA = await request(app)
        .get(`/api/contacts/${contactBId}`)
        .set('Authorization', `Bearer ${userA.body.token}`);
      const putByA = await request(app)
        .put(`/api/contacts/${contactBId}`)
        .set('Authorization', `Bearer ${userA.body.token}`)
        .send({ name: 'Invadido' });
      const delByA = await request(app)
        .delete(`/api/contacts/${contactBId}`)
        .set('Authorization', `Bearer ${userA.body.token}`);

      expect(getByA.status).toBe(404);
      expect(putByA.status).toBe(404);
      expect(delByA.status).toBe(404);

      // Confirma que o contato de B permanece intacto
      const checkB = await request(app)
        .get(`/api/contacts/${contactBId}`)
        .set('Authorization', `Bearer ${userB.body.token}`);
      expect(checkB.status).toBe(200);
      expect(checkB.body.contact.name).toBe('Contato Privado de B');
    });

    it('CT-015 (RI-005): tentativa de SQL Injection em login e busca não vaza dados', async () => {
      const auth = await registerUser('Admin Test', 'admin@example.com', 'SenhaSuperForte1');
      await request(app)
        .post('/api/contacts')
        .set('Authorization', `Bearer ${auth.body.token}`)
        .send({ name: 'Cliente Real' });

      const sqliLogin = await request(app)
        .post('/api/auth/login')
        .send({ email: "' OR '1'='1", password: "' OR '1'='1" });
      expect([400, 401]).toContain(sqliLogin.status);

      const sqliSearch = await request(app)
        .get(`/api/contacts?search=${encodeURIComponent("' OR '1'='1")}`)
        .set('Authorization', `Bearer ${auth.body.token}`);
      expect(sqliSearch.status).toBe(200);
      expect(sqliSearch.body.contacts).toHaveLength(0);
    });

    it('CT-017 (RNF-003): lida com JSON malformado e ID não numérico com HTTP 400', async () => {
      const auth = await registerUser('Lucas', 'lucas@example.com', 'SenhaForte123');

      const badJson = await request(app)
        .post('/api/contacts')
        .set('Authorization', `Bearer ${auth.body.token}`)
        .set('Content-Type', 'application/json')
        .send('{"name": "quebrado"');
      expect(badJson.status).toBe(400);
      expect(badJson.body.error.code).toBe('INVALID_JSON');

      const badId = await request(app)
        .get('/api/contacts/abc')
        .set('Authorization', `Bearer ${auth.body.token}`);
      expect(badId.status).toBe(400);
      expect(badId.body.error.code).toBe('INVALID_ID');
    });
  });
});
