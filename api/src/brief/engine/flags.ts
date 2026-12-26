import { ExactFacts } from './facts';
import { Flag, FlagLevel } from './types';

const LARGE_MOVE_PCT = 5;
const NOTABLE_MOVE_PCT = 2;
const VOLUME_SPIKE_RATIO = 2;

const LEVEL_RANK: Record<FlagLevel, number> = { critical: 0, caution: 1, info: 2 };
const NO_FLAG_RANK = 3;

export function evaluateFlags(facts: ExactFacts): Flag[] {
  const flags: Flag[] = [];
  const move = facts.dayChangePct.abs();

  if (move.gte(LARGE_MOVE_PCT)) {
    flags.push({ code: 'LARGE_MOVE', label: 'Large move', level: 'critical' });
  } else if (move.gte(NOTABLE_MOVE_PCT)) {
    flags.push({ code: 'NOTABLE_MOVE', label: 'Notable move', level: 'caution' });
  }

  if (facts.volumeRatio?.gte(VOLUME_SPIKE_RATIO)) {
    flags.push({ code: 'VOLUME_SPIKE', label: 'Volume spike', level: 'caution' });
  }

  if (facts.close.gt(facts.high20)) {
    flags.push({ code: 'NEW_20_DAY_HIGH', label: 'New 20-day high', level: 'info' });
  }
  if (facts.close.lt(facts.low20)) {
    flags.push({ code: 'NEW_20_DAY_LOW', label: 'New 20-day low', level: 'info' });
  }

  return flags;
}

export function highestLevelRank(flags: Flag[]): number {
  return Math.min(NO_FLAG_RANK, ...flags.map((flag) => LEVEL_RANK[flag.level]));
}
