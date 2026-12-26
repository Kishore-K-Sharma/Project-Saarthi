export interface Instrument {
  symbol: string;
  name: string;
  sector: string;
}

export interface WatchlistItem extends Instrument {
  addedAt: string;
}

export type FlagLevel = 'critical' | 'caution' | 'info';

export interface Flag {
  code: string;
  label: string;
  level: FlagLevel;
}

export interface Facts {
  close: number;
  dayChangePct: number | null;
  volumeRatio: number | null;
  high20: number | null;
  low20: number | null;
}

export type BriefStatus = 'ok' | 'not_enough_history' | 'no_trade';

export interface StockBrief extends Instrument {
  status: BriefStatus;
  facts: Facts | null;
  flags: Flag[];
  sentence: string;
}

export interface DateRange {
  from: string;
  to: string;
}

export interface Brief {
  date: string;
  dataRange: DateRange;
  items: StockBrief[];
}
