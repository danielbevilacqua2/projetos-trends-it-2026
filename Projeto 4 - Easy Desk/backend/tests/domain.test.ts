import { describe, expect, it } from 'vitest';
import {
  ValidationError,
  parseTicketId,
  validateCreateTicket,
  validateListQuery,
  validateStatusPayload,
  validateUpdateTicket,
} from '../src/domain/ticket.js';

const validPayload = {
  solicitante: '  Maria Silva  ',
  titulo: '  Impressora sem rede  ',
  descricao: '  A impressora do 2º andar parou de responder na rede.  ',
  categoria: 'Hardware',
  prioridade: 'Alta',
};

describe('Domain validation (RF-001, RF-003, RI-001)', () => {
  describe('validateCreateTicket & validateUpdateTicket — Fluxos Válidos e Limites', () => {
    it('aceita payload válido e aplica trim nos campos de texto', () => {
      const result = validateCreateTicket(validPayload);
      expect(result).toEqual({
        solicitante: 'Maria Silva',
        titulo: 'Impressora sem rede',
        descricao: 'A impressora do 2º andar parou de responder na rede.',
        categoria: 'Hardware',
        prioridade: 'Alta',
      });
    });

    it('aceita exatamente os limites mínimos (2, 3 e 5 caracteres)', () => {
      const minBoundary = {
        solicitante: 'Lu',
        titulo: 'VPN',
        descricao: 'Falha',
        categoria: 'Rede',
        prioridade: 'Crítica',
      };
      expect(validateCreateTicket(minBoundary)).toEqual(minBoundary);
    });

    it('aceita exatamente os limites máximos (100, 120 e 2000 caracteres)', () => {
      const maxBoundary = {
        solicitante: 'A'.repeat(100),
        titulo: 'B'.repeat(120),
        descricao: 'C'.repeat(2000),
        categoria: 'Manutenção',
        prioridade: 'Baixa',
      };
      expect(validateUpdateTicket(maxBoundary)).toEqual(maxBoundary);
    });
  });

  describe('validateCreateTicket — Fluxos de Exceção e RI-001 (Regra 50/50)', () => {
    it('rejeita corpo não-objeto (null, array, primitivo)', () => {
      expect(() => validateCreateTicket(null)).toThrow(ValidationError);
      expect(() => validateCreateTicket([])).toThrow(ValidationError);
      expect(() => validateCreateTicket('texto')).toThrow(ValidationError);
    });

    it('rejeita campos compostos apenas por espaços em branco', () => {
      try {
        validateCreateTicket({
          solicitante: '     ',
          titulo: '   ',
          descricao: '         ',
          categoria: 'Software',
          prioridade: 'Média',
        });
        expect.fail('Deveria lançar ValidationError');
      } catch (err) {
        expect(err).toBeInstanceOf(ValidationError);
        const ve = err as ValidationError;
        expect(ve.statusCode).toBe(400);
        expect(ve.fields?.solicitante).toBeDefined();
        expect(ve.fields?.titulo).toBeDefined();
        expect(ve.fields?.descricao).toBeDefined();
      }
    });

    it('rejeita valores abaixo dos limites mínimos (1, 2 e 4 caracteres)', () => {
      try {
        validateCreateTicket({
          solicitante: 'A',
          titulo: 'AB',
          descricao: 'ABCD',
          categoria: 'Outros',
          prioridade: 'Baixa',
        });
        expect.fail('Deveria lançar ValidationError');
      } catch (err) {
        const ve = err as ValidationError;
        expect(ve.fields?.solicitante).toBeDefined();
        expect(ve.fields?.titulo).toBeDefined();
        expect(ve.fields?.descricao).toBeDefined();
      }
    });

    it('rejeita valores acima dos limites máximos (101, 121 e 2001 caracteres)', () => {
      try {
        validateCreateTicket({
          solicitante: 'A'.repeat(101),
          titulo: 'B'.repeat(121),
          descricao: 'C'.repeat(2001),
          categoria: 'Software',
          prioridade: 'Alta',
        });
        expect.fail('Deveria lançar ValidationError');
      } catch (err) {
        const ve = err as ValidationError;
        expect(ve.fields?.solicitante).toBeDefined();
        expect(ve.fields?.titulo).toBeDefined();
        expect(ve.fields?.descricao).toBeDefined();
      }
    });

    it('rejeita categoria e prioridade fora dos enums permitidos', () => {
      try {
        validateCreateTicket({
          ...validPayload,
          categoria: 'Financeiro',
          prioridade: 'Urgentíssima',
        });
        expect.fail('Deveria lançar ValidationError');
      } catch (err) {
        const ve = err as ValidationError;
        expect(ve.fields?.categoria).toBe('Selecione uma categoria válida.');
        expect(ve.fields?.prioridade).toBe('Selecione uma prioridade válida.');
      }
    });
  });

  describe('validateStatusPayload', () => {
    it('aceita os três status válidos', () => {
      expect(validateStatusPayload({ status: 'Pendente' })).toBe('Pendente');
      expect(validateStatusPayload({ status: 'Em Andamento' })).toBe('Em Andamento');
      expect(validateStatusPayload({ status: 'Concluído' })).toBe('Concluído');
    });

    it('rejeita status inválido ou ausente', () => {
      expect(() => validateStatusPayload({ status: 'Cancelado' })).toThrow(ValidationError);
      expect(() => validateStatusPayload({})).toThrow(ValidationError);
      expect(() => validateStatusPayload(null)).toThrow(ValidationError);
    });
  });

  describe('parseTicketId', () => {
    it('aceita inteiros positivos válidos', () => {
      expect(parseTicketId('1')).toBe(1);
      expect(parseTicketId('42')).toBe(42);
    });

    it('rejeita zero, negativos, decimais e strings não numéricas', () => {
      expect(() => parseTicketId('0')).toThrow(ValidationError);
      expect(() => parseTicketId('-5')).toThrow(ValidationError);
      expect(() => parseTicketId('1.5')).toThrow(ValidationError);
      expect(() => parseTicketId('abc')).toThrow(ValidationError);
    });
  });

  describe('validateListQuery', () => {
    it('usa priority_desc como ordenação padrão e aceita filtros válidos', () => {
      expect(validateListQuery({})).toEqual({ sort: 'priority_desc' });
      expect(
        validateListQuery({
          status: 'Pendente',
          prioridade: 'Crítica',
          categoria: 'Rede',
          q: '  vpn  ',
          sort: 'created_asc',
        })
      ).toEqual({
        status: 'Pendente',
        prioridade: 'Crítica',
        categoria: 'Rede',
        q: 'vpn',
        sort: 'created_asc',
      });
    });

    it('rejeita parâmetros de filtro ou ordenação inválidos', () => {
      expect(() => validateListQuery({ status: 'Inexistente' })).toThrow(ValidationError);
      expect(() => validateListQuery({ prioridade: 'Extrema' })).toThrow(ValidationError);
      expect(() => validateListQuery({ categoria: 'RH' })).toThrow(ValidationError);
      expect(() => validateListQuery({ sort: 'DROP TABLE tickets' })).toThrow(ValidationError);
    });
  });
});
