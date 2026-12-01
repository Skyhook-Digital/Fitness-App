import { BAR_WEIGHT, roundToLoadable, type Unit } from './plates';
import type { SetKind } from './strength';

/** How a slot's sets are prescribed and progressed. */
export type Scheme =
  | { type: '531'; lift: string } // 5/3/1 main work off the lift's training max
  | { type: 'bbb'; lift: string } // Boring But Big: 5 x 10 at 50% of the training max
  | { type: 'double'; sets: number; low: number; high: number } // double progression in a rep range
  | { type: 'linear'; sets: number; reps: number }; // add weight every session

export type Slot = { exerciseId: string; scheme: Scheme };
export type Day = { name: string; slots: Slot[] };
export type Template = {
  id: string; name: string; style: string; summary: string; level: string; daysPerWeek: string;
  days: Day[]; trainingMaxLifts?: string[]; weekCycle?: number;
};

const dbl = (exerciseId: string, sets: number, low: number, high: number): Slot => ({ exerciseId, scheme: { type: 'double', sets, low, high } });
const lin = (exerciseId: string, sets: number, reps: number): Slot => ({ exerciseId, scheme: { type: 'linear', sets, reps } });
const main531 = (lift: string): Slot[] => [{ exerciseId: lift, scheme: { type: '531', lift } }, { exerciseId: lift, scheme: { type: 'bbb', lift } }];

export const TEMPLATES: Template[] = [
  {
    id: 'beginner-lp', name: 'Beginner linear progression', style: 'Strength', level: 'New lifters', daysPerWeek: '3 days',
    summary: 'Two alternating full-body days. Add weight every session you hit all your reps.',
    days: [
      { name: 'Day A', slots: [lin('back-squat', 3, 5), lin('bench-press', 3, 5), lin('barbell-row', 3, 5)] },
      { name: 'Day B', slots: [lin('back-squat', 3, 5), lin('ohp', 3, 5), lin('deadlift', 1, 5)] },
    ],
  },
  {
    id: '531-bbb', name: '5/3/1 Boring But Big', style: 'Powerlifting', level: 'Intermediate', daysPerWeek: '4 days', weekCycle: 4,
    summary: 'Wave loading off a training max: 5s week, 3s week, 5/3/1 week, deload. Then 5 x 10 for size.',
    trainingMaxLifts: ['ohp', 'deadlift', 'bench-press', 'back-squat'],
    days: [
      { name: 'Press day', slots: [...main531('ohp'), dbl('chin-up', 5, 6, 10), dbl('face-pull', 3, 15, 20)] },
      { name: 'Deadlift day', slots: [...main531('deadlift'), dbl('hanging-leg-raise', 3, 10, 15), dbl('lying-leg-curl', 3, 10, 15)] },
      { name: 'Bench day', slots: [...main531('bench-press'), dbl('db-row', 5, 8, 12), dbl('triceps-pushdown', 3, 10, 15)] },
      { name: 'Squat day', slots: [...main531('back-squat'), dbl('walking-lunge', 3, 10, 12), dbl('ab-wheel', 3, 8, 15)] },
    ],
  },
  {
    id: 'ppl', name: 'Push / Pull / Legs', style: 'Bodybuilding', level: 'All levels', daysPerWeek: '3 or 6 days',
    summary: 'Classic split. Each lift has a rep range: beat the top of it on every set and the weight goes up.',
    days: [
      { name: 'Push', slots: [dbl('bench-press', 4, 6, 10), dbl('ohp', 3, 8, 12), dbl('incline-db-press', 3, 8, 12), dbl('lateral-raise', 4, 12, 20), dbl('triceps-pushdown', 3, 10, 15)] },
      { name: 'Pull', slots: [dbl('barbell-row', 4, 6, 10), dbl('lat-pulldown', 3, 8, 12), dbl('seated-cable-row', 3, 10, 15), dbl('face-pull', 3, 15, 20), dbl('db-curl', 3, 10, 15)] },
      { name: 'Legs', slots: [dbl('back-squat', 4, 6, 10), dbl('rdl', 3, 8, 12), dbl('leg-press', 3, 10, 15), dbl('lying-leg-curl', 3, 10, 15), dbl('standing-calf-raise', 4, 10, 15)] },
    ],
  },
  {
    id: 'upper-lower', name: 'Upper / Lower', style: 'Powerbuilding', level: 'Intermediate', daysPerWeek: '4 days',
    summary: 'Heavy compound work early in each session, then hypertrophy work in higher rep ranges.',
    days: [
      { name: 'Upper A', slots: [dbl('bench-press', 4, 4, 6), dbl('barbell-row', 4, 6, 10), dbl('ohp', 3, 8, 12), dbl('lat-pulldown', 3, 10, 12), dbl('db-curl', 3, 10, 15)] },
      { name: 'Lower A', slots: [dbl('back-squat', 4, 4, 6), dbl('rdl', 3, 8, 10), dbl('leg-press', 3, 10, 12), dbl('lying-leg-curl', 3, 10, 15), dbl('standing-calf-raise', 4, 10, 15)] },
      { name: 'Upper B', slots: [dbl('incline-bench', 4, 6, 10), dbl('chest-supported-row', 4, 8, 12), dbl('seated-db-press', 3, 8, 12), dbl('pull-up', 3, 6, 10), dbl('lateral-raise', 3, 12, 20)] },
      { name: 'Lower B', slots: [dbl('deadlift', 3, 3, 5), dbl('front-squat', 3, 6, 8), dbl('bulgarian-split-squat', 3, 8, 12), dbl('seated-leg-curl', 3, 10, 15), dbl('seated-calf-raise', 4, 12, 20)] },
    ],
  },
];

