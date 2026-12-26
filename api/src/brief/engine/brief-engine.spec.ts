import { buildBrief, buildStockBrief } from './brief-engine';
import { BRIEF_DATE, makeHistory } from './test-helpers';
import { PriceBar } from './types';

const ALPHA = { symbol: 'ALPHAENG', name: 'Alpha Engineering Ltd', sector: 'Capital Goods' };

function briefFor(history: PriceBar[]) {
  return buildStockBrief(ALPHA, history, BRIEF_DATE);
}

function flagCodes(history: PriceBar[]): string[] {
  return briefFor(history).flags.map((flag) => flag.code);
}

describe('facts', () => {
  it('reports the close on the brief date', () => {
    const brief = briefFor(makeHistory({ close: 1412.71 }));
    expect(brief.facts?.close).toBe(1412.71);
  });

  it('calculates day change against the previous trading day', () => {
    expect(briefFor(makeHistory({ previousClose: 200, close: 206.4 })).facts?.dayChangePct).toBe(3.2);
    expect(briefFor(makeHistory({ previousClose: 200, close: 197 })).facts?.dayChangePct).toBe(-1.5);
  });

  it('uses the last traded day as "previous", even across a gap in dates', () => {
    const history = makeHistory({ previousClose: 100, close: 103 });
    // Pretend the stock did not trade for a week before the brief date.
    history.slice(0, -1).forEach((bar) => (bar.date = bar.date.replace('2026-12', '2026-11')));

    expect(briefFor(history).facts?.dayChangePct).toBe(3);
  });

  it('divides brief-date volume by the average of the previous 20 days', () => {
    const history = makeHistory({ previousVolume: 1000, volume: 2600 });
    history[0].volume = 3000; // average becomes (19 * 1000 + 3000) / 20 = 1100

    expect(briefFor(history).facts?.volumeRatio).toBe(2.36);
  });

  it('takes the 20-day high and low from the previous closes, not the brief date', () => {
    const history = makeHistory({ previousClose: 100, close: 500 });
    history[3].close = 120;
    history[7].close = 80;

    const { facts } = briefFor(history);
    expect(facts?.high20).toBe(120);
    expect(facts?.low20).toBe(80);
  });

  it('only looks back 20 trading days', () => {
    const history = makeHistory({ days: 30, previousClose: 100 });
    history[0].close = 999; // 29 days back, outside the window
    history[0].volume = 1_000_000;

    const { facts } = briefFor(history);
    expect(facts?.high20).toBe(100);
    expect(facts?.volumeRatio).toBe(1);
  });

  it('ignores bars after the brief date and does not depend on input order', () => {
    const history = makeHistory({ previousClose: 100, close: 101 });
    const shuffled = [...history].reverse();
    shuffled.push({ date: '2026-12-18', close: 150, volume: 9999 });

    expect(briefFor(shuffled).facts).toEqual(briefFor(history).facts);
  });

  it('leaves the volume ratio empty when the previous 20 days had no volume', () => {
    const brief = briefFor(makeHistory({ previousVolume: 0, volume: 500 }));

    expect(brief.facts?.volumeRatio).toBeNull();
    expect(brief.flags).toEqual([]);
  });
});

describe('flags', () => {
  it('raises nothing on a quiet day', () => {
    expect(flagCodes(makeHistory({ previousClose: 100, close: 100 }))).toEqual([]);
  });

  describe('large move (critical)', () => {
    it.each([
      ['exactly +5%', 105],
      ['exactly -5%', 95],
      ['+8%', 108],
      ['-12%', 88],
    ])('fires at %s', (_label, close) => {
      const brief = briefFor(makeHistory({ previousClose: 100, close }));
      const flag = brief.flags.find((f) => f.code === 'LARGE_MOVE');

      expect(flag).toEqual({ code: 'LARGE_MOVE', label: 'Large move', level: 'critical' });
      expect(brief.flags.some((f) => f.code === 'NOTABLE_MOVE')).toBe(false);
    });

    it('stays exact at the threshold where floats would not', () => {
      // (1.155 - 1.1) / 1.1 * 100 is 4.999999999999994 with plain floats
      expect(flagCodes(makeHistory({ previousClose: 1.1, close: 1.155 }))).toContain('LARGE_MOVE');
    });
  });

  describe('notable move (caution)', () => {
    it.each([
      ['exactly +2%', 102],
      ['exactly -2%', 98],
      ['+4.99%', 104.99],
      ['-4.99%', 95.01],
    ])('fires at %s', (_label, close) => {
      const brief = briefFor(makeHistory({ previousClose: 100, close }));
      const flag = brief.flags.find((f) => f.code === 'NOTABLE_MOVE');

      expect(flag).toEqual({ code: 'NOTABLE_MOVE', label: 'Notable move', level: 'caution' });
      expect(brief.flags.some((f) => f.code === 'LARGE_MOVE')).toBe(false);
    });

    it.each([
      ['+1.99%', 101.99],
      ['-1.99%', 98.01],
    ])('does not fire at %s', (_label, close) => {
      const codes = flagCodes(makeHistory({ previousClose: 100, close }));
      expect(codes).not.toContain('NOTABLE_MOVE');
      expect(codes).not.toContain('LARGE_MOVE');
    });
  });

  describe('volume spike (caution)', () => {
    it('fires when the ratio is exactly 2.0', () => {
      const brief = briefFor(makeHistory({ previousVolume: 1000, volume: 2000 }));
      expect(brief.flags).toEqual([{ code: 'VOLUME_SPIKE', label: 'Volume spike', level: 'caution' }]);
    });

    it('does not fire just below 2.0', () => {
      expect(flagCodes(makeHistory({ previousVolume: 1000, volume: 1999 }))).toEqual([]);
    });
  });

  describe('new 20-day high / low (info)', () => {
    it('flags a close above the 20-day high', () => {
      const brief = briefFor(makeHistory({ previousClose: 100, close: 100.5 }));
      expect(brief.flags).toEqual([{ code: 'NEW_20_DAY_HIGH', label: 'New 20-day high', level: 'info' }]);
    });

    it('flags a close below the 20-day low', () => {
      const brief = briefFor(makeHistory({ previousClose: 100, close: 99.5 }));
      expect(brief.flags).toEqual([{ code: 'NEW_20_DAY_LOW', label: 'New 20-day low', level: 'info' }]);
    });

    it('does not flag a close that only matches the high or low', () => {
      expect(flagCodes(makeHistory({ previousClose: 100, close: 100 }))).toEqual([]);
    });
  });

  it('can raise several flags on the same stock', () => {
    const history = makeHistory({ previousClose: 100, close: 107, previousVolume: 1000, volume: 3000 });
    expect(flagCodes(history)).toEqual(['LARGE_MOVE', 'VOLUME_SPIKE', 'NEW_20_DAY_HIGH']);
  });
});

