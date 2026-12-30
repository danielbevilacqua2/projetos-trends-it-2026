import { describe, expect, it } from 'vitest';
import { loadEnv } from '../config/env.js';
import { createDatabase } from '../db/database.js';
import { hashPassword, verifyPassword } from '../services/passwordService.js';
import { signToken, verifyToken } from '../services/tokenService.js';

describe('Segurança, Ambiente e Integridade SQLite (Testes Unitários)', () => {
  describe('passwordService (RF-001, RI-001)', () => {
    it('gera hash salgado único diferente da senha em texto puro e valida corretamente', async () => {
      const plain = 'MinhaSenha@2026';
      const hash1 = await hashPassword(plain);
      const hash2 = await hashPassword(plain);

      expect(hash1).not.toBe(plain);
      expect(hash1).not.toContain(plain);
      expect(hash1).not.toBe(hash2); // salt único por chamada
      expect(await verifyPassword(plain, hash1)).toBe(true);
      expect(await verifyPassword(plain, hash2)).toBe(true);
    });

    it('rejeita senha incorreta ou hash corrompido', async () => {
      const hash = await hashPassword('SenhaCorreta123');
      expect(await verifyPassword('SenhaErrada123', hash)).toBe(false);
      expect(await verifyPassword('SenhaCorreta123', 'formato-invalido')).toBe(false);
    });
  });

  describe('tokenService (RF-002, RF-003, RI-002)', () => {
    const secret = 'test-secret-super-seguro-32-chars';

    it('emite e verifica JWT válido com sub numérico e email', () => {
      const token = signToken({ sub: 42, email: 'ana@example.com' }, secret, '1h');
      const decoded = verifyToken(token, secret);
      expect(decoded).toEqual({ sub: 42, email: 'ana@example.com' });
    });

    it('rejeita JWT assinado com segredo diferente ou expirado', () => {
      const tokenOutroSegredo = signToken({ sub: 1, email: 'a@b.com' }, 'outro-segredo', '1h');
      expect(() => verifyToken(tokenOutroSegredo, secret)).toThrow();

      const tokenExpirado = signToken({ sub: 1, email: 'a@b.com' }, secret, '-10s');
      expect(() => verifyToken(tokenExpirado, secret)).toThrow();

      expect(() => verifyToken('nao.e.jwt', secret)).toThrow();
    });
  });

  describe('loadEnv (CT-020, RNF-004, RI-004)', () => {
    it('rejeita inicialização em produção sem JWT_SECRET forte', () => {
      expect(() =>
        loadEnv({ NODE_ENV: 'production', PORT: '3001', DB_PATH: './data/app.db' })
      ).toThrow(/JWT_SECRET/i);

      expect(() =>
        loadEnv({ NODE_ENV: 'production', JWT_SECRET: 'curto' })
      ).toThrow(/JWT_SECRET/i);
    });

    it('aceita configuração válida de produção com múltiplas origens CORS', () => {
      const cfg = loadEnv({
        NODE_ENV: 'production',
        PORT: '8080',
        DB_PATH: '/var/data/hub.db',
        JWT_SECRET: 'chave-de-producao-com-mais-de-32-caracteres',
        JWT_EXPIRES_IN: '12h',
        CORS_ORIGIN: 'https://app.connecthub.com, https://admin.connecthub.com',
      });

      expect(cfg.port).toBe(8080);
      expect(cfg.corsOrigins).toEqual([
        'https://app.connecthub.com',
        'https://admin.connecthub.com',
      ]);
    });
  });

  describe('SQLite Foreign Keys (CT-016, RI-005)', () => {
    it('ativa PRAGMA foreign_keys = ON e impede inserção de contato órfão', () => {
      const db = createDatabase(':memory:');
      try {
        const pragma = db.prepare('PRAGMA foreign_keys').get() as { foreign_keys: number };
        expect(pragma.foreign_keys).toBe(1);

        const now = new Date().toISOString();
        expect(() => {
          db.prepare(
            `INSERT INTO contacts (user_id, name, email, phone, company, notes, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(99999, 'Contato Órfão', '', '', '', '', now, now);
        }).toThrow(/FOREIGN KEY constraint failed/i);
      } finally {
        db.close();
      }
    });
  });
});
