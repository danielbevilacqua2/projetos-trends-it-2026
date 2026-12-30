import { Headset, Plus } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { FilterBar } from './components/FilterBar';
import { SummaryBar } from './components/SummaryBar';
import { TicketFormModal } from './components/TicketFormModal';
import { TicketList } from './components/TicketList';
import { ToastContainer } from './components/ToastContainer';
import { ApiError, ticketApi } from './services/api';
import {
  DEFAULT_FILTERS,
  type Ticket,
  type TicketFilters,
  type TicketInput,
  type TicketStatus,
  type TicketSummary,
  type ToastMessage,
} from './types/ticket';

const EMPTY_SUMMARY: TicketSummary = {
  total: 0,
  pendente: 0,
  emAndamento: 0,
  concluido: 0,
};

export function App() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [totalFiltered, setTotalFiltered] = useState(0);
  const [summary, setSummary] = useState<TicketSummary>(EMPTY_SUMMARY);
  const [filters, setFilters] = useState<TicketFilters>(DEFAULT_FILTERS);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTicket, setEditingTicket] = useState<Ticket | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Ticket | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [busyTicketId, setBusyTicketId] = useState<number | null>(null);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastCounter = useRef(0);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (
      type: ToastMessage['type'],
      message: string,
      options?: { actionLabel?: string; onAction?: () => void }
    ) => {
      const id = ++toastCounter.current;
      setToasts((prev) => [
        ...prev,
        {
          id,
          type,
          message,
          actionLabel: options?.actionLabel,
          onAction: options?.onAction,
        },
      ]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5000);
    },
    []
  );

  const fetchTickets = useCallback(async (activeFilters: TicketFilters) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await ticketApi.list(activeFilters);
      setTickets(data.tickets);
      setTotalFiltered(data.totalFiltered);
      setSummary(data.summary);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Erro ao conectar com o servidor.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchTickets(filters);
  }, [filters, fetchTickets]);

  const hasActiveFilters = Boolean(
    filters.status || filters.prioridade || filters.categoria || filters.q.trim()
  );

  function openCreateModal() {
    setEditingTicket(null);
    setIsFormOpen(true);
  }

  function openEditModal(ticket: Ticket) {
    if (ticket.status === 'Concluído') {
      pushToast('info', 'Reabra o chamado para editar.');
      return;
    }
    setEditingTicket(ticket);
    setIsFormOpen(true);
  }

  async function handleFormSubmit(payload: TicketInput) {
    if (editingTicket) {
      const res = await ticketApi.update(editingTicket.id, payload);
      setSummary(res.summary);
      setIsFormOpen(false);
      setEditingTicket(null);
      await fetchTickets(filters);
      pushToast('success', `Chamado #${res.ticket.id} atualizado com sucesso.`);
      return;
    }

    const res = await ticketApi.create(payload);
    setSummary(res.summary);
    setIsFormOpen(false);
    await fetchTickets(filters);
    pushToast(
      'success',
      `Chamado #${res.ticket.id} cadastrado com status Pendente.`
    );
  }

  async function handleChangeStatus(ticket: Ticket, nextStatus: TicketStatus) {
    setBusyTicketId(ticket.id);
    try {
      const res = await ticketApi.updateStatus(ticket.id, nextStatus);
      setSummary(res.summary);
      await fetchTickets(filters);

      if (filters.status && filters.status !== nextStatus) {
        pushToast(
          'info',
          `Chamado #${ticket.id} movido para "${nextStatus}" e ocultado pelo filtro ativo.`,
          {
            actionLabel: 'Mostrar todos',
            onAction: () => setFilters((prev) => ({ ...prev, status: '' })),
          }
        );
      } else {
        pushToast(
          'success',
          `Chamado #${ticket.id} atualizado para "${nextStatus}".`
        );
      }
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Erro ao atualizar status do chamado.';
      pushToast('error', message);
    } finally {
      setBusyTicketId(null);
    }
  }

  async function handleConfirmDelete(ticket: Ticket) {
    setIsDeleting(true);
    try {
      const res = await ticketApi.remove(ticket.id);
      setSummary(res.summary);
      setDeleteTarget(null);
      await fetchTickets(filters);
      pushToast('success', `Chamado #${ticket.id} excluído com sucesso.`);
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Erro ao excluir o chamado.';
      pushToast('error', message);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <div className="brand-icon" aria-hidden="true">
            <Headset size={22} />
          </div>
          <div>
            <h1>Easy Desk</h1>
            <p>Central operacional de chamados técnicos</p>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={openCreateModal}
        >
          <Plus size={16} aria-hidden="true" />
          Novo Chamado
        </button>
      </header>

      <main>
        <SummaryBar
          summary={summary}
          activeStatus={filters.status}
          onSelectStatus={(status) => setFilters((prev) => ({ ...prev, status }))}
        />

        <FilterBar
          filters={filters}
          totalFiltered={totalFiltered}
          totalOverall={summary.total}
          onChange={setFilters}
          onClear={() =>
            setFilters((prev) => ({ ...DEFAULT_FILTERS, sort: prev.sort }))
          }
        />

        <TicketList
          tickets={tickets}
          isLoading={isLoading}
          error={loadError}
          hasActiveFilters={hasActiveFilters}
          busyTicketId={busyTicketId}
          onRetry={() => void fetchTickets(filters)}
          onClearFilters={() =>
            setFilters((prev) => ({ ...DEFAULT_FILTERS, sort: prev.sort }))
          }
          onCreateNew={openCreateModal}
          onChangeStatus={(ticket, status) =>
            void handleChangeStatus(ticket, status)
          }
          onEdit={openEditModal}
          onRequestDelete={(ticket) => setDeleteTarget(ticket)}
        />
      </main>

      <TicketFormModal
        isOpen={isFormOpen}
        editingTicket={editingTicket}
        onClose={() => {
          setIsFormOpen(false);
          setEditingTicket(null);
        }}
        onSubmit={handleFormSubmit}
      />

      <DeleteConfirmModal
        ticket={deleteTarget}
        isDeleting={isDeleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={(ticket) => void handleConfirmDelete(ticket)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
