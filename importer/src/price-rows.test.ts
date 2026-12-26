import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseRow, readRows, type RawRow } from './price-rows.ts';

function makeRaw(overrides: RawRow = {}): RawRow {
  return {
    date: '2026-12-17',
    symbol: 'ALPHAENG',
    name: 'Alpha Engineering Ltd',
    sector: 'Capital Goods',
    open: '1400.00',
    high: '1420.50',
    low: '1395.25',
    close: '1412.71',
    volume: '466000',
    ...overrides,
  };
}

function read(...raws: RawRow[]) {
  const { rows, skipped } = readRows(raws.map((raw, index) => ({ line: index + 2, raw })));
  return { rows, skipped: skipped.map(({ line, reason }) => ({ line, reason })) };
}

describe('parseRow', () => {
  it('parses a valid row', () => {
    assert.deepEqual(parseRow(makeRaw()), {
      tradeDate: '2026-12-17',
      symbol: 'ALPHAENG',
      name: 'Alpha Engineering Ltd',
      sector: 'Capital Goods',
      open: 1400,
      high: 1420.5,
      low: 1395.25,
      close: 1412.71,
      volume: 466000,
    });
  });

  it('trims whitespace and upper-cases the symbol', () => {
    const row = parseRow(makeRaw({ symbol: ' alphaeng ', close: ' 1412.71 ' }));
    assert.equal(row.symbol, 'ALPHAENG');
    assert.equal(row.close, 1412.71);
  });

  it('accepts a day with zero volume', () => {
    assert.equal(parseRow(makeRaw({ volume: '0' })).volume, 0);
  });

  const badRows: [RawRow, RegExp][] = [
    [{ date: '2026-13-01' }, /invalid date/],
    [{ date: '2026-02-30' }, /invalid date/],
    [{ date: '17/12/2026' }, /invalid date/],
    [{ volume: '' }, /missing volume/],
    [{ volume: undefined }, /missing volume/],
    [{ volume: '46.5' }, /volume is not a whole number/],
    [{ volume: '-10' }, /volume is not a whole number/],
    [{ close: '-5' }, /close must be greater than zero/],
    [{ open: '0' }, /open must be greater than zero/],
    [{ close: 'abc' }, /close is not a number/],
    [{ close: 'NaN' }, /close is not a number/],
    [{ close: '0x10' }, /close is not a number/],
    [{ high: '1390' }, /high is below/],
    [{ low: '1415' }, /low is above/],
    [{ symbol: '  ' }, /missing symbol/],
  ];

  for (const [overrides, reason] of badRows) {
    it(`rejects ${JSON.stringify(overrides)}`, () => {
      assert.throws(() => parseRow(makeRaw(overrides)), reason);
    });
  }
});

describe('readRows', () => {
  it('skips exact duplicates', () => {
    const { rows, skipped } = read(makeRaw(), makeRaw());
    assert.equal(rows.length, 1);
    assert.deepEqual(skipped, [{ line: 3, reason: 'exact duplicate of line 2' }]);
  });

  it('keeps the valid row when the other one for that day is invalid', () => {
    const { rows, skipped } = read(makeRaw({ volume: '' }), makeRaw({ close: '1410.00' }));
    assert.deepEqual(rows.map((row) => row.close), [1410]);
    assert.deepEqual(skipped, [{ line: 2, reason: 'missing volume' }]);
  });

  it('keeps the first of two conflicting valid rows', () => {
    const { rows, skipped } = read(makeRaw({ close: '1412.71' }), makeRaw({ close: '1400.00' }));
    assert.deepEqual(rows.map((row) => row.close), [1412.71]);
    assert.equal(skipped[0].line, 3);
    assert.match(skipped[0].reason, /conflicts with line 2/);
  });

  it('does not treat the same day for two symbols as a duplicate', () => {
    const { rows, skipped } = read(makeRaw(), makeRaw({ symbol: 'CORALBANK' }));
    assert.equal(rows.length, 2);
    assert.deepEqual(skipped, []);
  });
});