describe('not enough history', () => {
  it('needs 21 trading days including the brief date', () => {
    expect(briefFor(makeHistory({ days: 21 })).status).toBe('ok');
    expect(briefFor(makeHistory({ days: 20 })).status).toBe('not_enough_history');
  });

  it('shows no flags, however large the move', () => {
    const brief = briefFor(makeHistory({ days: 15, previousClose: 100, close: 150, volume: 99_000 }));

    expect(brief.status).toBe('not_enough_history');
    expect(brief.flags).toEqual([]);
    expect(brief.facts).toEqual({
      close: 150,
      dayChangePct: null,
      volumeRatio: null,
      high20: null,
      low20: null,
    });
    expect(brief.sentence).toBe('ALPHAENG closed at ₹150.00.');
  });

  it('does not count days after the brief date towards the 21', () => {
    const history = makeHistory({ days: 20 });
    history.push({ date: '2026-12-18', close: 100, volume: 1000 });

    expect(briefFor(history).status).toBe('not_enough_history');
  });
});

describe('no trade on the brief date', () => {
  it('reports no facts and no flags when the stock has no bar that day', () => {
    const history = makeHistory({ days: 30 }).slice(0, -1);
    const brief = briefFor(history);

    expect(brief.status).toBe('no_trade');
    expect(brief.facts).toBeNull();
    expect(brief.flags).toEqual([]);
  });

  it('handles a stock with no data at all', () => {
    expect(briefFor([]).status).toBe('no_trade');
  });
});

describe('ordering', () => {
  function stock(symbol: string, history: PriceBar[]) {
    return { instrument: { symbol, name: `${symbol} Ltd`, sector: 'Test' }, history };
  }

  function orderOf(stocks: ReturnType<typeof stock>[]): string[] {
    return buildBrief(stocks, BRIEF_DATE).map((brief) => brief.symbol);
  }

  it('puts critical first, then caution, then info, then no flags', () => {
    const order = orderOf([
      stock('QUIET', makeHistory({ previousClose: 100, close: 100 })),
      stock('INFO', makeHistory({ previousClose: 100, close: 101 })),
      stock('CAUTION', makeHistory({ previousClose: 100, close: 97 })),
      stock('CRITICAL', makeHistory({ previousClose: 100, close: 106 })),
    ]);

    expect(order).toEqual(['CRITICAL', 'CAUTION', 'INFO', 'QUIET']);
  });

  it('ranks a stock by its highest flag, not by how many it has', () => {
    const order = orderOf([
      // caution + info
      stock('TWOFLAGS', makeHistory({ previousClose: 100, close: 104.5 })),
      // critical only: a big fall that is not a new low
      stock('ONEFLAG', withEarlierLow(makeHistory({ previousClose: 100, close: 94 }), 90)),
    ]);

    expect(order).toEqual(['ONEFLAG', 'TWOFLAGS']);
  });

  it('breaks ties within a level by the size of the move, up or down', () => {
    const order = orderOf([
      stock('UP6', makeHistory({ previousClose: 100, close: 106 })),
      stock('DOWN9', makeHistory({ previousClose: 100, close: 91 })),
      stock('UP7', makeHistory({ previousClose: 100, close: 107 })),
    ]);

    expect(order).toEqual(['DOWN9', 'UP7', 'UP6']);
  });

  it('sorts unflagged stocks by move size and keeps short-history stocks last', () => {
    const order = orderOf([
      stock('NEWLISTING', makeHistory({ days: 10, previousClose: 100, close: 130 })),
      stock('SMALL', withRange(makeHistory({ previousClose: 100, close: 100.5 }), 90, 110)),
      stock('BIGGER', withRange(makeHistory({ previousClose: 100, close: 101.5 }), 90, 110)),
    ]);

    expect(order).toEqual(['BIGGER', 'SMALL', 'NEWLISTING']);
  });

  it('falls back to the symbol when everything else is equal', () => {
    const order = orderOf([
      stock('ZETA', makeHistory({ previousClose: 100, close: 103 })),
      stock('BETA', makeHistory({ previousClose: 100, close: 103 })),
    ]);

    expect(order).toEqual(['BETA', 'ZETA']);
  });
});

function withEarlierLow(history: PriceBar[], low: number): PriceBar[] {
  history[0].close = low;
  return history;
}

// Widens the 20-day range so a small move does not set a new high or low.
function withRange(history: PriceBar[], low: number, high: number): PriceBar[] {
  history[0].close = low;
  history[1].close = high;
  return history;
}
