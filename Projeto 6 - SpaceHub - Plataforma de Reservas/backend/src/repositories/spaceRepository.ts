import type { DatabaseSync } from 'node:sqlite';

interface SpaceRow {
  id: number;
  host_id: number;
  host_name: string;
  title: string;
  description: string;
  location: string;
  price_per_night: number;
  amenities: string;
  image_url: string;
  created_at: string;
  updated_at: string;
}

export interface SpaceDTO {
  id: number;
  hostId: number;
  hostName: string;
  title: string;
  description: string;
  location: string;
  pricePerNight: number;
  amenities: string[];
  imageUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface SpaceSearchFilters {
  location?: string;
  amenities?: string[];
  checkIn?: string;
  checkOut?: string;
}

function mapRowToDto(row: SpaceRow): SpaceDTO {
  let amenities: string[] = [];
  try {
    const parsed = JSON.parse(row.amenities);
    if (Array.isArray(parsed)) {
      amenities = parsed.map(String);
    }
  } catch {
    amenities = [];
  }

  return {
    id: row.id,
    hostId: row.host_id,
    hostName: row.host_name,
    title: row.title,
    description: row.description,
    location: row.location,
    pricePerNight: Number(row.price_per_night),
    amenities,
    imageUrl: row.image_url,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class SpaceRepository {
  constructor(private readonly db: DatabaseSync) {}

  search(filters: SpaceSearchFilters): SpaceDTO[] {
    const conditions: string[] = ['1 = 1'];
    const params: (string | number)[] = [];

    if (filters.location) {
      conditions.push('LOWER(s.location) LIKE LOWER(?)');
      params.push(`%${filters.location}%`);
    }

    if (filters.checkIn && filters.checkOut) {
      conditions.push(`
        NOT EXISTS (
          SELECT 1
          FROM bookings b
          WHERE b.space_id = s.id
            AND b.status = 'CONFIRMED'
            AND b.check_in < ?
            AND b.check_out > ?
        )
      `);
      params.push(filters.checkOut, filters.checkIn);
    }

    const sql = `
      SELECT
        s.id,
        s.host_id,
        u.name AS host_name,
        s.title,
        s.description,
        s.location,
        s.price_per_night,
        s.amenities,
        s.image_url,
        s.created_at,
        s.updated_at
      FROM spaces s
      INNER JOIN users u ON u.id = s.host_id
      WHERE ${conditions.join(' AND ')}
      ORDER BY s.created_at DESC, s.id DESC
    `;

    const rows = this.db.prepare(sql).all(...params) as unknown as SpaceRow[];
    let spaces = rows.map(mapRowToDto);

    if (filters.amenities && filters.amenities.length > 0) {
      const required = filters.amenities.map((a) => a.trim().toLowerCase()).filter(Boolean);
      spaces = spaces.filter((space) => {
        const spaceAmenities = space.amenities.map((a) => a.trim().toLowerCase());
        return required.every((reqAmenity) => spaceAmenities.includes(reqAmenity));
      });
    }

    return spaces;
  }

  findByHostId(hostId: number): SpaceDTO[] {
    const rows = this.db
      .prepare(
        `
        SELECT
          s.id,
          s.host_id,
          u.name AS host_name,
          s.title,
          s.description,
          s.location,
          s.price_per_night,
          s.amenities,
          s.image_url,
          s.created_at,
          s.updated_at
        FROM spaces s
        INNER JOIN users u ON u.id = s.host_id
        WHERE s.host_id = ?
        ORDER BY s.created_at DESC, s.id DESC
        `,
      )
      .all(hostId) as unknown as SpaceRow[];

    return rows.map(mapRowToDto);
  }

  findById(id: number): SpaceDTO | undefined {
    const row = this.db
      .prepare(
        `
        SELECT
          s.id,
          s.host_id,
          u.name AS host_name,
          s.title,
          s.description,
          s.location,
          s.price_per_night,
          s.amenities,
          s.image_url,
          s.created_at,
          s.updated_at
        FROM spaces s
        INNER JOIN users u ON u.id = s.host_id
        WHERE s.id = ?
        LIMIT 1
        `,
      )
      .get(id) as SpaceRow | undefined;

    return row ? mapRowToDto(row) : undefined;
  }

  create(data: {
    hostId: number;
    title: string;
    description: string;
    location: string;
    pricePerNight: number;
    amenities: string[];
    imageUrl: string;
  }): SpaceDTO {
    const result = this.db
      .prepare(
        `
        INSERT INTO spaces (host_id, title, description, location, price_per_night, amenities, image_url)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        `,
      )
      .run(
        data.hostId,
        data.title,
        data.description,
        data.location,
        data.pricePerNight,
        JSON.stringify(data.amenities),
        data.imageUrl,
      );

    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Falha ao recuperar espaço recém-criado.');
    }
    return created;
  }

  update(
    id: number,
    data: {
      title: string;
      description: string;
      location: string;
      pricePerNight: number;
      amenities: string[];
      imageUrl: string;
    },
  ): SpaceDTO {
    this.db
      .prepare(
        `
        UPDATE spaces
        SET
          title = ?,
          description = ?,
          location = ?,
          price_per_night = ?,
          amenities = ?,
          image_url = ?,
          updated_at = datetime('now')
        WHERE id = ?
        `,
      )
      .run(
        data.title,
        data.description,
        data.location,
        data.pricePerNight,
        JSON.stringify(data.amenities),
        data.imageUrl,
        id,
      );

    const updated = this.findById(id);
    if (!updated) {
      throw new Error('Falha ao recuperar espaço atualizado.');
    }
    return updated;
  }

  delete(id: number): void {
    this.db.prepare('DELETE FROM spaces WHERE id = ?').run(id);
  }
}
