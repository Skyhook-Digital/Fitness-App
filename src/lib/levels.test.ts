import { describe, expect, it } from 'vitest';
import { hasStandard, strengthLevel } from './levels';
import { cheer, stickersForSet } from './stickers';

describe('strength levels', () => {
  it('rates a 2x bodyweight squat as Advanced for a man', () => {
    expect(strengthLevel('back-squat', 400, 200, 'male')?.level).toBe('Advanced');
  });
  it('below Novice is Beginner, with the next target', () => {
    const r = strengthLevel('bench-press', 100, 200, 'male')!;
    expect(r.level).toBe('Beginner');
    expect(r.next).toEqual({ level: 'Novice', weight: 150 });
  });
  it('uses separate standards by sex', () => {
    expect(strengthLevel('bench-press', 135, 135, 'female')?.level).toBe('Advanced');
    expect(strengthLevel('bench-press', 135, 135, 'male')?.level).toBe('Intermediate');
  });
  it('elite has no next level', () => {
    expect(strengthLevel('deadlift', 700, 200, 'male')?.next).toBeNull();
  });
  it('no rating without bodyweight or a standard', () => {
    expect(strengthLevel('back-squat', 300, 0, 'male')).toBeNull();
    expect(strengthLevel('cable-fly', 100, 200, 'male')).toBeNull();
    expect(hasStandard('deadlift')).toBe(true);
  });
});

const noPR = { repPR: false, e1rmPR: false };
const base = { exerciseId: 'bench-press', exerciseName: 'Bench press', reps: 1, unit: 'lb' as const, ownedKeys: new Set<string>(), date: Date.UTC(2026, 11, 1) };

describe('stickers', () => {
  it('a rep PR earns a PR sticker', () => {
    const s = stickersForSet({ ...base, weight: 230, pr: { repPR: true, e1rmPR: true }, priorBest: 220 });
    expect(s.map((x) => x.kind)).toEqual(['rep-pr', 'milestone']);
    expect(s[1].title).toBe('2 PLATES');
  });
  it('e1RM-only PR gets a strength PR sticker', () => {
    expect(stickersForSet({ ...base, weight: 200, pr: { repPR: false, e1rmPR: true }, priorBest: 220 })[0].kind).toBe('e1rm-pr');
  });
  it('only the highest new milestone is awarded', () => {
    const s = stickersForSet({ ...base, weight: 320, pr: noPR, priorBest: 200 });
    expect(s).toHaveLength(1);
    expect(s[0].key).toBe('milestone:bench-press:315');
  });
  it('a milestone is never awarded twice', () => {
    const s = stickersForSet({ ...base, weight: 225, pr: noPR, priorBest: 0, ownedKeys: new Set(['milestone:bench-press:225']) });
    expect(s.find((x) => x.key === 'milestone:bench-press:225')).toBeUndefined();
  });
  it('cheer is stable', () => expect(cheer('a')).toBe(cheer('a')));
});
