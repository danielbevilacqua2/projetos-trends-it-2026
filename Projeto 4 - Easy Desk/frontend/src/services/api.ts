import type {
  Ticket,
  TicketFilters,
  TicketInput,
  TicketStatus,
  TicketSummary,
} from '../types/ticket';

export class ApiError extends Error {
  public readonly status: number;
  public readonly fields?: Record<string, string>;

  constructor(status: number, message: string, fields?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

async function handleResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      res.status,
      typeof data.error === 'string'
        ? data.error
        : 'Não foi possível concluir a operação.',
      data.fields
    );
  }
  return data as T;
}

export const ticketApi = {
  async list(filters: TicketFilters): Promise<{
    tickets: Ticket[];
    totalFiltered: number;
    summary: TicketSummary;
  }> {
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.prioridade) params.set('prioridade', filters.prioridade);
    if (filters.categoria) params.set('categoria', filters.categoria);
    if (filters.q.trim()) params.set('q', filters.q.trim());
    if (filters.sort) params.set('sort', filters.sort);

    const query = params.toString();
    const res = await fetch(`/api/tickets${query ? `?${query}` : ''}`);
    return handleResponse(res);
  },

  async create(
    payload: TicketInput
  ): Promise<{ ticket: Ticket; summary: TicketSummary }> {
    const res = await fetch('/api/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async update(
    id: number,
    payload: TicketInput
  ): Promise<{ ticket: Ticket; summary: TicketSummary }> {
    const res = await fetch(`/api/tickets/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async updateStatus(
    id: number,
    status: TicketStatus
  ): Promise<{ ticket: Ticket; summary: TicketSummary }> {
    const res = await fetch(`/api/tickets/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    return handleResponse(res);
  },

  async remove(
    id: number
  ): Promise<{ deletedId: number; summary: TicketSummary }> {
    const res = await fetch(`/api/tickets/${id}`, {
      method: 'DELETE',
    });
    return handleResponse(res);
  },
};
