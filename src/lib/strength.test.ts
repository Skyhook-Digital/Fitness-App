import { describe, expect, it } from 'vitest';
import { platesPerSide, roundToLoadable } from './plates';
import { backoffFrom, checkPR, estimate1RM, repPRs, tonnage, warmupRamp, type LoggedSet } from './strength';

const s = (weight: number, reps: number, kind: LoggedSet['kind'] = 'main', done = true): LoggedSet => ({
  id: `${weight}x${reps}${kind}`, weight, reps, kind, done,
});

describe('plates', () => {
  it('loads 315 lb as 55, 55, 25 per side', () => {
    expect(platesPerSide(315).plates.map((p) => p.weight)).toEqual([55, 55, 25]);
  });
  it('loads 140 kg as 25, 25, 10 per side', () => {
    expect(platesPerSide(140, 'kg').plates.map((p) => p.weight)).toEqual([25, 25, 10]);
  });
  it('empty bar has no plates', () => {
    expect(platesPerSide(45).plates).toEqual([]);
  });
  it('reports leftover that no plate fits', () => {
    expect(platesPerSide(47).leftover).toBe(2);
  });
  it('rounds to loadable weights', () => {
    expect(roundToLoadable(127)).toBe(125);
    expect(roundToLoadable(20)).toBe(45);
  });
});

describe('estimate1RM', () => {
  it('single is its own max', () => expect(estimate1RM(405, 1)).toBe(405));
  it('epley for 315x5', () => expect(estimate1RM(315, 5)).toBeCloseTo(367.5));
});

describe('PRs', () => {
  it('ignores warm-ups and unfinished sets', () => {
    const best = repPRs([s(500, 5, 'warmup'), s(400, 5, 'main', false), s(315, 5)]);
    expect(best.get(5)).toBe(315);
  });
  it('a 5-rep set also sets 1-4 rep bests', () => {
    expect(repPRs([s(315, 5)]).get(3)).toBe(315);
  });
  it('flags a rep PR and an e1RM PR', () => {
    expect(checkPR(s(325, 5), [s(315, 5), s(335, 3)])).toEqual({ repPR: true, e1rmPR: true });
  });
  it('heavier triple is a rep PR but not an e1RM PR', () => {
    const r = checkPR(s(340, 1), [s(315, 5), s(335, 1)]);
    expect(r.repPR).toBe(true);
    expect(r.e1rmPR).toBe(false);
  });
  it('first ever set is not a PR', () => {
    expect(checkPR(s(135, 5), [])).toEqual({ repPR: false, e1rmPR: false });
  });
});

describe('warm-ups and back-offs', () => {
  it('ramps to 315', () => {
    expect(warmupRamp(315)).toEqual([
      { weight: 45, reps: 10 }, { weight: 125, reps: 5 }, { weight: 190, reps: 3 }, { weight: 250, reps: 1 },
    ]);
  });
  it('no warm-ups for an empty-bar working set', () => expect(warmupRamp(45)).toEqual([]));
  it('skips duplicate light steps', () => {
    const r = warmupRamp(95);
    expect(new Set(r.map((x) => x.weight)).size).toBe(r.length);
  });
  it('back-off from 315x5', () => expect(backoffFrom({ weight: 315, reps: 5 })).toEqual({ weight: 275, reps: 8 }));
  it('tonnage skips warm-ups', () => expect(tonnage([s(45, 10, 'warmup'), s(315, 5)])).toBe(1575));
});
