import Decimal from 'decimal.js';
import { buildStockBrief } from './brief-engine';
import { formatRupees } from './sentence';
import { BRIEF_DATE, makeHistory } from './test-helpers';

const ALPHA = { symbol: 'ALPHAENG', name: 'Alpha Engineering Ltd', sector: 'Capital Goods' };

function sentenceFor(options: Parameters<typeof makeHistory>[0]): string {
  return buildStockBrief(ALPHA, makeHistory(options), BRIEF_DATE).sentence;
}

describe('sentence', () => {
  it('matches the wording in the assignment', () => {
    const sentence = sentenceFor({
      previousClose: 1368.905,
      close: 1412.71,
      previousVolume: 1000,
      volume: 2600,
    });

    expect(sentence).toBe(
      'ALPHAENG closed at ₹1,412.71, up 3.20%, on 2.6 times its 20-day average volume.',
    );
  });

  it('says "down" for a fall, without a minus sign', () => {
    expect(sentenceFor({ previousClose: 100, close: 95.5 })).toBe(
      'ALPHAENG closed at ₹95.50, down 4.50%, on 1.0 times its 20-day average volume.',
    );
  });

  it('says "unchanged" when the close did not move', () => {
    expect(sentenceFor({ previousClose: 100, close: 100 })).toBe(
      'ALPHAENG closed at ₹100.00, unchanged from the previous close, on 1.0 times its 20-day average volume.',
    );
  });

  it('drops the volume part when there is no ratio to report', () => {
    expect(sentenceFor({ previousClose: 100, close: 101, previousVolume: 0 })).toBe(
      'ALPHAENG closed at ₹101.00, up 1.00%.',
    );
  });

  it('never gives advice or a forecast', () => {
    const sentence = sentenceFor({ previousClose: 100, close: 112, volume: 9000 });
    expect(sentence).not.toMatch(/buy|sell|hold|target|expect|will|should/i);
  });

  it('groups rupees the Indian way', () => {
    expect(formatRupees(new Decimal('1234567.5'))).toBe('₹12,34,567.50');
  });
});
