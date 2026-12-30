import { useState } from 'react';
import {
  Building2,
  Loader2,
  Mail,
  Pencil,
  Phone,
  StickyNote,
  Trash2,
  Users,
} from 'lucide-react';
import type { Contact } from '../types';

interface ContactListProps {
  contacts: Contact[];
  deletingId: number | null;
  onEdit: (contact: Contact) => void;
  onDelete: (contact: Contact) => Promise<void>;
  hasSearch: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ContactList({
  contacts,
  deletingId,
  onEdit,
  onDelete,
  hasSearch,
}: ContactListProps) {
  const [confirmingId, setConfirmingId] = useState<number | null>(null);

  if (contacts.length === 0) {
    return (
      <div className="empty-state">
        <Users size={40} className="empty-icon" aria-hidden="true" />
        <h3>{hasSearch ? 'Nenhuma conexão encontrada' : 'Sua rede está vazia'}</h3>
        <p>
          {hasSearch
            ? 'Tente buscar por outro nome, empresa ou e-mail.'
            : 'Clique em "Nova conexão" para salvar seu primeiro contato com segurança.'}
        </p>
      </div>
    );
  }

  return (
    <div className="contact-grid">
      {contacts.map((contact) => {
        const isDeleting = deletingId === contact.id;
        const isConfirming = confirmingId === contact.id;

        return (
          <article key={contact.id} className="contact-card">
            <div className="contact-card-header">
              <div className="contact-identity">
                <div className="avatar" aria-hidden="true">
                  {getInitials(contact.name)}
                </div>
                <div>
                  <h3 className="contact-name">{contact.name}</h3>
                  {contact.company && (
                    <p className="contact-company">
                      <Building2 size={14} aria-hidden="true" />
                      <span>{contact.company}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="card-actions">
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => onEdit(contact)}
                  disabled={isDeleting}
                  aria-label={`Editar ${contact.name}`}
                  title="Editar"
                >
                  <Pencil size={16} />
                </button>
                <button
                  type="button"
                  className="icon-btn danger"
                  onClick={() => setConfirmingId(isConfirming ? null : contact.id)}
                  disabled={isDeleting}
                  aria-label={`Excluir ${contact.name}`}
                  title="Excluir"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>

            <div className="contact-details">
              {contact.email && (
                <div className="detail-item">
                  <Mail size={14} aria-hidden="true" />
                  <span>{contact.email}</span>
                </div>
              )}
              {contact.phone && (
                <div className="detail-item">
                  <Phone size={14} aria-hidden="true" />
                  <span>{contact.phone}</span>
                </div>
              )}
              {contact.notes && (
                <div className="detail-item notes">
                  <StickyNote size={14} aria-hidden="true" />
                  <span>{contact.notes}</span>
                </div>
              )}
            </div>

            {isConfirming && (
              <div className="confirm-bar">
                <span>Excluir este contato?</span>
                <div className="confirm-actions">
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    onClick={() => setConfirmingId(null)}
                    disabled={isDeleting}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    disabled={isDeleting}
                    onClick={async () => {
                      await onDelete(contact);
                      setConfirmingId(null);
                    }}
                  >
                    {isDeleting ? (
                      <>
                        <Loader2 size={14} className="spin" />
                        Excluindo...
                      </>
                    ) : (
                      'Confirmar'
                    )}
                  </button>
                </div>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
