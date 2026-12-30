import { AppError } from '../errors/AppError.js';
import type { SpaceDTO, SpaceRepository } from '../repositories/spaceRepository.js';
import { validateUploadedImage } from '../storage/imageValidator.js';
import type { StorageService } from '../storage/storageService.js';
import { calculateNights } from '../utils/dateUtils.js';

export interface SpacePayloadInput {
  title?: unknown;
  description?: unknown;
  location?: unknown;
  pricePerNight?: unknown;
  amenities?: unknown;
}

function parseAmenities(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return Array.from(
      new Set(raw.map((item) => String(item).trim()).filter((item) => item.length > 0)),
    );
  }

  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) {
      return [];
    }
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return Array.from(
            new Set(parsed.map((item) => String(item).trim()).filter((item) => item.length > 0)),
          );
        }
      } catch {
        // Fallback to comma-separated parsing
      }
    }
    return Array.from(
      new Set(
        trimmed
          .split(',')
          .map((item) => item.trim())
          .filter((item) => item.length > 0),
      ),
    );
  }

  return [];
}

function validateSpaceFields(input: SpacePayloadInput): {
  title: string;
  description: string;
  location: string;
  pricePerNight: number;
  amenities: string[];
} {
  const title = typeof input.title === 'string' ? input.title.trim() : '';
  const description = typeof input.description === 'string' ? input.description.trim() : '';
  const location = typeof input.location === 'string' ? input.location.trim() : '';
  const pricePerNight = Number(input.pricePerNight);
  const amenities = parseAmenities(input.amenities);

  if (title.length < 3) {
    throw new AppError('O título do espaço deve ter pelo menos 3 caracteres.', 400, 'INVALID_TITLE');
  }

  if (description.length < 10) {
    throw new AppError(
      'A descrição do espaço deve ter pelo menos 10 caracteres.',
      400,
      'INVALID_DESCRIPTION',
    );
  }

  if (location.length < 2) {
    throw new AppError('Informe uma localização válida (Cidade/Bairro).', 400, 'INVALID_LOCATION');
  }

  if (!Number.isFinite(pricePerNight) || pricePerNight <= 0) {
    throw new AppError(
      'O preço por noite deve ser um número positivo maior que zero.',
      400,
      'INVALID_PRICE',
    );
  }

  return {
    title,
    description,
    location,
    pricePerNight: Math.round(pricePerNight * 100) / 100,
    amenities,
  };
}

export class SpaceService {
  constructor(
    private readonly spaceRepository: SpaceRepository,
    private readonly storageService: StorageService,
    private readonly maxUploadBytes: number,
  ) {}

  searchSpaces(query: {
    location?: string;
    amenities?: string;
    checkIn?: string;
    checkOut?: string;
  }): SpaceDTO[] {
    const location = query.location?.trim() || undefined;
    const amenities = query.amenities
      ? query.amenities
          .split(',')
          .map((a) => a.trim())
          .filter(Boolean)
      : undefined;

    const checkIn = query.checkIn?.trim() || undefined;
    const checkOut = query.checkOut?.trim() || undefined;

    if ((checkIn && !checkOut) || (!checkIn && checkOut)) {
      throw new AppError(
        'Informe ambas as datas (check-in e check-out) para filtrar por disponibilidade.',
        400,
        'INCOMPLETE_DATE_FILTER',
      );
    }

    if (checkIn && checkOut) {
      calculateNights(checkIn, checkOut);
    }

    return this.spaceRepository.search({ location, amenities, checkIn, checkOut });
  }

  getSpaceById(id: number): SpaceDTO {
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('ID de espaço inválido.', 400, 'INVALID_ID');
    }
    const space = this.spaceRepository.findById(id);
    if (!space) {
      throw new AppError('Espaço não encontrado.', 404, 'SPACE_NOT_FOUND');
    }
    return space;
  }

  listHostSpaces(hostId: number): SpaceDTO[] {
    return this.spaceRepository.findByHostId(hostId);
  }

  async createSpace(
    hostId: number,
    payload: SpacePayloadInput,
    file: Express.Multer.File | undefined,
  ): Promise<SpaceDTO> {
    const fields = validateSpaceFields(payload);
    const validatedImage = validateUploadedImage(file, this.maxUploadBytes);
    const imageUrl = await this.storageService.saveImage(validatedImage);

    return this.spaceRepository.create({
      hostId,
      ...fields,
      imageUrl,
    });
  }

  async updateSpace(
    spaceId: number,
    hostId: number,
    payload: SpacePayloadInput,
    file: Express.Multer.File | undefined,
  ): Promise<SpaceDTO> {
    const existing = this.getSpaceById(spaceId);
    if (existing.hostId !== hostId) {
      throw new AppError(
        'Acesso negado: você só pode editar espaços cadastrados por você.',
        403,
        'FORBIDDEN_OWNERSHIP',
      );
    }

    const fields = validateSpaceFields({
      title: payload.title ?? existing.title,
      description: payload.description ?? existing.description,
      location: payload.location ?? existing.location,
      pricePerNight: payload.pricePerNight ?? existing.pricePerNight,
      amenities: payload.amenities !== undefined ? payload.amenities : existing.amenities,
    });

    let imageUrl = existing.imageUrl;
    if (file) {
      const validatedImage = validateUploadedImage(file, this.maxUploadBytes);
      imageUrl = await this.storageService.saveImage(validatedImage);
      await this.storageService.deleteImage(existing.imageUrl);
    }

    return this.spaceRepository.update(spaceId, {
      ...fields,
      imageUrl,
    });
  }

  async deleteSpace(spaceId: number, hostId: number): Promise<void> {
    const existing = this.getSpaceById(spaceId);
    if (existing.hostId !== hostId) {
      throw new AppError(
        'Acesso negado: você só pode excluir espaços cadastrados por você.',
        403,
        'FORBIDDEN_OWNERSHIP',
      );
    }

    this.spaceRepository.delete(spaceId);
    await this.storageService.deleteImage(existing.imageUrl);
  }
}