export const getTemplate = (id: string) => TEMPLATES.find((t) => t.id === id);

/** Where you are in a program and what it remembers between sessions. */
export type ProgramState = {
  templateId: string;
  dayIndex: number;
  week: number; // 0-based week within the 5/3/1 cycle; counts up for other programs
  cycle: number;
  trainingMax: Record<string, number>;
  weights: Record<string, number>; // working weight per exercise for double and linear progression
  fails: Record<string, number>; // missed sessions in a row, for linear progression resets
};

export const newProgram = (templateId: string, trainingMax: Record<string, number> = {}, weights: Record<string, number> = {}): ProgramState => ({
  templateId, dayIndex: 0, week: 0, cycle: 0, trainingMax, weights, fails: {},
});

/** 5/3/1 percentages and reps by week; the last set of weeks 1-3 is "as many reps as possible". */
export const WAVE: { pct: number; reps: number }[][] = [
  [{ pct: 0.65, reps: 5 }, { pct: 0.75, reps: 5 }, { pct: 0.85, reps: 5 }],
  [{ pct: 0.7, reps: 3 }, { pct: 0.8, reps: 3 }, { pct: 0.9, reps: 3 }],
  [{ pct: 0.75, reps: 5 }, { pct: 0.85, reps: 3 }, { pct: 0.95, reps: 1 }],
  [{ pct: 0.4, reps: 5 }, { pct: 0.5, reps: 5 }, { pct: 0.6, reps: 5 }],
];

export type PlannedSet = { kind: SetKind; weight: number; reps: number; amrap?: boolean };
export type PlannedExercise = { exerciseId: string; plan: string; sets: PlannedSet[] };
export type Session = { title: string; dayIndex: number; week: number; exercises: PlannedExercise[] };

const pctLabel = (p: number) => `${Math.round(p * 100)}%`;

export function planSlot(slot: Slot, st: ProgramState, unit: Unit): PlannedExercise {
  const s = slot.scheme;
  const w = st.weights[slot.exerciseId] ?? 0;
  switch (s.type) {
    case '531': {
      const tm = st.trainingMax[s.lift] ?? 0;
      const wave = WAVE[st.week % 4];
      const deload = st.week % 4 === 3;
      return {
        exerciseId: slot.exerciseId,
        plan: deload ? 'Deload: 3 easy sets of 5' : `${wave.map((x) => x.reps).join('/')}${'+'} at ${wave.map((x) => pctLabel(x.pct)).join(', ')} of TM ${tm}`,
        sets: wave.map((x, i) => ({ kind: 'main' as const, weight: roundToLoadable(tm * x.pct, unit), reps: x.reps, amrap: !deload && i === 2 })),
      };
    }
    case 'bbb': {
      const tm = st.trainingMax[s.lift] ?? 0;
      if (st.week % 4 === 3) return { exerciseId: slot.exerciseId, plan: 'No BBB on deload week', sets: [] };
      return { exerciseId: slot.exerciseId, plan: `Boring But Big: 5 × 10 at 50%`, sets: Array.from({ length: 5 }, () => ({ kind: 'backoff' as const, weight: roundToLoadable(tm * 0.5, unit), reps: 10 })) };
    }
    case 'double':
      return { exerciseId: slot.exerciseId, plan: `${s.sets} × ${s.low}-${s.high}${w ? '' : ', pick a starting weight'}`, sets: Array.from({ length: s.sets }, () => ({ kind: 'main' as const, weight: w, reps: s.low })) };
    case 'linear':
      return { exerciseId: slot.exerciseId, plan: `${s.sets} × ${s.reps}${w ? '' : ', pick a starting weight'}`, sets: Array.from({ length: s.sets }, () => ({ kind: 'main' as const, weight: w, reps: s.reps })) };
  }
}

