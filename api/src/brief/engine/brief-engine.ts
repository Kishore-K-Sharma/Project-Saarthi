import Decimal from 'decimal.js';
import { Instrument } from '../../instruments/instrument';
import { calculateFacts, LOOKBACK_DAYS, roundFacts } from './facts';
import { evaluateFlags, highestLevelRank } from './flags';
import { buildCloseOnlySentence, buildSentence } from './sentence';
import { PriceBar, StockBrief, WatchedStock } from './types';

export const REQUIRED_TRADING_DAYS = LOOKBACK_DAYS + 1;

export function buildStockBrief(
  instrument: Instrument,
  history: PriceBar[],
  briefDate: string,
): StockBrief {
  const bars = history
    .filter((bar) => bar.date <= briefDate)
    .sort((a, b) => a.date.localeCompare(b.date));
  const today = bars[bars.length - 1];

  if (!today || today.date !== briefDate) {
    return {
      ...instrument,
      status: 'no_trade',
      facts: null,
      flags: [],
      sentence: `${instrument.symbol} has no price for this date.`,
    };
  }

  if (bars.length < REQUIRED_TRADING_DAYS) {
    return {
      ...instrument,
      status: 'not_enough_history',
      facts: { close: today.close, dayChangePct: null, volumeRatio: null, high20: null, low20: null },
      flags: [],
      sentence: buildCloseOnlySentence(instrument.symbol, new Decimal(today.close)),
    };
  }

  const previous = bars.slice(-REQUIRED_TRADING_DAYS, -1);
  const facts = calculateFacts(today, previous);

  return {
    ...instrument,
    status: 'ok',
    facts: roundFacts(facts),
    flags: evaluateFlags(facts),
    sentence: buildSentence(instrument.symbol, facts),
  };
}

export function compareBriefs(a: StockBrief, b: StockBrief): number {
  const byLevel = highestLevelRank(a.flags) - highestLevelRank(b.flags);
  if (byLevel !== 0) return byLevel;

  const byMove = moveSize(b) - moveSize(a);
  if (byMove !== 0) return byMove;

  return a.symbol.localeCompare(b.symbol);
}

function moveSize(brief: StockBrief): number {
  // no day change to compare, so these go to the bottom
  const change = brief.facts?.dayChangePct;
  return change == null ? -1 : Math.abs(change);
}

export function buildBrief(stocks: WatchedStock[], briefDate: string): StockBrief[] {
  return stocks
    .map(({ instrument, history }) => buildStockBrief(instrument, history, briefDate))
    .sort(compareBriefs);
}
