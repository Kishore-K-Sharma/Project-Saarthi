import { Instrument } from '../../instruments/instrument';

export interface PriceBar {
  date: string; // YYYY-MM-DD
  close: number;
  volume: number;
}

export type FlagLevel = 'critical' | 'caution' | 'info';

export type FlagCode =
  | 'LARGE_MOVE'
  | 'NOTABLE_MOVE'
  | 'VOLUME_SPIKE'
  | 'NEW_20_DAY_HIGH'
  | 'NEW_20_DAY_LOW';

export interface Flag {
  code: FlagCode;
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

export interface WatchedStock {
  instrument: Instrument;
  history: PriceBar[];
}
