export const REQUIRED_COLUMNS = [
  'date',
  'symbol',
  'name',
  'sector',
  'open',
  'high',
  'low',
  'close',
  'volume',
] as const;

type Column = (typeof REQUIRED_COLUMNS)[number];
type PriceColumn = 'open' | 'high' | 'low' | 'close';

export type RawRow = Partial<Record<string, string>>;

export interface CsvLine {
  line: number;
  raw: RawRow;
}

export interface PriceRow {
  tradeDate: string; // YYYY-MM-DD
  symbol: string;
  name: string;
  sector: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface SkippedRow extends CsvLine {
  reason: string;
}

export class InvalidRowError extends Error {}

export function parseRow(raw: RawRow): PriceRow {
  const values = readColumns(raw);

  const missing = REQUIRED_COLUMNS.filter((column) => !values[column]);
  if (missing.length > 0) {
    throw new InvalidRowError(`missing ${missing.join(', ')}`);
  }

  const row: PriceRow = {
    tradeDate: parseDate(values.date),
    symbol: values.symbol.toUpperCase(),
    name: values.name,
    sector: values.sector,
    open: parsePrice('open', values.open),
    high: parsePrice('high', values.high),
    low: parsePrice('low', values.low),
    close: parsePrice('close', values.close),
    volume: parseVolume(values.volume),
  };

  if (row.high < Math.max(row.open, row.close, row.low)) {
    throw new InvalidRowError('high is below open, close or low');
  }
  if (row.low > Math.min(row.open, row.close)) {
    throw new InvalidRowError('low is above open or close');
  }

  return row;
}

function readColumns(raw: RawRow): Record<Column, string> {
  const entries = REQUIRED_COLUMNS.map((column) => [column, (raw[column] ?? '').trim()]);
  return Object.fromEntries(entries);
}

function parseDate(value: string): string {
  // Date turns 2026-02-30 into 2 March, so check that it reads back the same.
  const parsed = new Date(`${value}T00:00:00Z`);
  const isReal =
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().startsWith(value);

  if (!isReal) {
    throw new InvalidRowError(`invalid date '${value}'`);
  }
  return value;
}

function parsePrice(column: PriceColumn, value: string): number {
  // Number() would also accept "0x10" and "1e3"
  if (!/^-?\d+(\.\d+)?$/.test(value)) {
    throw new InvalidRowError(`${column} is not a number: '${value}'`);
  }

  const price = Number(value);
  if (price <= 0) {
    throw new InvalidRowError(`${column} must be greater than zero, got '${value}'`);
  }
  return price;
}

function parseVolume(value: string): number {
  if (!/^\d+$/.test(value)) {
    throw new InvalidRowError(`volume is not a whole number: '${value}'`);
  }
  return Number(value);
}

export function readRows(lines: CsvLine[]): { rows: PriceRow[]; skipped: SkippedRow[] } {
  const kept = new Map<string, { line: number; row: PriceRow }>();
  const skipped: SkippedRow[] = [];

  for (const { line, raw } of lines) {
    try {
      const row = parseRow(raw);
      const key = `${row.symbol}|${row.tradeDate}`;
      const first = kept.get(key);

      if (first) {
        skipped.push({ line, raw, reason: describeRepeat(first.row, row, first.line) });
      } else {
        kept.set(key, { line, row });
      }
    } catch (error) {
      if (!(error instanceof InvalidRowError)) throw error;
      skipped.push({ line, raw, reason: error.message });
    }
  }

  return { rows: [...kept.values()].map(({ row }) => row), skipped };
}

function describeRepeat(first: PriceRow, repeat: PriceRow, firstLine: number): string {
  const isSame = (Object.keys(first) as (keyof PriceRow)[]).every((key) => first[key] === repeat[key]);

  return isSame
    ? `exact duplicate of line ${firstLine}`
    : `conflicts with line ${firstLine} for the same symbol and date; kept line ${firstLine}`;
}
