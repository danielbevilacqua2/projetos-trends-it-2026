import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ApiError } from '../services/api';
import {
  CATEGORIES,
  PRIORITIES,
  type Ticket,
  type TicketCategory,
  type TicketInput,
  type TicketPriority,
} from '../types/ticket';

interface TicketFormModalProps {
  isOpen: boolean;
  editingTicket: Ticket | null;
  onClose: () => void;
  onSubmit: (payload: TicketInput) => Promise<void>;
}

function validateClient(values: TicketInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const solicitante = values.solicitante.trim();
  const titulo = values.titulo.trim();
  const descricao = values.descricao.trim();

  if (solicitante.length < 2 || solicitante.length > 100) {
    errors.solicitante =
      'Informe o nome do solicitante (entre 2 e 100 caracteres).';
  }
  if (titulo.length < 3 || titulo.length > 120) {
    errors.titulo =
      'Informe um título para o chamado (entre 3 e 120 caracteres).';
  }
  if (descricao.length < 5 || descricao.length > 2000) {
    errors.descricao = 'Descreva o problema (entre 5 e 2000 caracteres).';
  }
  if (!CATEGORIES.includes(values.categoria)) {
    errors.categoria = 'Selecione uma categoria válida.';
  }
  if (!PRIORITIES.includes(values.prioridade)) {
    errors.prioridade = 'Selecione uma prioridade válida.';
  }

  return errors;
}

export function TicketFormModal({
  isOpen,
  editingTicket,
  onClose,
  onSubmit,
}: TicketFormModalProps) {
  const [solicitante, setSolicitante] = useState('');
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [categoria, setCategoria] = useState<TicketCategory>('Software');
  const [prioridade, setPrioridade] = useState<TicketPriority>('Média');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingTicket) {
      setSolicitante(editingTicket.solicitante);
      setTitulo(editingTicket.titulo);
      setDescricao(editingTicket.descricao);
      setCategoria(editingTicket.categoria);
      setPrioridade(editingTicket.prioridade);
    } else {
      setSolicitante('');
      setTitulo('');
      setDescricao('');
      setCategoria('Software');
      setPrioridade('Média');
    }
    setFieldErrors({});
    setSubmitError(null);
    setIsSubmitting(false);
  }, [isOpen, editingTicket]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload: TicketInput = {
      solicitante,
      titulo,
      descricao,
      categoria,
      prioridade,
    };

    const errors = validateClient(payload);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setSubmitError('Corrija os campos destacados antes de continuar.');
      return;
    }

    setFieldErrors({});
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      await onSubmit({
        solicitante: solicitante.trim(),
        titulo: titulo.trim(),
        descricao: descricao.trim(),
        categoria,
        prioridade,
      });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fields) setFieldErrors(err.fields);
        setSubmitError(err.message);
      } else {
        setSubmitError('Erro inesperado ao salvar o chamado.');
      }
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-modal-title"
    >
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="ticket-modal-title">
            {editingTicket
              ? `Editar Chamado #${editingTicket.id}`
              : 'Novo Chamado Técnico'}
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            aria-label="Fechar modal"
            disabled={isSubmitting}
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        <form className="form-grid" onSubmit={handleSubmit} noValidate>
          <div className="field-group">
            <label htmlFor="ticket-solicitante">Nome do Solicitante *</label>
            <input
              id="ticket-solicitante"
              type="text"
              className={`input${fieldErrors.solicitante ? ' input-error' : ''}`}
              placeholder="Ex.: Maria Oliveira"
              value={solicitante}
              onChange={(e) => setSolicitante(e.target.value)}
              aria-invalid={Boolean(fieldErrors.solicitante)}
            />
            {fieldErrors.solicitante && (
              <span className="error-text" role="alert">
                {fieldErrors.solicitante}
              </span>
            )}
          </div>

          <div className="field-group">
            <label htmlFor="ticket-titulo">Título / Identificação *</label>
            <input
              id="ticket-titulo"
              type="text"
              className={`input${fieldErrors.titulo ? ' input-error' : ''}`}
              placeholder="Ex.: Impressora do financeiro sem conexão"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              aria-invalid={Boolean(fieldErrors.titulo)}
            />
            {fieldErrors.titulo && (
              <span className="error-text" role="alert">
                {fieldErrors.titulo}
              </span>
            )}
          </div>

          <div className="form-row-2">
            <div className="field-group">
              <label htmlFor="ticket-categoria">Categoria *</label>
              <select
                id="ticket-categoria"
                className={`select${fieldErrors.categoria ? ' input-error' : ''}`}
                value={categoria}
                onChange={(e) =>
                  setCategoria(e.target.value as TicketCategory)
                }
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {fieldErrors.categoria && (
                <span className="error-text" role="alert">
                  {fieldErrors.categoria}
                </span>
              )}
            </div>

            <div className="field-group">
              <label htmlFor="ticket-prioridade">Prioridade *</label>
              <select
                id="ticket-prioridade"
                className={`select${fieldErrors.prioridade ? ' input-error' : ''}`}
                value={prioridade}
                onChange={(e) =>
                  setPrioridade(e.target.value as TicketPriority)
                }
              >
                {PRIORITIES.map((prio) => (
                  <option key={prio} value={prio}>
                    {prio}
                  </option>
                ))}
              </select>
              {fieldErrors.prioridade && (
                <span className="error-text" role="alert">
                  {fieldErrors.prioridade}
                </span>
              )}
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="ticket-descricao">Descrição do Problema *</label>
            <textarea
              id="ticket-descricao"
              className={`textarea${fieldErrors.descricao ? ' input-error' : ''}`}
              placeholder="Descreva o incidente, local, mensagens de erro ou impacto..."
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              aria-invalid={Boolean(fieldErrors.descricao)}
            />
            {fieldErrors.descricao && (
              <span className="error-text" role="alert">
                {fieldErrors.descricao}
              </span>
            )}
          </div>

          {submitError && (
            <div className="error-text" role="alert">
              {submitError}
            </div>
          )}

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={isSubmitting}
              onClick={onClose}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? 'Salvando...'
                : editingTicket
                  ? 'Salvar alterações'
                  : 'Cadastrar chamado'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
