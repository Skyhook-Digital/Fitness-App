import { BAR_WEIGHT, roundToLoadable, type Unit } from './plates';

export type SetKind = 'warmup' | 'main' | 'backoff';

export type LoggedSet = {
  id: string;
  weight: number;
  reps: number;
  kind: SetKind;
  done: boolean;
  completedAt?: number | null;
};

/** Epley estimated 1RM. A single is its own 1RM. */
export function estimate1RM(weight: number, reps: number): number {
  if (reps <= 0 || weight <= 0) return 0;
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
}

/** Sets that count toward PRs: completed, not warm-ups, with real numbers. */
export function countsForPR(s: LoggedSet): boolean {
  return s.done && s.kind !== 'warmup' && s.weight > 0 && s.reps > 0;
}

/** Best weight for each rep count 1..maxReps. A heavier set at more reps also beats lower rep counts. */
export function repPRs(sets: LoggedSet[], maxReps = 10): Map<number, number> {
  const best = new Map<number, number>();
  for (const s of sets) {
    if (!countsForPR(s)) continue;
    for (let r = 1; r <= Math.min(s.reps, maxReps); r++) {
      if ((best.get(r) ?? 0) < s.weight) best.set(r, s.weight);
    }
  }
  return best;
}

export type PRResult = { repPR: boolean; e1rmPR: boolean };

/** Is `candidate` a PR compared with `history` (which must not include it)? */
export function checkPR(candidate: LoggedSet, history: LoggedSet[]): PRResult {
  if (!countsForPR(candidate)) return { repPR: false, e1rmPR: false };
  const prior = history.filter(countsForPR);
  if (prior.length === 0) return { repPR: false, e1rmPR: false }; // first time doing the lift is not a PR
  const atReps = repPRs(prior).get(Math.min(candidate.reps, 10)) ?? 0;
  const bestE1 = Math.max(0, ...prior.map((s) => estimate1RM(s.weight, s.reps)));
  return {
    repPR: candidate.reps <= 10 && candidate.weight > atReps,
    e1rmPR: estimate1RM(candidate.weight, candidate.reps) > bestE1 + 1e-9,
  };
}

/** Warm-up ramp toward a working weight: empty bar, then about 40/60/80%. */
export function warmupRamp(working: number, unit: Unit = 'lb'): { weight: number; reps: number }[] {
  const bar = BAR_WEIGHT[unit];
  if (working <= bar) return [];
  const steps: [number, number][] = [[0, 10], [0.4, 5], [0.6, 3], [0.8, 1]];
  const out: { weight: number; reps: number }[] = [];
  for (const [pct, reps] of steps) {
    const w = pct === 0 ? bar : roundToLoadable(working * pct, unit);
    if (w >= working) continue;
    if (out.length && out[out.length - 1].weight >= w) continue;
    out.push({ weight: w, reps });
  }
  return out;
}

/** Default back-off set: about 12% lighter than the top working set, 3 more reps. */
export function backoffFrom(top: { weight: number; reps: number }, unit: Unit = 'lb') {
  return { weight: roundToLoadable(top.weight * 0.88, unit), reps: top.reps + 3 };
}

/** Total weight moved (weight x reps) across completed non-warm-up sets. */
export function tonnage(sets: LoggedSet[]): number {
  return sets.filter(countsForPR).reduce((t, s) => t + s.weight * s.reps, 0);
}
