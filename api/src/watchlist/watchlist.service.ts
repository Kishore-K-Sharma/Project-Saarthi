import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { Instrument } from '../instruments/instrument';
import { InstrumentsService } from '../instruments/instruments.service';

export interface WatchlistItem extends Instrument {
  addedAt: Date;
}

@Injectable()
export class WatchlistService {
  constructor(
    private readonly db: DatabaseService,
    private readonly instruments: InstrumentsService,
  ) {}

  findAll(): Promise<WatchlistItem[]> {
    return this.db.query<WatchlistItem>(
      `SELECT i.symbol, i.name, i.sector, w.added_at AS "addedAt"
         FROM watchlist w
         JOIN instruments i USING (symbol)
        ORDER BY w.added_at, i.symbol`,
    );
  }

  async add(symbol: string): Promise<WatchlistItem> {
    const instrument = await this.instruments.findOne(symbol);
    if (!instrument) {
      throw new NotFoundException(`Unknown symbol "${symbol}". See GET /instruments for the list.`);
    }

    const [added] = await this.db.query<{ addedAt: Date }>(
      `INSERT INTO watchlist (symbol) VALUES ($1)
       ON CONFLICT (symbol) DO NOTHING
       RETURNING added_at AS "addedAt"`,
      [symbol],
    );
    // Nothing comes back when the row was already there.
    if (!added) {
      throw new ConflictException(`${symbol} is already on the watchlist.`);
    }

    return { ...instrument, addedAt: added.addedAt };
  }

  async remove(symbol: string): Promise<void> {
    const removed = await this.db.query('DELETE FROM watchlist WHERE symbol = $1 RETURNING symbol', [
      symbol,
    ]);
    if (removed.length === 0) {
      throw new NotFoundException(`${symbol} is not on the watchlist.`);
    }
  }
}
