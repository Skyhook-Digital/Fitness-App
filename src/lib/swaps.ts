export type Equip = 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bodyweight' | 'band' | 'kettlebell' | 'strongman' | 'other';
export type SwapExercise = { id: string; name: string; pattern: string; equipment: string; muscle?: string };

export const HOME_EQUIPMENT_CHOICES: Equip[] = ['dumbbell', 'kettlebell', 'band', 'barbell', 'bodyweight'];
export const DEFAULT_HOME: Equip[] = ['dumbbell', 'band', 'bodyweight'];

// Preferred substitutes first: free weights keep loading closest to the gym lift.
const PREFERENCE: string[] = ['barbell', 'dumbbell', 'kettlebell', 'band', 'bodyweight', 'machine', 'cable'];

/** Same movement pattern, equipment you have. Returns the original if it already fits, or null if nothing fits. */
export function swapFor(ex: SwapExercise, library: SwapExercise[], have: string[]): SwapExercise | null {
  const ok = new Set([...have, 'bodyweight', 'other']);
  if (ok.has(ex.equipment)) return ex;
  const options = library.filter((x) => x.pattern === ex.pattern && x.id !== ex.id && ok.has(x.equipment));
  // Same target muscle first (face pull stays a rear-delt move), then the closest equipment.
  const score = (x: SwapExercise) => (x.muscle && x.muscle === ex.muscle ? 0 : 100) + PREFERENCE.indexOf(x.equipment);
  options.sort((a, b) => score(a) - score(b));
  return options[0] ?? null;
}
