import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import pg from 'pg';
import { readCsvFile } from './csv-file.ts';
import { log } from './log.ts';
import { readRows, type SkippedRow } from './price-rows.ts';
import { savePrices } from './price-store.ts';

const DEFAULT_FILE = fileURLToPath(new URL('../../data/prices.csv', import.meta.url));

function reportSkipped(skipped: SkippedRow[]): void {
  for (const { line, reason, raw } of skipped) {
    log('WARNING', `line ${line} skipped: ${reason} | ${Object.values(raw).join(',')}`);
  }
}

async function main(): Promise<void> {
  const { values } = parseArgs({ options: { file: { type: 'string', default: DEFAULT_FILE } } });

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not set');
  }

  const lines = readCsvFile(values.file);
  const { rows, skipped } = readRows(lines);
  reportSkipped(skipped);

  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    const { added, total } = await savePrices(client, rows);
    log(
      'INFO',
      `${basename(values.file)}: ${lines.length} rows read, ${rows.length} valid, ${skipped.length} skipped. ` +
        `daily_prices: ${added} new, ${rows.length - added} already present, ${total} total.`,
    );
  } finally {
    await client.end();
  }
}

main().catch((error: Error) => {
  log('ERROR', error.message);
  process.exitCode = 1;
});
