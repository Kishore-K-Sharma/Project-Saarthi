import { PriceBar } from './types';

export const BRIEF_DATE = '2026-12-17';

interface HistoryOptions {
  days?: number;
  previousClose?: number;
  previousVolume?: number;
  close?: number;
  volume?: number;
}

export function makeHistory(options: HistoryOptions = {}): PriceBar[] {
  const { days = 21, previousClose = 100, previousVolume = 1000 } = options;
  const { close = previousClose, volume = previousVolume } = options;

  // Weekends are included, the engine only looks at the order of the bars.
  const end = new Date(`${BRIEF_DATE}T00:00:00Z`);
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(end);
    date.setUTCDate(end.getUTCDate() - (days - 1 - index));
    const isBriefDate = index === days - 1;

    return {
      date: date.toISOString().slice(0, 10),
      close: isBriefDate ? close : previousClose,
      volume: isBriefDate ? volume : previousVolume,
    };
  });
}
