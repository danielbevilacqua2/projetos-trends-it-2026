import { AlertTriangle } from 'lucide-react';
import { useEffect } from 'react';
import type { Ticket } from '../types/ticket';

interface DeleteConfirmModalProps {
  ticket: Ticket | null;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: (ticket: Ticket) => void;
}

export function DeleteConfirmModal({
  ticket,
  isDeleting,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  useEffect(() => {
    if (!ticket) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDeleting) onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [ticket, isDeleting, onCancel]);

  if (!ticket) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div className="modal-card" style={{ maxWidth: 440 }}>
        <div className="modal-header">
          <h2
            id="delete-modal-title"
            style={{ display: 'flex', alignItems: 'center', gap: 8 }}
          >
            <AlertTriangle size={20} color="#dc2626" aria-hidden="true" />
            Confirmar exclusão
          </h2>
        </div>

        <p style={{ margin: '0 0 8px', color: 'var(--text-muted)' }}>
          Tem certeza de que deseja excluir permanentemente o chamado{' '}
          <strong>
            #{ticket.id} — {ticket.titulo}
          </strong>
          ?
        </p>
        <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-soft)' }}>
          Esta ação não pode ser desfeita.
        </p>

        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={isDeleting}
            onClick={onCancel}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn-danger"
            disabled={isDeleting}
            onClick={() => onConfirm(ticket)}
          >
            {isDeleting ? 'Excluindo...' : 'Confirmar exclusão'}
          </button>
        </div>
      </div>
    </div>
  );
}
