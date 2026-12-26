import { Injectable } from '@nestjs/common';
import { PriceBar } from '../brief/engine/types';
import { DatabaseService } from '../database/database.service';

export interface DateRange {
  from: string;
  to: string;
}

interface HistoryRow {
  symbol: string;
  date: string;
  close: string;
  volume: string;
}

@Injectable()
export class PricesService {
  constructor(private readonly db: DatabaseService) {}

  async getDateRange(): Promise<DateRange | null> {
    const [range] = await this.db.query<{ from: string | null; to: string | null }>(
      'SELECT min(trade_date) AS "from", max(trade_date) AS "to" FROM daily_prices',
    );
    return range.from && range.to ? { from: range.from, to: range.to } : null;
  }

  async hasDataOn(date: string): Promise<boolean> {
    const rows = await this.db.query('SELECT 1 FROM daily_prices WHERE trade_date = $1 LIMIT 1', [date]);
    return rows.length > 0;
  }

  async getWatchlistHistory(date: string, days: number): Promise<Map<string, PriceBar[]>> {
    // Latest `days` bars per watched stock, up to and including the brief date.
    const rows = await this.db.query<HistoryRow>(
      `SELECT symbol, trade_date AS date, close, volume
         FROM (
           SELECT p.symbol, p.trade_date, p.close, p.volume,
                  row_number() OVER (PARTITION BY p.symbol ORDER BY p.trade_date DESC) AS recency
             FROM daily_prices p
             JOIN watchlist w USING (symbol)
            WHERE p.trade_date <= $1
         ) recent
        WHERE recency <= $2
        ORDER BY symbol, trade_date`,
      [date, days],
    );

    const history = new Map<string, PriceBar[]>();
    for (const row of rows) {
      const bars = history.get(row.symbol) ?? [];
      // pg returns numeric and bigint columns as strings
      bars.push({ date: row.date, close: Number(row.close), volume: Number(row.volume) });
      history.set(row.symbol, bars);
    }
    return history;
  }
}
