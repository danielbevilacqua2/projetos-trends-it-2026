import { AlertCircle, Inbox, SearchX } from 'lucide-react';
import type { Ticket, TicketStatus } from '../types/ticket';
import { TicketCard } from './TicketCard';

interface TicketListProps {
  tickets: Ticket[];
  isLoading: boolean;
  error: string | null;
  hasActiveFilters: boolean;
  busyTicketId: number | null;
  onRetry: () => void;
  onClearFilters: () => void;
  onCreateNew: () => void;
  onChangeStatus: (ticket: Ticket, nextStatus: TicketStatus) => void;
  onEdit: (ticket: Ticket) => void;
  onRequestDelete: (ticket: Ticket) => void;
}

export function TicketList({
  tickets,
  isLoading,
  error,
  hasActiveFilters,
  busyTicketId,
  onRetry,
  onClearFilters,
  onCreateNew,
  onChangeStatus,
  onEdit,
  onRequestDelete,
}: TicketListProps) {
  if (error) {
    return (
      <div className="empty-state" role="alert">
        <AlertCircle size={28} color="#dc2626" aria-hidden="true" />
        <h2>Não foi possível carregar os chamados</h2>
        <p>{error}</p>
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          Tentar novamente
        </button>
      </div>
    );
  }

  if (isLoading && tickets.length === 0) {
    return (
      <div className="empty-state" role="status">
        <p>Carregando fila de chamados...</p>
      </div>
    );
  }

  if (tickets.length === 0) {
    if (hasActiveFilters) {
      return (
        <div className="empty-state">
          <SearchX size={28} aria-hidden="true" />
          <h2>Nenhum chamado encontrado para os filtros aplicados</h2>
          <p>
            Ajuste os critérios de busca ou limpe os filtros para visualizar
            toda a fila.
          </p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClearFilters}
          >
            Limpar filtros
          </button>
        </div>
      );
    }

    return (
      <div className="empty-state">
        <Inbox size={28} aria-hidden="true" />
        <h2>Nenhum chamado registrado ainda</h2>
        <p>
          Registre o primeiro chamado técnico para centralizar o acompanhamento
          da operação.
        </p>
        <button type="button" className="btn btn-primary" onClick={onCreateNew}>
          + Novo Chamado
        </button>
      </div>
    );
  }

  return (
    <section className="ticket-list" aria-label="Fila de chamados">
      {tickets.map((ticket) => (
        <TicketCard
          key={ticket.id}
          ticket={ticket}
          isBusy={busyTicketId === ticket.id}
          onChangeStatus={onChangeStatus}
          onEdit={onEdit}
          onRequestDelete={onRequestDelete}
        />
      ))}
    </section>
  );
}
