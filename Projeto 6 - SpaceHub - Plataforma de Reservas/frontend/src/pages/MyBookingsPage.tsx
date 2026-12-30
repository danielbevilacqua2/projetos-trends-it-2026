import { useCallback, useEffect, useState } from 'react';
import { CalendarCheck2, History, MapPin, XCircle } from 'lucide-react';
import { AlertBanner } from '../components/AlertBanner';
import { useAuth } from '../context/AuthContext';
import { api, resolveImageUrl } from '../services/api';
import type { Booking } from '../types';

export function MyBookingsPage() {
  const { token } = useAuth();
  const [active, setActive] = useState<Booking[]>([]);
  const [history, setHistory] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const today = new Date().toISOString().slice(0, 10);

  const loadBookings = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.getMyBookings(token);
      setActive(res.active);
      setHistory(res.history);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar suas reservas.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const handleCancel = async (booking: Booking) => {
    if (!token) return;
    const ok = window.confirm(
      `Cancelar a reserva em "${booking.space.title}" (${booking.checkIn} a ${booking.checkOut})?`,
    );
    if (!ok) return;

    setCancellingId(booking.id);
    setError(null);
    setSuccess(null);
    try {
      await api.cancelBooking(token, booking.id);
      setSuccess('Reserva cancelada com sucesso. As datas foram liberadas.');
      await loadBookings();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível cancelar a reserva.');
    } finally {
      setCancellingId(null);
    }
  };

  const renderBookingCard = (booking: Booking, allowCancel: boolean) => {
    const canCancel = allowCancel && booking.status === 'CONFIRMED' && booking.checkIn >= today;
    return (
      <article key={booking.id} className="booking-card">
        <img
          src={resolveImageUrl(booking.space.imageUrl)}
          alt={booking.space.title}
          className="booking-thumb"
        />

        <div className="booking-meta">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <h4>{booking.space.title}</h4>
            <span
              className={`status-badge ${
                booking.status === 'CONFIRMED' ? 'status-confirmed' : 'status-cancelled'
              }`}
            >
              {booking.status === 'CONFIRMED' ? 'Confirmada' : 'Cancelada'}
            </span>
          </div>

          <span className="space-location">
            <MapPin size={14} />
            {booking.space.location}
          </span>

          <div className="booking-dates">
            <span>
              <strong>Check-in:</strong> {booking.checkIn}
            </span>
            <span>
              <strong>Check-out:</strong> {booking.checkOut}
            </span>
            <span>
              <strong>Duração:</strong> {booking.nights} {booking.nights === 1 ? 'noite' : 'noites'}
            </span>
          </div>
        </div>

        <div className="booking-actions">
          <div className="booking-total">
            {booking.totalPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
          </div>

          {canCancel && (
            <button
              type="button"
              className="btn btn-ghost-danger btn-sm"
              disabled={cancellingId === booking.id}
              onClick={() => handleCancel(booking)}
            >
              <XCircle size={15} />
              {cancellingId === booking.id ? 'Cancelando...' : 'Cancelar Reserva'}
            </button>
          )}
        </div>
      </article>
    );
  };

  return (
    <main className="container page-section">
      <div className="section-header">
        <div>
          <h2>Minhas Reservas</h2>
          <p style={{ margin: '0.25rem 0 0', color: 'var(--text-muted)' }}>
            Acompanhe suas reservas ativas e consulte o histórico de estadias anteriores ou canceladas.
          </p>
        </div>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError(null)} />}
      {success && <AlertBanner type="success" message={success} onClose={() => setSuccess(null)} />}

      {loading ? (
        <div className="loading-box">Carregando suas reservas...</div>
      ) : (
        <>
          <section className="bookings-group" aria-label="Reservas Ativas">
            <h3>
              <CalendarCheck2 size={20} color="var(--success)" />
              Reservas Ativas ({active.length})
            </h3>

            {active.length === 0 ? (
              <div className="empty-state">
                Você não possui reservas ativas no momento. Explore o catálogo para reservar um espaço!
              </div>
            ) : (
              <div className="booking-list">
                {active.map((booking) => renderBookingCard(booking, true))}
              </div>
            )}
          </section>

          <section className="bookings-group" aria-label="Histórico de Reservas">
            <h3>
              <History size={20} color="var(--text-muted)" />
              Histórico ({history.length})
            </h3>

            {history.length === 0 ? (
              <div className="empty-state">Nenhuma reserva passada ou cancelada no histórico.</div>
            ) : (
              <div className="booking-list">
                {history.map((booking) => renderBookingCard(booking, false))}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