/** The next session to train, with weights filled in. */
export function nextSession(t: Template, st: ProgramState, unit: Unit): Session {
  const day = t.days[st.dayIndex % t.days.length];
  const byExercise = new Map<string, PlannedExercise>();
  for (const slot of day.slots) {
    const p = planSlot(slot, st, unit);
    const prev = byExercise.get(slot.exerciseId);
    // 5/3/1 main sets and BBB sets for the same lift become one exercise in the log.
    if (prev) byExercise.set(slot.exerciseId, { ...prev, plan: `${prev.plan}. ${p.plan}`, sets: [...prev.sets, ...p.sets] });
    else byExercise.set(slot.exerciseId, p);
  }
  return { title: day.name, dayIndex: st.dayIndex, week: st.week, exercises: [...byExercise.values()] };
}

export type DoneSet = { exerciseId: string; kind: SetKind; weight: number; reps: number; done: boolean };

const incFor = (exerciseId: string, unit: Unit) => {
  const lower = /squat|deadlift|leg-press|hip-thrust|rdl/.test(exerciseId);
  return unit === 'lb' ? (lower ? 10 : 5) : lower ? 5 : 2.5;
};

/** Apply what was actually lifted, then move to the next day. Returns a new state. */
export function advance(t: Template, st: ProgramState, results: DoneSet[], unit: Unit): ProgramState {
  const next: ProgramState = { ...st, weights: { ...st.weights }, fails: { ...st.fails }, trainingMax: { ...st.trainingMax } };
  const day = t.days[st.dayIndex % t.days.length];
  for (const slot of day.slots) {
    const s = slot.scheme;
    const sets = results.filter((r) => r.exerciseId === slot.exerciseId && r.kind === 'main' && r.done && r.weight > 0);
    if (s.type !== 'double' && s.type !== 'linear') continue;
    if (!sets.length) continue;
    const used = Math.max(...sets.map((r) => r.weight));
    const current = next.weights[slot.exerciseId] || used;
    if (s.type === 'double') {
      const allTop = sets.length >= s.sets && sets.every((r) => r.reps >= s.high);
      next.weights[slot.exerciseId] = allTop ? roundToLoadable(current + (unit === 'lb' ? 5 : 2.5), unit) : current;
    } else {
      const allReps = sets.length >= s.sets && sets.every((r) => r.reps >= s.reps);
      if (allReps) {
        next.weights[slot.exerciseId] = current + incFor(slot.exerciseId, unit);
        next.fails[slot.exerciseId] = 0;
      } else {
        const f = (next.fails[slot.exerciseId] ?? 0) + 1;
        next.fails[slot.exerciseId] = f >= 3 ? 0 : f;
        next.weights[slot.exerciseId] = f >= 3 ? Math.max(BAR_WEIGHT[unit], roundToLoadable(current * 0.9, unit)) : current;
      }
    }
  }
  next.dayIndex = st.dayIndex + 1;
  if (next.dayIndex >= t.days.length) {
    next.dayIndex = 0;
    next.week = st.week + 1;
    if (t.weekCycle && next.week >= t.weekCycle) {
      next.week = 0;
      next.cycle = st.cycle + 1;
      for (const lift of t.trainingMaxLifts ?? []) {
        if (next.trainingMax[lift]) next.trainingMax[lift] += incFor(lift, unit);
      }
    }
  }
  return next;
}

/** Skip a day without changing any weights. */
export const skipDay = (t: Template, st: ProgramState, unit: Unit) => advance({ ...t, days: t.days.map((d) => ({ ...d, slots: [] })) }, st, [], unit);

/** 5/3/1 training max: 90% of your estimated max. */
export const trainingMaxFrom = (e1rm: number, unit: Unit) => roundToLoadable(e1rm * 0.9, unit);
