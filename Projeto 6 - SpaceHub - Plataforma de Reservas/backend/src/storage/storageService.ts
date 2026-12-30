import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { ValidatedImage } from './imageValidator.js';

export interface StorageService {
  saveImage(image: ValidatedImage): Promise<string>;
  deleteImage(imageUrl: string): Promise<void>;
}

export class LocalDiskStorageService implements StorageService {
  constructor(private readonly uploadDir: string) {}

  async saveImage(image: ValidatedImage): Promise<string> {
    await fs.mkdir(this.uploadDir, { recursive: true });
    const filename = `${crypto.randomUUID()}.${image.extension}`;
    const fullPath = path.join(this.uploadDir, filename);
    await fs.writeFile(fullPath, image.buffer);
    return `/uploads/${filename}`;
  }

  async deleteImage(imageUrl: string): Promise<void> {
    if (!imageUrl.startsWith('/uploads/')) {
      return;
    }
    const filename = path.basename(imageUrl);
    const fullPath = path.join(this.uploadDir, filename);
    try {
      await fs.unlink(fullPath);
    } catch {
      // Ignore if already deleted
    }
  }
}

export class CloudPlaceholderStorageService implements StorageService {
  constructor(private readonly driver: 'cloudinary' | 's3') {}

  async saveImage(_image: ValidatedImage): Promise<string> {
    throw new Error(
      `Storage driver "${this.driver}" configurado, mas credenciais/SDK de nuvem não foram inicializados neste ambiente.`,
    );
  }

  async deleteImage(_imageUrl: string): Promise<void> {
    // No-op placeholder
  }
}

export function createStorageService(driver: 'local' | 'cloudinary' | 's3', uploadDir: string): StorageService {
  if (driver === 'local') {
    return new LocalDiskStorageService(uploadDir);
  }
  return new CloudPlaceholderStorageService(driver);
}
