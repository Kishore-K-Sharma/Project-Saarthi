const rupees = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const longDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const EMPTY = '—';

export function formatRupees(value: number | null): string {
  return value === null ? EMPTY : `₹${rupees.format(value)}`;
}

export function formatPercent(value: number | null): string {
  if (value === null) return EMPTY;
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  return `${sign}${Math.abs(value).toFixed(2)}%`;
}

export function formatRatio(value: number | null): string {
  return value === null ? EMPTY : `${value.toFixed(2)}×`;
}

export function formatDate(isoDate: string): string {
  return longDate.format(new Date(`${isoDate}T00:00:00Z`));
}
