import { describe, expect, it } from 'vitest';
import { advance, getTemplate, newProgram, nextSession, skipDay, trainingMaxFrom, type DoneSet } from './programs';
import { swapFor } from './swaps';

const t531 = getTemplate('531-bbb')!;
const ppl = getTemplate('ppl')!;
const lp = getTemplate('beginner-lp')!;

describe('5/3/1', () => {
  const st = newProgram('531-bbb', { ohp: 135, deadlift: 405, 'bench-press': 225, 'back-squat': 335 });
  it('week 1 press: 65/75/85% x 5 with AMRAP last, then BBB 5x10 at 50%', () => {
    const s = nextSession(t531, st, 'lb');
    const press = s.exercises[0];
    expect(press.exerciseId).toBe('ohp');
    expect(press.sets.filter((x) => x.kind === 'main').map((x) => [x.weight, x.reps, !!x.amrap])).toEqual([[90, 5, false], [100, 5, false], [115, 5, true]]);
    expect(press.sets.filter((x) => x.kind === 'backoff')).toHaveLength(5);
    expect(press.sets.find((x) => x.kind === 'backoff')?.weight).toBe(70);
  });
  it('moves through four weeks then raises training maxes', () => {
    let s = st;
    for (let i = 0; i < 16; i++) s = advance(t531, s, [], 'lb');
    expect(s.week).toBe(0);
    expect(s.cycle).toBe(1);
    expect(s.trainingMax.ohp).toBe(140);
    expect(s.trainingMax.deadlift).toBe(415);
  });
  it('deload week has no AMRAP and no BBB', () => {
    const s = nextSession(t531, { ...st, week: 3 }, 'lb');
    expect(s.exercises[0].sets.some((x) => x.amrap)).toBe(false);
    expect(s.exercises[0].sets.filter((x) => x.kind === 'backoff')).toHaveLength(0);
  });
  it('training max is 90% of estimated max', () => expect(trainingMaxFrom(400, 'lb')).toBe(360));
});

const sets = (exerciseId: string, n: number, weight: number, reps: number): DoneSet[] =>
  Array.from({ length: n }, () => ({ exerciseId, kind: 'main', weight, reps, done: true }));

describe('double progression', () => {
  it('adds weight only when every set reaches the top of the range', () => {
    let st = newProgram('ppl', {}, { 'bench-press': 185 });
    st = advance(ppl, st, sets('bench-press', 4, 185, 10), 'lb');
    expect(st.weights['bench-press']).toBe(190);
    const st2 = advance(ppl, newProgram('ppl', {}, { 'bench-press': 185 }), [...sets('bench-press', 3, 185, 10), ...sets('bench-press', 1, 185, 8)], 'lb');
    expect(st2.weights['bench-press']).toBe(185);
  });
  it('adopts the weight you used when none was set', () => {
    const st = advance(ppl, newProgram('ppl'), sets('ohp', 3, 95, 9), 'lb');
    expect(st.weights.ohp).toBe(95);
  });
  it('cycles push, pull, legs', () => {
    let st = newProgram('ppl');
    st = advance(ppl, st, [], 'lb');
    expect(nextSession(ppl, st, 'lb').title).toBe('Pull');
  });
});

describe('linear progression', () => {
  it('+5 upper, +10 deadlift on success', () => {
    let st = newProgram('beginner-lp', {}, { 'back-squat': 135, 'bench-press': 95, 'barbell-row': 95 });
    st = advance(lp, st, [...sets('back-squat', 3, 135, 5), ...sets('bench-press', 3, 95, 5), ...sets('barbell-row', 3, 95, 5)], 'lb');
    expect(st.weights).toMatchObject({ 'back-squat': 145, 'bench-press': 100, 'barbell-row': 100 });
  });
  it('three misses in a row drops 10%', () => {
    let st = newProgram('beginner-lp', {}, { 'bench-press': 200 });
    const miss = [...sets('bench-press', 2, 200, 5), ...sets('bench-press', 1, 200, 3)];
    for (let i = 0; i < 3; i++) { st = advance(lp, { ...st, dayIndex: 0 }, miss, 'lb'); }
    expect(st.weights['bench-press']).toBe(180);
  });
  it('skip keeps weights', () => {
    const st = skipDay(lp, newProgram('beginner-lp', {}, { ohp: 95 }), 'lb');
    expect(st.dayIndex).toBe(1);
    expect(st.weights.ohp).toBe(95);
  });
});

describe('home swaps', () => {
  const lib = [
    { id: 'back-squat', name: 'Back squat', pattern: 'squat', equipment: 'barbell' },
    { id: 'leg-press', name: 'Leg press', pattern: 'squat', equipment: 'machine' },
    { id: 'goblet-squat', name: 'Goblet squat', pattern: 'squat', equipment: 'dumbbell' },
    { id: 'bodyweight-squat', name: 'Bodyweight squat', pattern: 'squat', equipment: 'bodyweight' },
    { id: 'lat-pulldown', name: 'Lat pulldown', pattern: 'vertical-pull', equipment: 'cable' },
    { id: 'band-pulldown', name: 'Band pulldown', pattern: 'vertical-pull', equipment: 'band' },
  ];
  it('barbell squat becomes goblet squat with dumbbells', () => {
    expect(swapFor(lib[0], lib, ['dumbbell'])?.id).toBe('goblet-squat');
  });
  it('falls back to bodyweight', () => {
    expect(swapFor(lib[1], lib, [])?.id).toBe('bodyweight-squat');
  });
  it('keeps the lift when you have the equipment', () => {
    expect(swapFor(lib[0], lib, ['barbell'])?.id).toBe('back-squat');
  });
  it('prefers the same muscle: face pull becomes band face pull, not a row', () => {
    const lib2 = [
      { id: 'face-pull', name: 'Face pull', pattern: 'horizontal-pull', equipment: 'cable', muscle: 'Shoulders' },
      { id: 'db-row', name: 'One-arm dumbbell row', pattern: 'horizontal-pull', equipment: 'dumbbell', muscle: 'Back' },
      { id: 'band-face-pull', name: 'Band face pull', pattern: 'horizontal-pull', equipment: 'band', muscle: 'Shoulders' },
    ];
    expect(swapFor(lib2[0], lib2, ['dumbbell', 'band'])?.id).toBe('band-face-pull');
  });
  it('cable pulldown becomes band pulldown', () => {
    expect(swapFor(lib[4], lib, ['band'])?.id).toBe('band-pulldown');
  });
});
