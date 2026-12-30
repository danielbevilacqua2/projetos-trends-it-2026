import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { ticketApi } from './services/api';
import type { Ticket, TicketFilters, TicketSummary } from './types/ticket';

vi.mock('./services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./services/api')>();
  return {
    ...actual,
    ticketApi: {
      list: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateStatus: vi.fn(),
      remove: vi.fn(),
    },
  };
});

const mockedApi = vi.mocked(ticketApi);

function computeSummary(items: Ticket[]): TicketSummary {
  return {
    total: items.length,
    pendente: items.filter((t) => t.status === 'Pendente').length,
    emAndamento: items.filter((t) => t.status === 'Em Andamento').length,
    concluido: items.filter((t) => t.status === 'Concluído').length,
  };
}

function makeInMemoryStore(initial: Ticket[]) {
  let store = [...initial];
  let nextId = Math.max(0, ...initial.map((t) => t.id)) + 1;

  mockedApi.list.mockImplementation(async (filters: TicketFilters) => {
    const filtered = store.filter((t) => {
      if (filters.status && t.status !== filters.status) return false;
      if (filters.prioridade && t.prioridade !== filters.prioridade) return false;
      if (filters.categoria && t.categoria !== filters.categoria) return false;
      if (filters.q.trim()) {
        const needle = filters.q.trim().toLowerCase();
        const hay = `${t.titulo} ${t.solicitante} ${t.descricao}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
    return {
      tickets: filtered,
      totalFiltered: filtered.length,
      summary: computeSummary(store),
    };
  });

  mockedApi.create.mockImplementation(async (payload) => {
    const now = '2026-02-01T12:00:00.000Z';
    const created: Ticket = {
      id: nextId++,
      ...payload,
      status: 'Pendente',
      created_at: now,
      updated_at: now,
    };
    store = [created, ...store];
    return { ticket: created, summary: computeSummary(store) };
  });

  mockedApi.updateStatus.mockImplementation(async (id, status) => {
    store = store.map((t) =>
      t.id === id ? { ...t, status, updated_at: '2026-02-01T13:00:00.000Z' } : t
    );
    const updated = store.find((t) => t.id === id)!;
    return { ticket: updated, summary: computeSummary(store) };
  });

  mockedApi.remove.mockImplementation(async (id) => {
    store = store.filter((t) => t.id !== id);
    return { deletedId: id, summary: computeSummary(store) };
  });
}

describe('Easy Desk UI (RF-001..RF-005, RI-001..RI-005)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('CT-001 / CT-002 / RI-001: bloqueia cadastro com espaços em branco e cadastra chamado válido atualizando lista e contadores', async () => {
    makeInMemoryStore([]);
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText('Nenhum chamado registrado ainda');

    await user.click(screen.getAllByRole('button', { name: /Novo Chamado/i })[0]);
    const dialog = screen.getByRole('dialog');

    // Tentativa inválida (apenas espaços)
    await user.type(within(dialog).getByLabelText(/Nome do Solicitante/i), '   ');
    await user.type(within(dialog).getByLabelText(/Título/i), '  ');
    await user.type(within(dialog).getByLabelText(/Descrição do Problema/i), '    ');
    await user.click(within(dialog).getByRole('button', { name: /Cadastrar chamado/i }));

    expect(mockedApi.create).not.toHaveBeenCalled();
    expect(
      within(dialog).getByText(/Informe o nome do solicitante/i)
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(/Informe um título para o chamado/i)
    ).toBeInTheDocument();
    expect(within(dialog).getByText(/Descreva o problema/i)).toBeInTheDocument();

    // Preenchimento válido
    await user.clear(within(dialog).getByLabelText(/Nome do Solicitante/i));
    await user.type(within(dialog).getByLabelText(/Nome do Solicitante/i), 'Rafael Costa');
    await user.clear(within(dialog).getByLabelText(/Título/i));
    await user.type(within(dialog).getByLabelText(/Título/i), 'Wi-Fi instável sala 4');
    await user.clear(within(dialog).getByLabelText(/Descrição do Problema/i));
    await user.type(
      within(dialog).getByLabelText(/Descrição do Problema/i),
      'Quedas frequentes durante reuniões.'
    );
    await user.selectOptions(within(dialog).getByLabelText(/Categoria/i), 'Rede');
    await user.selectOptions(within(dialog).getByLabelText(/Prioridade/i), 'Alta');

    await user.click(within(dialog).getByRole('button', { name: /Cadastrar chamado/i }));

    await screen.findByText('Wi-Fi instável sala 4');
    expect(mockedApi.create).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('summary-total')).toHaveTextContent('1');
    expect(screen.getByTestId('summary-pendente')).toHaveTextContent('1');
  });

  it('CT-005 / RI-003 / RI-005: transição de status atualiza badge e contadores; chamado Concluído desabilita Editar', async () => {
    makeInMemoryStore([
      {
        id: 1,
        solicitante: 'Juliana',
        titulo: 'Erro na folha de ponto',
        descricao: 'Sistema trava ao gerar relatório mensal.',
        categoria: 'Software',
        prioridade: 'Crítica',
        status: 'Pendente',
        created_at: '2026-02-01T10:00:00.000Z',
        updated_at: '2026-02-01T10:00:00.000Z',
      },
    ]);

    const user = userEvent.setup();
    render(<App />);

    const card = await screen.findByTestId('ticket-card-1');
    expect(screen.getByTestId('summary-pendente')).toHaveTextContent('1');
    expect(screen.getByTestId('summary-concluido')).toHaveTextContent('0');

    // Concluir diretamente
    await user.click(within(card).getByRole('button', { name: /Concluir/i }));

    await waitFor(() => {
      expect(screen.getByTestId('summary-pendente')).toHaveTextContent('0');
      expect(screen.getByTestId('summary-concluido')).toHaveTextContent('1');
    });

    const editBtn = within(card).getByRole('button', { name: /Editar/i });
    expect(editBtn).toBeDisabled();
    expect(editBtn).toHaveAttribute('title', 'Reabra o chamado para editar');

    // Reabrir reabilita edição
    await user.click(within(card).getByRole('button', { name: /Reabrir/i }));
    await waitFor(() => {
      expect(within(card).getByRole('button', { name: /Editar/i })).toBeEnabled();
      expect(screen.getByTestId('summary-pendente')).toHaveTextContent('1');
    });
  });

  it('CT-016 / RI-002: mudar status com filtro de status ativo exibe aviso claro e ação Mostrar todos', async () => {
    makeInMemoryStore([
      {
        id: 10,
        solicitante: 'Pedro',
        titulo: 'Cabo de rede partido',
        descricao: 'Sem link na mesa 8.',
        categoria: 'Rede',
        prioridade: 'Alta',
        status: 'Pendente',
        created_at: '2026-02-01T10:00:00.000Z',
        updated_at: '2026-02-01T10:00:00.000Z',
      },
    ]);

    const user = userEvent.setup();
    render(<App />);
    await screen.findByTestId('ticket-card-10');

    // Ativa filtro Status = Pendente
    await user.selectOptions(screen.getByLabelText('Status'), 'Pendente');
    await screen.findByTestId('ticket-card-10');

    // Move para Em Andamento -> fica oculto pelo filtro ativo
    await user.click(screen.getByRole('button', { name: /Iniciar/i }));

    await screen.findByText(/ocultado pelo filtro ativo/i);
    const showAllBtn = screen.getByRole('button', { name: /Mostrar todos/i });
    await user.click(showAllBtn);

    await screen.findByTestId('ticket-card-10');
  });

  it('CT-010 / RI-004: clique único em Excluir apenas abre confirmação; cancelar preserva e confirmar exclui', async () => {
    makeInMemoryStore([
      {
        id: 7,
        solicitante: 'Marcos',
        titulo: 'Fonte queimada',
        descricao: 'Desktop da recepção não liga.',
        categoria: 'Hardware',
        prioridade: 'Média',
        status: 'Pendente',
        created_at: '2026-02-01T10:00:00.000Z',
        updated_at: '2026-02-01T10:00:00.000Z',
      },
    ]);

    const user = userEvent.setup();
    render(<App />);
    await screen.findByTestId('ticket-card-7');

    // Primeiro clique abre diálogo e NÃO chama DELETE
    await user.click(screen.getByRole('button', { name: /Excluir chamado #7/i }));
    expect(mockedApi.remove).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Cancelar mantém o chamado
    await user.click(screen.getByRole('button', { name: /Cancelar/i }));
    expect(mockedApi.remove).not.toHaveBeenCalled();
    expect(screen.getByTestId('ticket-card-7')).toBeInTheDocument();

    // Abrir novamente e confirmar exclusão
    await user.click(screen.getByRole('button', { name: /Excluir chamado #7/i }));
    await user.click(screen.getByRole('button', { name: /Confirmar exclusão/i }));

    await waitFor(() => {
      expect(mockedApi.remove).toHaveBeenCalledWith(7);
      expect(screen.queryByTestId('ticket-card-7')).not.toBeInTheDocument();
      expect(screen.getByTestId('summary-total')).toHaveTextContent('0');
    });
  });
});
