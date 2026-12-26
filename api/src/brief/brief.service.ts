import { Injectable, NotFoundException } from '@nestjs/common';
import { DateRange, PricesService } from '../prices/prices.service';
import { WatchlistService } from '../watchlist/watchlist.service';
import { buildBrief, REQUIRED_TRADING_DAYS } from './engine/brief-engine';
import { StockBrief } from './engine/types';

export interface BriefResponse {
  date: string;
  dataRange: DateRange;
  items: StockBrief[];
}

@Injectable()
export class BriefService {
  constructor(
    private readonly prices: PricesService,
    private readonly watchlist: WatchlistService,
  ) {}

  async getBrief(requestedDate?: string): Promise<BriefResponse> {
    const dataRange = await this.prices.getDateRange();
    if (!dataRange) {
      throw new NotFoundException('No price data has been imported yet.');
    }

    const date = requestedDate ?? dataRange.to;
    if (!(await this.prices.hasDataOn(date))) {
      throw new NotFoundException(
        `No price data for ${date}. Data is available from ${dataRange.from} to ${dataRange.to}.`,
      );
    }

    const [watched, history] = await Promise.all([
      this.watchlist.findAll(),
      this.prices.getWatchlistHistory(date, REQUIRED_TRADING_DAYS),
    ]);

    const stocks = watched.map(({ symbol, name, sector }) => ({
      instrument: { symbol, name, sector },
      history: history.get(symbol) ?? [],
    }));

    return { date, dataRange, items: buildBrief(stocks, date) };
  }
}
