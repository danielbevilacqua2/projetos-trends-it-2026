import { AppError } from '../errors/AppError.js';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_REGEX.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function parseIsoDateUtcMs(value: string): number {
  if (!isValidIsoDate(value)) {
    throw new AppError(`Data inválida: "${value}". Use o formato YYYY-MM-DD.`, 400, 'INVALID_DATE');
  }
  const [year, month, day] = value.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

export function calculateNights(checkIn: string, checkOut: string): number {
  const startMs = parseIsoDateUtcMs(checkIn);
  const endMs = parseIsoDateUtcMs(checkOut);
  const diffDays = Math.round((endMs - startMs) / (24 * 60 * 60 * 1000));

  if (diffDays <= 0) {
    throw new AppError(
      'A data de check-out deve ser posterior à data de check-in.',
      400,
      'INVALID_DATE_RANGE',
    );
  }

  return diffDays;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
