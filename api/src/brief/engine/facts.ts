import Decimal from 'decimal.js';
import { Facts, PriceBar } from './types';

export const LOOKBACK_DAYS = 20;

export interface ExactFacts {
  close: Decimal;
  dayChangePct: Decimal;
  volumeRatio: Decimal | null;
  high20: Decimal;
  low20: Decimal;
}

export function calculateFacts(today: PriceBar, previous: PriceBar[]): ExactFacts {
  if (previous.length !== LOOKBACK_DAYS) {
    throw new Error(`Expected ${LOOKBACK_DAYS} previous days, got ${previous.length}`);
  }

  // With plain floats, 1.10 -> 1.155 gives 4.999999999999994% and misses the 5% flag.
  const close = new Decimal(today.close);
  const previousClose = new Decimal(previous[previous.length - 1].close);
  const closes = previous.map((bar) => new Decimal(bar.close));
  const averageVolume = Decimal.sum(...previous.map((bar) => bar.volume)).div(LOOKBACK_DAYS);

  return {
    close,
    dayChangePct: close.minus(previousClose).div(previousClose).times(100),
    // A stock with no volume at all in the window has no meaningful ratio.
    volumeRatio: averageVolume.isZero() ? null : new Decimal(today.volume).div(averageVolume),
    high20: Decimal.max(...closes),
    low20: Decimal.min(...closes),
  };
}

export function roundFacts(facts: ExactFacts): Facts {
  return {
    close: facts.close.toNumber(),
    dayChangePct: facts.dayChangePct.toDecimalPlaces(2).toNumber(),
    volumeRatio: facts.volumeRatio ? facts.volumeRatio.toDecimalPlaces(2).toNumber() : null,
    high20: facts.high20.toNumber(),
    low20: facts.low20.toNumber(),
  };
}
