export const CATEGORIES = [
  'Hardware',
  'Software',
  'Rede',
  'Manutenção',
  'Outros',
] as const;

export const PRIORITIES = ['Baixa', 'Média', 'Alta', 'Crítica'] as const;

export const STATUSES = ['Pendente', 'Em Andamento', 'Concluído'] as const;

export type TicketCategory = (typeof CATEGORIES)[number];
export type TicketPriority = (typeof PRIORITIES)[number];
export type TicketStatus = (typeof STATUSES)[number];
export type TicketSort = 'priority_desc' | 'created_desc' | 'created_asc';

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

export interface TicketFilters {
  status: TicketStatus | '';
  prioridade: TicketPriority | '';
  categoria: TicketCategory | '';
  q: string;
  sort: TicketSort;
}

export const DEFAULT_FILTERS: TicketFilters = {
  status: '',
  prioridade: '',
  categoria: '',
  q: '',
  sort: 'priority_desc',
};

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}
