import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Calendar, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, resolveImageUrl } from '../services/api';
import type { BookedRange, Space } from '../types';
import { AlertBanner } from './AlertBanner';

interface BookingModalProps {
  space: Space;
  initialCheckIn?: string;
  initialCheckOut?: string;
  onClose: () => void;
  onBooked: () => void;
  onRequireAuth: () => void;
}

function calcNights(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 0;
  const start = Date.parse(`${checkIn}T00:00:00Z`);
  const end = Date.parse(`${checkOut}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end)) return 0;
  return Math.round((end - start) / (24 * 60 * 60 * 1000));
}

export function BookingModal({
  space,
  initialCheckIn = '',
  initialCheckOut = '',
  onClose,
  onBooked,
  onRequireAuth,
}: BookingModalProps) {
  const { user, token } = useAuth();
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [bookedRanges, setBookedRanges] = useState<BookedRange[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    let active = true;
    api
      .getSpaceDetails(space.id)
      .then((res) => {
        if (active) setBookedRanges(res.bookedRanges);
      })
      .catch(() => {
        // Non-blocking: server still validates atomically
      });
    return () => {
      active = false;
    };
  }, [space.id]);

  const nights = useMemo(() => calcNights(checkIn, checkOut), [checkIn, checkOut]);
  const totalPrice = nights > 0 ? nights * space.pricePerNight : 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !user) {
      onRequireAuth();
      return;
    }

    if (nights <= 0) {
      setError('A data de check-out deve ser posterior à data de check-in.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await api.createBooking(token, { spaceId: space.id, checkIn, checkOut });
      onBooked();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível concluir a reserva.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Reservar espaço">
      <div className="modal">
        <div className="modal-header">
          <h3>Reservar Espaço</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'center', marginBottom: '1rem' }}>
          <img
            src={resolveImageUrl(space.imageUrl)}
            alt={space.title}
            style={{ width: 88, height: 68, objectFit: 'cover', borderRadius: 8 }}
          />
          <div>
            <div style={{ fontWeight: 700 }}>{space.title}</div>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>{space.location}</div>
            <div style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--primary)' }}>
              {space.pricePerNight.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} / noite
            </div>
          </div>
        </div>

        {bookedRanges.length > 0 && (
          <div className="booked-ranges-box" style={{ marginBottom: '1rem' }}>
            <strong style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.25rem' }}>
              <Calendar size={14} /> Períodos já reservados:
            </strong>
            <div>
              {bookedRanges.map((r, i) => (
                <span key={`${r.checkIn}-${r.checkOut}`}>
                  {r.checkIn} até {r.checkOut}
                  {i < bookedRanges.length - 1 ? ' • ' : ''}
                </span>
              ))}
            </div>
          </div>
        )}

        {error && <AlertBanner type="error" message={error} onClose={() => setError(null)} />}

        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="field">
              <label htmlFor="booking-checkin">Check-in</label>
              <input
                id="booking-checkin"
                type="date"
                required
                min={today}
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="booking-checkout">Check-out</label>
              <input
                id="booking-checkout"
                type="date"
                required
                min={checkIn || today}
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
              />
            </div>
          </div>

          {nights > 0 && (
            <div className="summary-box">
              <div className="summary-row">
                <span>
                  {space.pricePerNight.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}{' '}
                  × {nights} {nights === 1 ? 'noite' : 'noites'}
                </span>
                <span>
                  {totalPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </span>
              </div>
              <div className="summary-row total">
                <span>Total estimado</span>
                <span>
                  {totalPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </span>
              </div>
            </div>
          )}

          {!user ? (
            <button type="button" className="btn btn-primary" onClick={onRequireAuth}>
              Faça login para confirmar a reserva
            </button>
          ) : (
            <button type="submit" className="btn btn-primary" disabled={loading || nights <= 0}>
              {loading ? 'Validando disponibilidade...' : 'Confirmar Reserva'}
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
