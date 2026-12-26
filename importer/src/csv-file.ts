import { readFileSync } from 'node:fs';
import { parse } from 'csv-parse/sync';
import { REQUIRED_COLUMNS, type CsvLine, type RawRow } from './price-rows.ts';

export function readCsvFile(path: string): CsvLine[] {
  return parseCsv(readFileSync(path, 'utf8'));
}

export function parseCsv(content: string): CsvLine[] {
  const records = parse(content, {
    bom: true,
    columns: checkHeader,
    info: true,
    skip_empty_lines: true,
    // let short rows through, parseRow reports what is missing
    relax_column_count: true,
  }) as unknown as { info: { lines: number }; record: RawRow }[];

  return records.map(({ info, record }) => ({ line: info.lines, raw: record }));
}

function checkHeader(header: string[]): string[] {
  const names = header.map((name) => name.trim());
  const missing = REQUIRED_COLUMNS.filter((column) => !names.includes(column));
  if (missing.length > 0) {
    throw new Error(`CSV is missing columns: ${missing.join(', ')}`);
  }
  return names;
}
