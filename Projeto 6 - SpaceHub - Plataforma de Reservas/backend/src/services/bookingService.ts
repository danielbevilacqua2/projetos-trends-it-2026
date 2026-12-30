import { AppError } from '../errors/AppError.js';
import type { BookingDTO, BookingRepository } from '../repositories/bookingRepository.js';
import { calculateNights, getTodayIsoDate } from '../utils/dateUtils.js';

export interface MyBookingsResult {
  active: BookingDTO[];
  history: BookingDTO[];
}

export class BookingService {
  constructor(private readonly bookingRepository: BookingRepository) {}

  createBooking(
    guestId: number,
    input: { spaceId?: unknown; checkIn?: unknown; checkOut?: unknown },
  ): BookingDTO {
    const spaceId = Number(input.spaceId);
    const checkIn = typeof input.checkIn === 'string' ? input.checkIn.trim() : '';
    const checkOut = typeof input.checkOut === 'string' ? input.checkOut.trim() : '';

    if (!Number.isInteger(spaceId) || spaceId <= 0) {
      throw new AppError('ID do espaço inválido.', 400, 'INVALID_SPACE_ID');
    }

    const nights = calculateNights(checkIn, checkOut);
    const today = getTodayIsoDate();

    if (checkIn < today) {
      throw new AppError(
        'Não é possível realizar reservas para datas anteriores a hoje.',
        400,
        'PAST_DATE_NOT_ALLOWED',
      );
    }

    return this.bookingRepository.createAtomic({
      spaceId,
      guestId,
      checkIn,
      checkOut,
      nights,
    });
  }

  getMyBookings(guestId: number, referenceDate = getTodayIsoDate()): MyBookingsResult {
    const all = this.bookingRepository.findByGuestId(guestId);
    const active: BookingDTO[] = [];
    const history: BookingDTO[] = [];

    for (const booking of all) {
      if (booking.status === 'CONFIRMED' && booking.checkOut >= referenceDate) {
        active.push(booking);
      } else {
        history.push(booking);
      }
    }

    return { active, history };
  }

  cancelBooking(bookingId: number, guestId: number, referenceDate = getTodayIsoDate()): BookingDTO {
    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      throw new AppError('ID de reserva inválido.', 400, 'INVALID_BOOKING_ID');
    }

    const booking = this.bookingRepository.findById(bookingId);
    if (!booking) {
      throw new AppError('Reserva não encontrada.', 404, 'BOOKING_NOT_FOUND');
    }

    if (booking.guestId !== guestId) {
      throw new AppError(
        'Acesso negado: você só pode cancelar suas próprias reservas.',
        403,
        'FORBIDDEN_OWNERSHIP',
      );
    }

    if (booking.status === 'CANCELLED') {
      throw new AppError('Esta reserva já foi cancelada.', 400, 'ALREADY_CANCELLED');
    }

    if (booking.checkIn < referenceDate) {
      throw new AppError(
        'Não é possível cancelar uma reserva cuja data de check-in já passou.',
        400,
        'CANNOT_CANCEL_PAST_BOOKING',
      );
    }

    return this.bookingRepository.cancel(bookingId);
  }
}
