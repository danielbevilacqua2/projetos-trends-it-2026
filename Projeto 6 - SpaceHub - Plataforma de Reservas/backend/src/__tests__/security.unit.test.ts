import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../services/passwordService.js';
import { TokenService } from '../services/tokenService.js';
import { validateUploadedImage } from '../storage/imageValidator.js';
import { calculateNights, isValidIsoDate } from '../utils/dateUtils.js';

const VALID_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const VALID_JPEG = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
]);
const VALID_WEBP = Buffer.from([
  0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
]);

describe('Security & Validation Unit Tests', () => {
  describe('passwordService (scrypt)', () => {
    it('hashes passwords with unique salts and verifies correctly', async () => {
      const hash1 = await hashPassword('SenhaForte123!');
      const hash2 = await hashPassword('SenhaForte123!');

      expect(hash1).not.toBe('SenhaForte123!');
      expect(hash1).not.toBe(hash2);
      expect(await verifyPassword('SenhaForte123!', hash1)).toBe(true);
      expect(await verifyPassword('SenhaErrada999', hash1)).toBe(false);
    });
  });

  describe('TokenService (JWT)', () => {
    const tokenService = new TokenService('unit-test-secret-key-1234567890', '1h');

    it('signs and verifies payload with userId and role', () => {
      const token = tokenService.sign({
        userId: 42,
        email: 'host@spacehub.com',
        role: 'HOST',
        name: 'Ana Host',
      });

      const decoded = tokenService.verify(token);
      expect(decoded).toEqual({
        userId: 42,
        email: 'host@spacehub.com',
        role: 'HOST',
        name: 'Ana Host',
      });
    });

    it('rejects tampered tokens', () => {
      const token = tokenService.sign({
        userId: 1,
        email: 'guest@spacehub.com',
        role: 'GUEST',
        name: 'Bruno',
      });
      expect(() => tokenService.verify(`${token}tampered`)).toThrow();
    });
  });

  describe('imageValidator (RNF-003 & RI-005)', () => {
    const maxBytes = 2 * 1024 * 1024;

    it('accepts valid PNG, JPEG and WEBP buffers', () => {
      expect(
        validateUploadedImage({ buffer: VALID_PNG, mimetype: 'image/png', size: VALID_PNG.length }, maxBytes)
          .extension,
      ).toBe('png');
      expect(
        validateUploadedImage(
          { buffer: VALID_JPEG, mimetype: 'image/jpeg', size: VALID_JPEG.length },
          maxBytes,
        ).extension,
      ).toBe('jpg');
      expect(
        validateUploadedImage(
          { buffer: VALID_WEBP, mimetype: 'image/webp', size: VALID_WEBP.length },
          maxBytes,
        ).extension,
      ).toBe('webp');
    });

    it('rejects executable or text file disguised as image/jpeg', () => {
      const fakeExe = Buffer.from('MZ\x90\x00\x03\x00\x00\x00#!/bin/sh echo pwned');
      expect(() =>
        validateUploadedImage({ buffer: fakeExe, mimetype: 'image/jpeg', size: fakeExe.length }, maxBytes),
      ).toThrow(/Conteúdo do arquivo inválido/);
    });

    it('rejects disallowed MIME types and oversized payloads', () => {
      expect(() =>
        validateUploadedImage(
          { buffer: Buffer.from('<script>alert(1)</script>'), mimetype: 'text/html', size: 25 },
          maxBytes,
        ),
      ).toThrow(/Formato de imagem não permitido/);

      expect(() =>
        validateUploadedImage(
          { buffer: VALID_PNG, mimetype: 'image/png', size: maxBytes + 1 },
          maxBytes,
        ),
      ).toThrow(/excede o limite máximo/);
    });
  });

  describe('dateUtils', () => {
    it('validates ISO calendar dates and calculates nights accurately', () => {
      expect(isValidIsoDate('2027-05-10')).toBe(true);
      expect(isValidIsoDate('2027-02-30')).toBe(false);
      expect(isValidIsoDate('10/05/2027')).toBe(false);

      expect(calculateNights('2027-05-10', '2027-05-13')).toBe(3);
      expect(() => calculateNights('2027-05-12', '2027-05-12')).toThrow();
      expect(() => calculateNights('2027-05-15', '2027-05-12')).toThrow();
    });
  });
});
