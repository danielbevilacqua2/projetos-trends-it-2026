import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';

const MOCK_SPACE = {
  id: 1,
  hostId: 10,
  hostName: 'Clara Host',
  title: 'Coworking Paulista Prime',
  description: 'Espaço completo com internet dedicada e salas de reunião.',
  location: 'São Paulo - Paulista',
  pricePerNight: 250,
  amenities: ['Wi-Fi', 'Ar-condicionado', 'Sala de Reunião'],
  imageUrl: '/uploads/sample.png',
  createdAt: '2026-12-30T10:00:00Z',
  updatedAt: '2026-12-30T10:00:00Z',
};

describe('SpaceHub Frontend Tests', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    sessionStorage.clear();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders catalog spaces from backend API and supports dynamic location/date search', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ spaces: [MOCK_SPACE] }),
    });

    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText('Coworking Paulista Prime')).toBeInTheDocument();
    expect(screen.getByText('São Paulo - Paulista')).toBeInTheDocument();

    const locationInput = screen.getByLabelText(/Localização/i);
    await user.type(locationInput, 'Paulista');
    await user.click(screen.getByRole('button', { name: /Buscar/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenLastCalledWith(
        expect.stringContaining('/api/spaces?location=Paulista'),
        expect.any(Object),
      );
    });
  });

  it('allows registering as HOST and unlocks Painel do Anfitrião', async () => {
    fetchMock.mockImplementation(async (url: string) => {
      if (url.includes('/api/auth/register')) {
        return {
          ok: true,
          json: async () => ({
            token: 'fake-jwt-token',
            user: { id: 10, name: 'Ana Anfitriã', email: 'ana@spacehub.com', role: 'HOST' },
          }),
        };
      }
      if (url.includes('/api/auth/me')) {
        return {
          ok: true,
          json: async () => ({
            user: { id: 10, name: 'Ana Anfitriã', email: 'ana@spacehub.com', role: 'HOST' },
          }),
        };
      }
      return {
        ok: true,
        json: async () => ({ spaces: [] }),
      };
    });

    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Entrar \/ Cadastrar/i }));
    await user.click(screen.getByRole('button', { name: /Criar conta/i }));
    await user.type(screen.getByLabelText(/Nome completo/i), 'Ana Anfitriã');
    await user.click(screen.getByRole('button', { name: /Anfitrião \(HOST\)/i }));
    await user.type(screen.getByLabelText(/E-mail/i), 'ana@spacehub.com');
    await user.type(screen.getByLabelText(/Senha/i), 'SenhaForte123');
    await user.click(screen.getByRole('button', { name: /Concluir cadastro/i }));

    expect(await screen.findByRole('button', { name: /Painel do Anfitrião/i })).toBeInTheDocument();
    expect(screen.getByText('Anfitrião')).toBeInTheDocument();
  });

  it('displays active and history bookings separately in Minhas Reservas', async () => {
    sessionStorage.setItem('spacehub_auth_token', 'guest-jwt-token');

    fetchMock.mockImplementation(async (url: string) => {
      if (url.includes('/api/auth/me')) {
        return {
          ok: true,
          json: async () => ({
            user: { id: 20, name: 'Bruno Hóspede', email: 'bruno@spacehub.com', role: 'GUEST' },
          }),
        };
      }
      if (url.includes('/api/bookings/me')) {
        return {
          ok: true,
          json: async () => ({
            active: [
              {
                id: 101,
                spaceId: 1,
                guestId: 20,
                checkIn: '2027-07-10',
                checkOut: '2027-07-13',
                nights: 3,
                totalPrice: 750,
                status: 'CONFIRMED',
                createdAt: '2026-12-30T10:00:00Z',
                cancelledAt: null,
                space: {
                  id: 1,
                  title: 'Coworking Paulista Prime',
                  location: 'São Paulo - Paulista',
                  imageUrl: '/uploads/sample.png',
                  pricePerNight: 250,
                },
              },
            ],
            history: [
              {
                id: 99,
                spaceId: 2,
                guestId: 20,
                checkIn: '2026-01-10',
                checkOut: '2026-01-12',
                nights: 2,
                totalPrice: 400,
                status: 'CANCELLED',
                createdAt: '2026-01-01T10:00:00Z',
                cancelledAt: '2026-01-02T10:00:00Z',
                space: {
                  id: 2,
                  title: 'Sala Executiva Pinheiros',
                  location: 'São Paulo - Pinheiros',
                  imageUrl: '/uploads/old.png',
                  pricePerNight: 200,
                },
              },
            ],
          }),
        };
      }
      return {
        ok: true,
        json: async () => ({ spaces: [MOCK_SPACE] }),
      };
    });

    const user = userEvent.setup();
    render(<App />);

    const bookingsNav = await screen.findByRole('button', { name: /Minhas Reservas/i });
    await user.click(bookingsNav);

    expect(await screen.findByText(/Reservas Ativas \(1\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Histórico \(1\)/i)).toBeInTheDocument();
    expect(screen.getByText('Coworking Paulista Prime')).toBeInTheDocument();
    expect(screen.getByText('Sala Executiva Pinheiros')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Cancelar Reserva/i })).toBeInTheDocument();
  });
});
