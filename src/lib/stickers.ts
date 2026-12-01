import type { Unit } from './plates';
import type { PRResult } from './strength';

export type StickerKind = 'rep-pr' | 'e1rm-pr' | 'milestone' | 'level' | 'first-workout';
export type Sticker = { key: string; kind: StickerKind; title: string; subtitle: string; weight?: number };

/** Plate milestones: the classic "plates per side" numbers. */
export const MILESTONES: Record<Unit, number[]> = {
  lb: [135, 225, 315, 405, 495, 585, 675, 765],
  kg: [60, 100, 140, 180, 220, 260, 300, 340],
};

export const plateWord = (w: number, unit: Unit) => {
  const i = MILESTONES[unit].indexOf(w);
  return i >= 0 ? `${i + 1} plate${i ? 's' : ''}` : `${w} ${unit}`;
};

/**
 * Which stickers does this completed set earn? `ownedKeys` holds sticker keys already earned,
 * so each milestone is awarded once per exercise.
 */
export function stickersForSet(opts: {
  exerciseId: string; exerciseName: string; weight: number; reps: number; unit: Unit;
  pr: PRResult; priorBest: number; ownedKeys: Set<string>; date: number;
}): Sticker[] {
  const { exerciseId, exerciseName, weight, reps, unit, pr, priorBest, ownedKeys, date } = opts;
  const out: Sticker[] = [];
  const day = new Date(date).toISOString().slice(0, 10);
  if (pr.repPR) {
    out.push({ key: `rep-pr:${exerciseId}:${reps}:${weight}`, kind: 'rep-pr', title: `${reps}RM PR`, subtitle: `${exerciseName} · ${weight} × ${reps} · ${day}`, weight });
  } else if (pr.e1rmPR) {
    out.push({ key: `e1rm-pr:${exerciseId}:${weight}x${reps}`, kind: 'e1rm-pr', title: 'Strength PR', subtitle: `${exerciseName} · ${weight} × ${reps} · ${day}`, weight });
  }
  // Highest milestone crossed by this set that wasn't reached before.
  const crossed = MILESTONES[unit].filter((m) => weight >= m && priorBest < m && !ownedKeys.has(`milestone:${exerciseId}:${m}`));
  const top = crossed.at(-1);
  if (top !== undefined) {
    out.push({ key: `milestone:${exerciseId}:${top}`, kind: 'milestone', title: plateWord(top, unit).toUpperCase(), subtitle: `First ${top} ${unit} ${exerciseName.toLowerCase()} · ${day}`, weight: top });
  }
  return out;
}

const CHEERS = [
  'Chalk up. That one goes in the book.',
  'Heavier than you have ever moved it. Earned.',
  'New number. Same work ethic. Keep stacking.',
  'That is what the reps were for.',
  'Strong is a habit. Today proved it.',
];
/** A short, non-cheesy congrats line, stable for a given sticker. */
export function cheer(key: string): string {
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return CHEERS[h % CHEERS.length];
}
