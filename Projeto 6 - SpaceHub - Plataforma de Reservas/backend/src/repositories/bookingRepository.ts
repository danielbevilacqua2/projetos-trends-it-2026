import type { DatabaseSync } from 'node:sqlite';
import { AppError } from '../errors/AppError.js';

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

interface BookingJoinRow {
  id: number;
  space_id: number;
  guest_id: number;
  check_in: string;
  check_out: string;
  nights: number;
  total_price: number;
  status: BookingStatus;
  created_at: string;
  cancelled_at: string | null;
  space_title: string;
  space_location: string;
  space_image_url: string;
  space_price_per_night: number;
}

export interface BookingDTO {
  id: number;
  spaceId: number;
  guestId: number;
  checkIn: string;
  checkOut: string;
  nights: number;
  totalPrice: number;
  status: BookingStatus;
  createdAt: string;
  cancelledAt: string | null;
  space: {
    id: number;
    title: string;
    location: string;
    imageUrl: string;
    pricePerNight: number;
  };
}

function mapBookingRow(row: BookingJoinRow): BookingDTO {
  return {
    id: row.id,
    spaceId: row.space_id,
    guestId: row.guest_id,
    checkIn: row.check_in,
    checkOut: row.check_out,
    nights: row.nights,
    totalPrice: Number(row.total_price),
    status: row.status,
    createdAt: row.created_at,
    cancelledAt: row.cancelled_at,
    space: {
      id: row.space_id,
      title: row.space_title,
      location: row.space_location,
      imageUrl: row.space_image_url,
      pricePerNight: Number(row.space_price_per_night),
    },
  };
}

export class BookingRepository {
  constructor(private readonly db: DatabaseSync) {}

  findById(id: number): BookingDTO | undefined {
    const row = this.db
      .prepare(
        `
        SELECT
          b.id,
          b.space_id,
          b.guest_id,
          b.check_in,
          b.check_out,
          b.nights,
          b.total_price,
          b.status,
          b.created_at,
          b.cancelled_at,
          s.title AS space_title,
          s.location AS space_location,
          s.image_url AS space_image_url,
          s.price_per_night AS space_price_per_night
        FROM bookings b
        INNER JOIN spaces s ON s.id = b.space_id
        WHERE b.id = ?
        LIMIT 1
        `,
      )
      .get(id) as BookingJoinRow | undefined;

    return row ? mapBookingRow(row) : undefined;
  }

  findByGuestId(guestId: number): BookingDTO[] {
    const rows = this.db
      .prepare(
        `
        SELECT
          b.id,
          b.space_id,
          b.guest_id,
          b.check_in,
          b.check_out,
          b.nights,
          b.total_price,
          b.status,
          b.created_at,
          b.cancelled_at,
          s.title AS space_title,
          s.location AS space_location,
          s.image_url AS space_image_url,
          s.price_per_night AS space_price_per_night
        FROM bookings b
        INNER JOIN spaces s ON s.id = b.space_id
        WHERE b.guest_id = ?
        ORDER BY b.check_in DESC, b.id DESC
        `,
      )
      .all(guestId) as unknown as BookingJoinRow[];

    return rows.map(mapBookingRow);
  }

  findConfirmedRangesBySpaceId(spaceId: number): Array<{ checkIn: string; checkOut: string }> {
    const rows = this.db
      .prepare(
        `
        SELECT check_in, check_out
        FROM bookings
        WHERE space_id = ? AND status = 'CONFIRMED'
        ORDER BY check_in ASC
        `,
      )
      .all(spaceId) as unknown as Array<{ check_in: string; check_out: string }>;

    return rows.map((r) => ({ checkIn: r.check_in, checkOut: r.check_out }));
  }

  createAtomic(data: {
    spaceId: number;
    guestId: number;
    checkIn: string;
    checkOut: string;
    nights: number;
  }): BookingDTO {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const space = this.db
        .prepare('SELECT id, host_id, price_per_night FROM spaces WHERE id = ? LIMIT 1')
        .get(data.spaceId) as { id: number; host_id: number; price_per_night: number } | undefined;

      if (!space) {
        throw new AppError('Espaço não encontrado.', 404, 'SPACE_NOT_FOUND');
      }

      if (space.host_id === data.guestId) {
        throw new AppError(
          'O anfitrião não pode reservar o próprio espaço.',
          400,
          'SELF_BOOKING_NOT_ALLOWED',
        );
      }

      const conflict = this.db
        .prepare(
          `
          SELECT id
          FROM bookings
          WHERE space_id = ?
            AND status = 'CONFIRMED'
            AND check_in < ?
            AND check_out > ?
          LIMIT 1
          `,
        )
        .get(data.spaceId, data.checkOut, data.checkIn) as { id: number } | undefined;

      if (conflict) {
        throw new AppError(
          'Este espaço já possui uma reserva confirmada no período selecionado.',
          409,
          'BOOKING_CONFLICT',
        );
      }

      const totalPrice = Math.round(data.nights * Number(space.price_per_night) * 100) / 100;

      const insertResult = this.db
        .prepare(
          `
          INSERT INTO bookings (space_id, guest_id, check_in, check_out, nights, total_price, status)
          VALUES (?, ?, ?, ?, ?, ?, 'CONFIRMED')
          `,
        )
        .run(
          data.spaceId,
          data.guestId,
          data.checkIn,
          data.checkOut,
          data.nights,
          totalPrice,
        );

      this.db.exec('COMMIT');

      const created = this.findById(Number(insertResult.lastInsertRowid));
      if (!created) {
        throw new Error('Falha ao recuperar reserva recém-criada.');
      }
      return created;
    } catch (error) {
      try {
        this.db.exec('ROLLBACK');
      } catch {
        // Transaction may already be rolled back
      }
      throw error;
    }
  }

  cancel(id: number): BookingDTO {
    this.db
      .prepare(
        `
        UPDATE bookings
        SET status = 'CANCELLED', cancelled_at = datetime('now')
        WHERE id = ?
        `,
      )
      .run(id);

    const updated = this.findById(id);
    if (!updated) {
      throw new Error('Falha ao recuperar reserva cancelada.');
    }
    return updated;
  }
}
