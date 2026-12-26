import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseCsv } from './csv-file.ts';

const HEADER = 'date,symbol,name,sector,open,high,low,close,volume';
const ROW = '2026-12-17,ALPHAENG,Alpha Engineering Ltd,Capital Goods,1400,1420,1395,1412.71,466000';

describe('parseCsv', () => {
  it('reports the line each row sits on in the file, counting blank lines', () => {
    const lines = parseCsv(`${HEADER}\n${ROW}\n\n${ROW}\n`);
    assert.deepEqual(lines.map(({ line }) => line), [2, 4]);
  });

  it('copes with a byte order mark and Windows line endings', () => {
    const [first] = parseCsv(`\uFEFF${HEADER}\r\n${ROW}\r\n`);
    assert.equal(first.raw.date, '2026-12-17');
    assert.equal(first.raw.volume, '466000');
  });

  it('keeps going when a row has too few columns', () => {
    const lines = parseCsv(`${HEADER}\n2026-12-17,ALPHAENG\n${ROW}\n`);
    assert.equal(lines.length, 2);
    assert.equal(lines[0].raw.close, undefined);
  });

  it('refuses a file without the expected columns', () => {
    assert.throws(() => parseCsv('date,symbol\n2026-12-17,ALPHAENG\n'), /missing columns: name, sector/);
  });
});
