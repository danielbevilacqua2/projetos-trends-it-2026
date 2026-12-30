import {
  ConflictError,
  NotFoundError,
  type Ticket,
  type TicketSummary,
  validateCreateTicket,
  validateListQuery,
  validateStatusPayload,
  validateUpdateTicket,
} from '../domain/ticket.js';
import type { TicketRepository } from '../repositories/ticketRepository.js';

export class TicketService {
  constructor(private readonly repo: TicketRepository) {}

  listTickets(query: Record<string, unknown>): {
    tickets: Ticket[];
    totalFiltered: number;
    summary: TicketSummary;
  } {
    const filters = validateListQuery(query);
    const tickets = this.repo.findAll(filters);
    const summary = this.repo.getSummary();
    return {
      tickets,
      totalFiltered: tickets.length,
      summary,
    };
  }

  getTicketById(id: number): Ticket {
    const ticket = this.repo.findById(id);
    if (!ticket) {
      throw new NotFoundError();
    }
    return ticket;
  }

  createTicket(payload: unknown): { ticket: Ticket; summary: TicketSummary } {
    const input = validateCreateTicket(payload);
    const nowIso = new Date().toISOString();
    const ticket = this.repo.create(input, nowIso);
    const summary = this.repo.getSummary();
    return { ticket, summary };
  }

  updateTicket(
    id: number,
    payload: unknown
  ): { ticket: Ticket; summary: TicketSummary } {
    const existing = this.repo.findById(id);
    if (!existing) {
      throw new NotFoundError();
    }

    if (existing.status === 'Concluído') {
      throw new ConflictError(
        'Chamados concluídos não podem ser editados. Reabra o chamado primeiro.'
      );
    }

    const input = validateUpdateTicket(payload);
    const nowIso = new Date().toISOString();
    const updated = this.repo.update(id, input, nowIso);
    if (!updated) {
      throw new NotFoundError();
    }

    const summary = this.repo.getSummary();
    return { ticket: updated, summary };
  }

  updateTicketStatus(
    id: number,
    payload: unknown
  ): { ticket: Ticket; summary: TicketSummary } {
    const existing = this.repo.findById(id);
    if (!existing) {
      throw new NotFoundError();
    }

    const status = validateStatusPayload(payload);
    const nowIso = new Date().toISOString();
    const updated = this.repo.updateStatus(id, status, nowIso);
    if (!updated) {
      throw new NotFoundError();
    }

    const summary = this.repo.getSummary();
    return { ticket: updated, summary };
  }

  deleteTicket(id: number): { deletedId: number; summary: TicketSummary } {
    const deleted = this.repo.delete(id);
    if (!deleted) {
      throw new NotFoundError();
    }

    const summary = this.repo.getSummary();
    return { deletedId: id, summary };
  }
}
