import { X } from 'lucide-react';
import {
  CATEGORIES,
  PRIORITIES,
  STATUSES,
  type TicketCategory,
  type TicketFilters,
  type TicketPriority,
  type TicketSort,
  type TicketStatus,
} from '../types/ticket';

interface FilterBarProps {
  filters: TicketFilters;
  totalFiltered: number;
  totalOverall: number;
  onChange: (next: TicketFilters) => void;
  onClear: () => void;
}

export function FilterBar({
  filters,
  totalFiltered,
  totalOverall,
  onChange,
  onClear,
}: FilterBarProps) {
  const activeChips: Array<{ label: string; onRemove: () => void }> = [];

  if (filters.status) {
    activeChips.push({
      label: `Status: ${filters.status}`,
      onRemove: () => onChange({ ...filters, status: '' }),
    });
  }
  if (filters.prioridade) {
    activeChips.push({
      label: `Prioridade: ${filters.prioridade}`,
      onRemove: () => onChange({ ...filters, prioridade: '' }),
    });
  }
  if (filters.categoria) {
    activeChips.push({
      label: `Categoria: ${filters.categoria}`,
      onRemove: () => onChange({ ...filters, categoria: '' }),
    });
  }
  if (filters.q.trim()) {
    activeChips.push({
      label: `Busca: "${filters.q.trim()}"`,
      onRemove: () => onChange({ ...filters, q: '' }),
    });
  }

  const hasActiveFilters = activeChips.length > 0;

  return (
    <section className="filter-panel" aria-label="Filtros e ordenação">
      <div className="filter-controls">
        <div className="field-group search-field">
          <label htmlFor="filter-search">Buscar</label>
          <input
            id="filter-search"
            type="search"
            className="input"
            placeholder="Título, solicitante ou descrição..."
            value={filters.q}
            onChange={(e) => onChange({ ...filters, q: e.target.value })}
          />
        </div>

        <div className="field-group">
          <label htmlFor="filter-status">Status</label>
          <select
            id="filter-status"
            className="select"
            value={filters.status}
            onChange={(e) =>
              onChange({
                ...filters,
                status: e.target.value as TicketStatus | '',
              })
            }
          >
            <option value="">Todos</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="filter-prioridade">Prioridade</label>
          <select
            id="filter-prioridade"
            className="select"
            value={filters.prioridade}
            onChange={(e) =>
              onChange({
                ...filters,
                prioridade: e.target.value as TicketPriority | '',
              })
            }
          >
            <option value="">Todas</option>
            {[...PRIORITIES].reverse().map((prio) => (
              <option key={prio} value={prio}>
                {prio}
              </option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="filter-categoria">Categoria</label>
          <select
            id="filter-categoria"
            className="select"
            value={filters.categoria}
            onChange={(e) =>
              onChange({
                ...filters,
                categoria: e.target.value as TicketCategory | '',
              })
            }
          >
            <option value="">Todas</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="filter-sort">Ordenar por</label>
          <select
            id="filter-sort"
            className="select"
            value={filters.sort}
            onChange={(e) =>
              onChange({ ...filters, sort: e.target.value as TicketSort })
            }
          >
            <option value="priority_desc">Prioridade (urgentes)</option>
            <option value="created_desc">Mais recentes</option>
            <option value="created_asc">Mais antigos</option>
          </select>
        </div>
      </div>

      <div className="filter-meta">
        <span>
          {hasActiveFilters
            ? `Exibindo ${totalFiltered} de ${totalOverall} chamados`
            : `${totalOverall} ${totalOverall === 1 ? 'chamado' : 'chamados'} na fila`}
        </span>

        {hasActiveFilters && (
          <div className="active-chips">
            {activeChips.map((chip) => (
              <span key={chip.label} className="filter-chip">
                {chip.label}
                <button
                  type="button"
                  aria-label={`Remover filtro ${chip.label}`}
                  onClick={chip.onRemove}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: 'inherit',
                    cursor: 'pointer',
                    padding: 0,
                    display: 'inline-flex',
                  }}
                >
                  <X size={12} />
                </button>
              </span>
            ))}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onClear}
            >
              Limpar filtros
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
