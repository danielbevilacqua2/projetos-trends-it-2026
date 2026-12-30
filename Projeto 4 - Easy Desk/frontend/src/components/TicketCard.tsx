import {
  Calendar,
  CheckCircle2,
  Pencil,
  Play,
  RotateCcw,
  Trash2,
  User,
} from 'lucide-react';
import type { Ticket, TicketPriority, TicketStatus } from '../types/ticket';

interface TicketCardProps {
  ticket: Ticket;
  isBusy: boolean;
  onChangeStatus: (ticket: Ticket, nextStatus: TicketStatus) => void;
  onEdit: (ticket: Ticket) => void;
  onRequestDelete: (ticket: Ticket) => void;
}

const PRIORITY_CLASS: Record<TicketPriority, { card: string; badge: string }> = {
  Crítica: { card: 'prio-critica', badge: 'badge-prio-critica' },
  Alta: { card: 'prio-alta', badge: 'badge-prio-alta' },
  Média: { card: 'prio-media', badge: 'badge-prio-media' },
  Baixa: { card: 'prio-baixa', badge: 'badge-prio-baixa' },
};

const STATUS_CLASS: Record<TicketStatus, string> = {
  Pendente: 'badge-status-pendente',
  'Em Andamento': 'badge-status-andamento',
  Concluído: 'badge-status-concluido',
};

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

export function TicketCard({
  ticket,
  isBusy,
  onChangeStatus,
  onEdit,
  onRequestDelete,
}: TicketCardProps) {
  const prioStyle = PRIORITY_CLASS[ticket.prioridade];
  const isDone = ticket.status === 'Concluído';

  return (
    <article
      className={`ticket-card ${prioStyle.card}`}
      data-testid={`ticket-card-${ticket.id}`}
    >
      <div className="ticket-top">
        <div className="ticket-title-row">
          <span className="ticket-id">#{ticket.id}</span>
          <h3 className="ticket-title">{ticket.titulo}</h3>
        </div>

        <div className="badge-group">
          <span className={`badge ${prioStyle.badge}`}>
            Prioridade: {ticket.prioridade}
          </span>
          <span className={`badge ${STATUS_CLASS[ticket.status]}`}>
            {ticket.status}
          </span>
          <span className="badge badge-category">{ticket.categoria}</span>
        </div>
      </div>

      <p className="ticket-desc">{ticket.descricao}</p>

      <div className="ticket-footer">
        <div className="ticket-meta">
          <span>
            <User size={14} aria-hidden="true" />
            {ticket.solicitante}
          </span>
          <span>
            <Calendar size={14} aria-hidden="true" />
            Aberto em {formatDateTime(ticket.created_at)}
          </span>
          {ticket.updated_at !== ticket.created_at && (
            <span>Atualizado em {formatDateTime(ticket.updated_at)}</span>
          )}
        </div>

        <div className="ticket-actions">
          {ticket.status === 'Pendente' && (
            <>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={isBusy}
                onClick={() => onChangeStatus(ticket, 'Em Andamento')}
              >
                <Play size={13} aria-hidden="true" />
                Iniciar
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={isBusy}
                onClick={() => onChangeStatus(ticket, 'Concluído')}
              >
                <CheckCircle2 size={13} aria-hidden="true" />
                Concluir
              </button>
            </>
          )}

          {ticket.status === 'Em Andamento' && (
            <>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={isBusy}
                onClick={() => onChangeStatus(ticket, 'Pendente')}
              >
                <RotateCcw size={13} aria-hidden="true" />
                Pendente
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={isBusy}
                onClick={() => onChangeStatus(ticket, 'Concluído')}
              >
                <CheckCircle2 size={13} aria-hidden="true" />
                Concluir
              </button>
            </>
          )}

          {isDone && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={isBusy}
              onClick={() => onChangeStatus(ticket, 'Pendente')}
            >
              <RotateCcw size={13} aria-hidden="true" />
              Reabrir
            </button>
          )}

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={isDone || isBusy}
            title={
              isDone ? 'Reabra o chamado para editar' : 'Editar chamado'
            }
            aria-label={
              isDone
                ? `Editar chamado #${ticket.id} indisponível: reabra o chamado para editar`
                : `Editar chamado #${ticket.id}`
            }
            onClick={() => onEdit(ticket)}
          >
            <Pencil size={13} aria-hidden="true" />
            Editar
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={isBusy}
            aria-label={`Excluir chamado #${ticket.id}`}
            onClick={() => onRequestDelete(ticket)}
          >
            <Trash2 size={13} aria-hidden="true" />
            Excluir
          </button>
        </div>
      </div>
    </article>
  );
}
