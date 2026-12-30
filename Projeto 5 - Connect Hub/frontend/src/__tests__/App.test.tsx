import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('Connect Hub Frontend — Autenticação, Rotas Protegidas e CRUD', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('RF-003: exibe tela de autenticação para visitante sem token', () => {
    render(<App />);
    expect(screen.getByRole('button', { name: /entrar no connect hub/i })).toBeInTheDocument();
    expect(screen.queryByText(/minhas conexões/i)).not.toBeInTheDocument();
  });

  it('RF-002 & RF-005 (CT-018): desabilita botão durante loading e autentica para o dashboard', async () => {
    const user = userEvent.setup();
    let resolveLogin!: (value: Response) => void;

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = String(input);
      if (url.endsWith('/api/auth/login')) {
        return new Promise<Response>((resolve) => {
          resolveLogin = resolve;
        });
      }
      if (url.includes('/api/contacts')) {
        return Promise.resolve(
          jsonResponse({
            contacts: [
              {
                id: 1,
                user_id: 10,
                name: 'Mariana Rocha',
                email: 'mariana@empresa.com',
                phone: '(11) 99999-1111',
                company: 'Trends IT',
                notes: 'Contato principal',
                created_at: '2026-12-30T10:00:00.000Z',
                updated_at: '2026-12-30T10:00:00.000Z',
              },
            ],
          })
        );
      }
      return Promise.resolve(jsonResponse({}, 404));
    });

    render(<App />);

    await user.type(screen.getByLabelText(/e-mail/i), 'ana@example.com');
    await user.type(screen.getByLabelText(/senha/i), 'SenhaForte123');

    const submitBtn = screen.getByRole('button', { name: /entrar no connect hub/i });
    await user.click(submitBtn);

    // Durante a requisição, botão fica desabilitado com feedback de loading
    expect(screen.getByRole('button', { name: /autenticando/i })).toBeDisabled();

    resolveLogin(
      jsonResponse({
        token: 'jwt-valido-123',
        user: {
          id: 10,
          name: 'Ana Paula',
          email: 'ana@example.com',
          created_at: '2026-12-30T09:00:00.000Z',
        },
      })
    );

    expect(await screen.findByText(/minhas conexões/i)).toBeInTheDocument();
    expect(await screen.findByText('Mariana Rocha')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalled();
  });

  it('RF-002 & RF-005 (CT-019): exibe mensagem clara quando login falha com HTTP 401', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(
        {
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'E-mail ou senha inválidos.',
          },
        },
        401
      )
    );

    render(<App />);

    await user.type(screen.getByLabelText(/e-mail/i), 'errado@example.com');
    await user.type(screen.getByLabelText(/senha/i), 'SenhaErrada');
    await user.click(screen.getByRole('button', { name: /entrar no connect hub/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha inválidos.');
  });

  it('RF-003 (CT-019): redireciona para tela de login quando token salvo expira (HTTP 401)', async () => {
    localStorage.setItem('connect_hub_token', 'token-expirado');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(
        {
          error: {
            code: 'UNAUTHORIZED',
            message: 'Sessão expirada.',
          },
        },
        401
      )
    );

    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /entrar no connect hub/i })).toBeInTheDocument();
    });
    expect(localStorage.getItem('connect_hub_token')).toBeNull();
    expect(screen.getByText(/sua sessão expirou/i)).toBeInTheDocument();
  });

  it('RF-004: cria novo contato no dashboard autenticado e atualiza a lista', async () => {
    const user = userEvent.setup();
    localStorage.setItem('connect_hub_token', 'jwt-valido-123');

    vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = String(input);
      if (url.endsWith('/api/auth/me')) {
        return Promise.resolve(
          jsonResponse({
            user: {
              id: 10,
              name: 'Ana Paula',
              email: 'ana@example.com',
              created_at: '2026-12-30T09:00:00.000Z',
            },
          })
        );
      }
      if (url.includes('/api/contacts') && (!init?.method || init.method === 'GET')) {
        return Promise.resolve(jsonResponse({ contacts: [] }));
      }
      if (url.endsWith('/api/contacts') && init?.method === 'POST') {
        return Promise.resolve(
          jsonResponse(
            {
              contact: {
                id: 99,
                user_id: 10,
                name: 'Lucas Ferreira',
                email: 'lucas@cloud.io',
                phone: '(21) 98888-7777',
                company: 'Cloud Labs',
                notes: 'Arquiteto',
                created_at: '2026-12-30T11:00:00.000Z',
                updated_at: '2026-12-30T11:00:00.000Z',
              },
            },
            201
          )
        );
      }
      return Promise.resolve(jsonResponse({}, 404));
    });

    render(<App />);

    expect(await screen.findByText(/sua rede está vazia/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /nova conexão/i }));
    await user.type(screen.getByLabelText(/nome \*/i), 'Lucas Ferreira');
    await user.type(screen.getByLabelText(/^e-mail$/i), 'lucas@cloud.io');
    await user.click(screen.getByRole('button', { name: /adicionar conexão/i }));

    expect(await screen.findByText('Lucas Ferreira')).toBeInTheDocument();
    expect(screen.getByText(/adicionada com sucesso/i)).toBeInTheDocument();
  });
});
