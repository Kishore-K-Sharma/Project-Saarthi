import type { Client } from 'pg';
import type { PriceRow } from './price-rows.ts';

const UPSERT_INSTRUMENTS = `
  INSERT INTO instruments (symbol, name, sector)
  SELECT DISTINCT ON (symbol) symbol, name, sector
    FROM json_to_recordset($1) AS r (symbol text, name text, sector text)
  ON CONFLICT (symbol) DO UPDATE
    SET name = EXCLUDED.name, sector = EXCLUDED.sector
`;

const UPSERT_PRICES = `
  INSERT INTO daily_prices (symbol, trade_date, open, high, low, close, volume)
  SELECT symbol, "tradeDate", open, high, low, close, volume
    FROM json_to_recordset($1) AS r (
      symbol text, "tradeDate" date,
      open numeric, high numeric, low numeric, close numeric, volume bigint
    )
  ON CONFLICT (symbol, trade_date) DO UPDATE
    SET open = EXCLUDED.open, high = EXCLUDED.high, low = EXCLUDED.low,
        close = EXCLUDED.close, volume = EXCLUDED.volume
`;

export interface SaveResult {
  added: number;
  total: number;
}

export async function savePrices(client: Client, rows: PriceRow[]): Promise<SaveResult> {
  // Sent as one JSON value so each table needs a single query, not one per row.
  const json = JSON.stringify(rows);

  await client.query('BEGIN');
  try {
    const before = await countPrices(client);
    await client.query(UPSERT_INSTRUMENTS, [json]);
    await client.query(UPSERT_PRICES, [json]);
    const total = await countPrices(client);
    await client.query('COMMIT');

    return { added: total - before, total };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
}

async function countPrices(client: Client): Promise<number> {
  const result = await client.query<{ count: string }>('SELECT count(*) FROM daily_prices');
  return Number(result.rows[0].count);
}
