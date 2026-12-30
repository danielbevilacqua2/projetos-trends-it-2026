import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, X } from 'lucide-react';
import { ApiError } from '../services/api';
import type { Contact, ContactPayload } from '../types';
import { AlertBanner } from './AlertBanner';

interface ContactFormModalProps {
  isOpen: boolean;
  editingContact: Contact | null;
  onClose: () => void;
  onSubmit: (payload: ContactPayload) => Promise<void>;
}

const EMPTY_FORM: ContactPayload = {
  name: '',
  email: '',
  phone: '',
  company: '',
  notes: '',
};

export function ContactFormModal({
  isOpen,
  editingContact,
  onClose,
  onSubmit,
}: ContactFormModalProps) {
  const [form, setForm] = useState<ContactPayload>(EMPTY_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (editingContact) {
      setForm({
        name: editingContact.name,
        email: editingContact.email,
        phone: editingContact.phone,
        company: editingContact.company,
        notes: editingContact.notes,
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setErrorMessage(null);
    setFieldErrors({});
  }, [editingContact, isOpen]);

  if (!isOpen) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (isSubmitting) return;

    setErrorMessage(null);
    setFieldErrors({});

    const localErrors: Record<string, string> = {};
    if (form.name.trim().length < 2) {
      localErrors.name = 'O nome do contato deve ter pelo menos 2 caracteres.';
    }
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      localErrors.email = 'Informe um endereço de e-mail válido.';
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setErrorMessage('Corrija os campos destacados antes de salvar.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        company: form.company.trim(),
        notes: form.notes.trim(),
      });
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
        if (err.details) {
          setFieldErrors(err.details);
        }
      } else {
        setErrorMessage('Não foi possível salvar o contato. Tente novamente.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="modal-title">
            {editingContact ? 'Editar conexão' : 'Nova conexão'}
          </h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Fechar modal"
          >
            <X size={20} />
          </button>
        </div>

        {errorMessage && (
          <AlertBanner
            variant="error"
            message={errorMessage}
            onDismiss={() => setErrorMessage(null)}
          />
        )}

        <form onSubmit={handleSubmit} noValidate className="form-stack">
          <div className="field">
            <label htmlFor="contact-name">Nome *</label>
            <input
              id="contact-name"
              type="text"
              placeholder="Ex.: Mariana Rocha"
              value={form.name}
              onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.name)}
            />
            {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="contact-email">E-mail</label>
              <input
                id="contact-email"
                type="email"
                placeholder="mariana@empresa.com"
                value={form.email}
                onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.email)}
              />
              {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
            </div>

            <div className="field">
              <label htmlFor="contact-phone">Telefone</label>
              <input
                id="contact-phone"
                type="tel"
                placeholder="(11) 99999-0000"
                value={form.phone}
                onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                disabled={isSubmitting}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="contact-company">Empresa / Cargo</label>
            <input
              id="contact-company"
              type="text"
              placeholder="Ex.: Trends IT — Tech Lead"
              value={form.company}
              onChange={(e) => setForm((prev) => ({ ...prev, company: e.target.value }))}
              disabled={isSubmitting}
            />
          </div>

          <div className="field">
            <label htmlFor="contact-notes">Notas</label>
            <textarea
              id="contact-notes"
              rows={3}
              placeholder="Contexto da conexão, projetos em comum ou próximos passos..."
              value={form.notes}
              onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
              disabled={isSubmitting}
            />
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 size={16} className="spin" />
                  Salvando...
                </>
              ) : editingContact ? (
                'Salvar alterações'
              ) : (
                'Adicionar conexão'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
