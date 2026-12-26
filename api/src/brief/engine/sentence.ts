import Decimal from 'decimal.js';
import { ExactFacts } from './facts';

const rupeeFormat = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatRupees(amount: Decimal): string {
  return `₹${rupeeFormat.format(amount.toNumber())}`;
}

function describeChange(dayChangePct: Decimal): string {
  const rounded = dayChangePct.toDecimalPlaces(2);
  if (rounded.isZero()) {
    return 'unchanged from the previous close';
  }
  return `${rounded.isPositive() ? 'up' : 'down'} ${rounded.abs().toFixed(2)}%`;
}

export function buildSentence(symbol: string, facts: ExactFacts): string {
  const parts = [`${symbol} closed at ${formatRupees(facts.close)}`, describeChange(facts.dayChangePct)];

  if (facts.volumeRatio) {
    parts.push(`on ${facts.volumeRatio.toFixed(1)} times its 20-day average volume`);
  }

  return `${parts.join(', ')}.`;
}

export function buildCloseOnlySentence(symbol: string, close: Decimal): string {
  return `${symbol} closed at ${formatRupees(close)}.`;
}
