const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

const percentFormatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 2,
});

function normalizeNumber(value) {
  const numericValue = Number(value ?? 0);
  if (!Number.isFinite(numericValue) || Object.is(numericValue, -0) || numericValue === 0) {
    return 0;
  }
  return numericValue;
}

export function formatCurrencyBRL(value) {
  return brlFormatter.format(normalizeNumber(value));
}

export function formatSignedCurrencyBRL(value) {
  if (value === null || value === undefined) {
    return null;
  }
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) {
    return null;
  }
  const normalized = normalizeNumber(numericValue);
  const prefix = normalized > 0 ? '+' : '';
  return `${prefix}${brlFormatter.format(normalized)}`;
}

export function formatPercentageBR(value) {
  if (value === null || value === undefined) {
    return null;
  }
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) {
    return null;
  }
  return `${percentFormatter.format(normalizeNumber(numericValue))}%`;
}

export function formatSignedPercentageBR(value) {
  if (value === null || value === undefined) {
    return null;
  }
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) {
    return null;
  }
  const normalized = normalizeNumber(numericValue);
  const prefix = normalized > 0 ? '+' : '';
  return `${prefix}${percentFormatter.format(normalized)}%`;
}

export function formatDateBR(isoDate) {
  if (!isoDate || typeof isoDate !== 'string') {
    return '';
  }
  const parts = isoDate.split('-');
  if (parts.length !== 3) {
    return isoDate;
  }
  const [year, month, day] = parts;
  return `${day}/${month}/${year}`;
}
