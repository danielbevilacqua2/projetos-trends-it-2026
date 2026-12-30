export const CATEGORIES = [
  'Hardware',
  'Software',
  'Rede',
  'Manutenção',
  'Outros',
] as const;

export const PRIORITIES = ['Baixa', 'Média', 'Alta', 'Crítica'] as const;

export const STATUSES = ['Pendente', 'Em Andamento', 'Concluído'] as const;

export const SORTS = ['priority_desc', 'created_desc', 'created_asc'] as const;

export type TicketCategory = (typeof CATEGORIES)[number];
export type TicketPriority = (typeof PRIORITIES)[number];
export type TicketStatus = (typeof STATUSES)[number];
export type TicketSort = (typeof SORTS)[number];

export interface Ticket {
  id: number;
  solicitante: string;
  titulo: string;
  descricao: string;
  categoria: TicketCategory;
  prioridade: TicketPriority;
  status: TicketStatus;
  created_at: string;
  updated_at: string;
}

export interface TicketSummary {
  total: number;
  pendente: number;
  emAndamento: number;
  concluido: number;
}

export interface TicketInput {
  solicitante: string;
  titulo: string;
  descricao: string;
  categoria: TicketCategory;
  prioridade: TicketPriority;
}

export interface TicketListFilters {
  status?: TicketStatus;
  prioridade?: TicketPriority;
  categoria?: TicketCategory;
  q?: string;
  sort: TicketSort;
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly fields?: Record<string, string>;

  constructor(statusCode: number, message: string, fields?: Record<string, string>) {
    super(message);
    this.name = new.target.name;
    this.statusCode = statusCode;
    this.fields = fields;
  }
}

export class ValidationError extends AppError {
  constructor(message: string, fields?: Record<string, string>) {
    super(400, message, fields);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Chamado não encontrado.') {
    super(404, message);
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(409, message);
  }
}

function isNonNullObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isInEnum<T extends readonly string[]>(
  value: unknown,
  allowed: T
): value is T[number] {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value);
}

function validateTicketFields(payload: unknown): TicketInput {
  if (!isNonNullObject(payload)) {
    throw new ValidationError('Corpo da requisição inválido.');
  }

  const fields: Record<string, string> = {};

  const solicitante =
    typeof payload.solicitante === 'string' ? payload.solicitante.trim() : '';
  if (solicitante.length < 2 || solicitante.length > 100) {
    fields.solicitante =
      'Informe o nome do solicitante (entre 2 e 100 caracteres).';
  }

  const titulo = typeof payload.titulo === 'string' ? payload.titulo.trim() : '';
  if (titulo.length < 3 || titulo.length > 120) {
    fields.titulo =
      'Informe um título para o chamado (entre 3 e 120 caracteres).';
  }

  const descricao =
    typeof payload.descricao === 'string' ? payload.descricao.trim() : '';
  if (descricao.length < 5 || descricao.length > 2000) {
    fields.descricao = 'Descreva o problema (entre 5 e 2000 caracteres).';
  }

  if (!isInEnum(payload.categoria, CATEGORIES)) {
    fields.categoria = 'Selecione uma categoria válida.';
  }

  if (!isInEnum(payload.prioridade, PRIORITIES)) {
    fields.prioridade = 'Selecione uma prioridade válida.';
  }

  if (Object.keys(fields).length > 0) {
    throw new ValidationError(
      'Dados inválidos. Verifique os campos destacados.',
      fields
    );
  }

  return {
    solicitante,
    titulo,
    descricao,
    categoria: payload.categoria as TicketCategory,
    prioridade: payload.prioridade as TicketPriority,
  };
}

export function validateCreateTicket(payload: unknown): TicketInput {
  return validateTicketFields(payload);
}

export function validateUpdateTicket(payload: unknown): TicketInput {
  return validateTicketFields(payload);
}

export function validateStatusPayload(payload: unknown): TicketStatus {
  if (!isNonNullObject(payload) || !isInEnum(payload.status, STATUSES)) {
    throw new ValidationError('Status inválido.', {
      status: 'Status inválido.',
    });
  }
  return payload.status;
}

export function parseTicketId(rawId: unknown): number {
  if (typeof rawId !== 'string' || !/^[1-9]\d*$/.test(rawId)) {
    throw new ValidationError('ID de chamado inválido.', {
      id: 'ID de chamado inválido.',
    });
  }
  const parsed = Number(rawId);
  if (!Number.isSafeInteger(parsed)) {
    throw new ValidationError('ID de chamado inválido.', {
      id: 'ID de chamado inválido.',
    });
  }
  return parsed;
}

export function validateListQuery(
  query: Record<string, unknown>
): TicketListFilters {
  const fields: Record<string, string> = {};
  const result: TicketListFilters = {
    sort: 'priority_desc',
  };

  if (query.status !== undefined && query.status !== '') {
    if (!isInEnum(query.status, STATUSES)) {
      fields.status = 'Status de filtro inválido.';
    } else {
      result.status = query.status;
    }
  }

  if (query.prioridade !== undefined && query.prioridade !== '') {
    if (!isInEnum(query.prioridade, PRIORITIES)) {
      fields.prioridade = 'Prioridade de filtro inválida.';
    } else {
      result.prioridade = query.prioridade;
    }
  }

  if (query.categoria !== undefined && query.categoria !== '') {
    if (!isInEnum(query.categoria, CATEGORIES)) {
      fields.categoria = 'Categoria de filtro inválida.';
    } else {
      result.categoria = query.categoria;
    }
  }

  if (query.sort !== undefined && query.sort !== '') {
    if (!isInEnum(query.sort, SORTS)) {
      fields.sort = 'Critério de ordenação inválido.';
    } else {
      result.sort = query.sort;
    }
  }

  if (typeof query.q === 'string' && query.q.trim().length > 0) {
    result.q = query.q.trim();
  }

  if (Object.keys(fields).length > 0) {
    throw new ValidationError('Parâmetros de consulta inválidos.', fields);
  }

  return result;
}
