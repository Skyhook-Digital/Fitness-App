import type { Unit } from './plates';

export type Sex = 'male' | 'female';
export const LEVELS = ['Beginner', 'Novice', 'Intermediate', 'Advanced', 'Elite'] as const;
export type Level = (typeof LEVELS)[number];

/**
 * Iron Log's own strength standards: estimated 1RM as a multiple of bodyweight
 * needed to reach Novice, Intermediate, Advanced and Elite. Below Novice is Beginner.
 * Simple ratio model, roughly in line with common published standards; to be refined with real data.
 */
const STANDARDS: Record<string, Record<Sex, [number, number, number, number]>> = {
  'back-squat': { male: [1.25, 1.5, 2.0, 2.5], female: [0.75, 1.1, 1.5, 2.0] },
  'front-squat': { male: [1.0, 1.25, 1.65, 2.05], female: [0.6, 0.9, 1.25, 1.65] },
  'bench-press': { male: [0.75, 1.0, 1.5, 1.9], female: [0.5, 0.7, 1.0, 1.3] },
  deadlift: { male: [1.5, 2.0, 2.5, 3.0], female: [1.0, 1.3, 1.75, 2.3] },
  'sumo-deadlift': { male: [1.5, 2.0, 2.5, 3.0], female: [1.0, 1.3, 1.75, 2.3] },
  ohp: { male: [0.55, 0.7, 0.95, 1.2], female: [0.35, 0.5, 0.7, 0.9] },
  'barbell-row': { male: [0.75, 1.0, 1.35, 1.7], female: [0.45, 0.65, 0.9, 1.15] },
};

export const hasStandard = (exerciseId: string) => exerciseId in STANDARDS;

export type LevelResult = {
  level: Level;
  index: number; // 0..4
  ratio: number; // e1RM / bodyweight
  next: { level: Level; weight: number } | null; // e1RM needed for the next level, rounded up to the loadable step
};

export function strengthLevel(exerciseId: string, e1rm: number, bodyweight: number, sex: Sex, unit: Unit = 'lb'): LevelResult | null {
  const std = STANDARDS[exerciseId]?.[sex];
  if (!std || bodyweight <= 0 || e1rm <= 0) return null;
  const ratio = e1rm / bodyweight;
  let index = 0;
  std.forEach((t, i) => { if (ratio >= t) index = i + 1; });
  const step = unit === 'lb' ? 5 : 2.5;
  const next = index < 4 ? { level: LEVELS[index + 1], weight: Math.ceil((std[index] * bodyweight) / step) * step } : null;
  return { level: LEVELS[index], index, ratio, next };
}
