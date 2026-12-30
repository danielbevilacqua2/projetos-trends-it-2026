import { CheckCircle2, Clock, Inbox, PlayCircle } from 'lucide-react';
import type { TicketStatus, TicketSummary } from '../types/ticket';

interface SummaryBarProps {
  summary: TicketSummary;
  activeStatus: TicketStatus | '';
  onSelectStatus: (status: TicketStatus | '') => void;
}

export function SummaryBar({
  summary,
  activeStatus,
  onSelectStatus,
}: SummaryBarProps) {
  const items: Array<{
    key: TicketStatus | '';
    label: string;
    value: number;
    icon: React.ReactNode;
    testId: string;
  }> = [
    {
      key: '',
      label: 'Total de Chamados',
      value: summary.total,
      icon: <Inbox size={16} aria-hidden="true" />,
      testId: 'summary-total',
    },
    {
      key: 'Pendente',
      label: 'Pendentes',
      value: summary.pendente,
      icon: <Clock size={16} aria-hidden="true" />,
      testId: 'summary-pendente',
    },
    {
      key: 'Em Andamento',
      label: 'Em Andamento',
      value: summary.emAndamento,
      icon: <PlayCircle size={16} aria-hidden="true" />,
      testId: 'summary-andamento',
    },
    {
      key: 'Concluído',
      label: 'Concluídos',
      value: summary.concluido,
      icon: <CheckCircle2 size={16} aria-hidden="true" />,
      testId: 'summary-concluido',
    },
  ];

  return (
    <section className="summary-grid" aria-label="Resumo operacional">
      {items.map((item) => {
        const isActive = activeStatus === item.key && item.key !== '';
        return (
          <button
            key={item.label}
            type="button"
            className={`summary-card${isActive ? ' active' : ''}`}
            aria-pressed={isActive}
            data-testid={item.testId}
            onClick={() =>
              onSelectStatus(activeStatus === item.key ? '' : item.key)
            }
          >
            <span className="summary-label">
              {item.label}
              {item.icon}
            </span>
            <span className="summary-value">{item.value}</span>
          </button>
        );
      })}
    </section>
  );
}
