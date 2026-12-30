import { AppError } from '../errors/AppError.js';

export const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export interface ValidatedImage {
  buffer: Buffer;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  extension: 'jpg' | 'png' | 'webp';
}

function detectImageTypeFromMagicBytes(buffer: Buffer): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (buffer.length < 12) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WEBP: RIFF....WEBP
  const riff = buffer.subarray(0, 4).toString('ascii');
  const webp = buffer.subarray(8, 12).toString('ascii');
  if (riff === 'RIFF' && webp === 'WEBP') {
    return 'image/webp';
  }

  return null;
}

export function validateUploadedImage(
  file: { buffer: Buffer; mimetype: string; size: number } | undefined,
  maxBytes: number,
): ValidatedImage {
  if (!file || !file.buffer || file.buffer.length === 0) {
    throw new AppError('É obrigatório enviar pelo menos 1 foto do espaço (JPG, PNG ou WEBP).', 400, 'IMAGE_REQUIRED');
  }

  if (file.size > maxBytes || file.buffer.length > maxBytes) {
    const maxMb = (maxBytes / (1024 * 1024)).toFixed(0);
    throw new AppError(`A imagem excede o limite máximo permitido de ${maxMb}MB.`, 413, 'FILE_TOO_LARGE');
  }

  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
    throw new AppError(
      'Formato de imagem não permitido. Envie apenas JPG, PNG ou WEBP.',
      400,
      'INVALID_IMAGE_FORMAT',
    );
  }

  const detectedMime = detectImageTypeFromMagicBytes(file.buffer);
  if (!detectedMime || detectedMime !== file.mimetype) {
    throw new AppError(
      'Conteúdo do arquivo inválido ou corrompido. Envie uma imagem JPG, PNG ou WEBP legítima.',
      400,
      'INVALID_IMAGE_SIGNATURE',
    );
  }

  const extensionMap: Record<ValidatedImage['mimeType'], ValidatedImage['extension']> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  };

  return {
    buffer: file.buffer,
    mimeType: detectedMime,
    extension: extensionMap[detectedMime],
  };
}
