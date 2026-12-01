export type Unit = 'lb' | 'kg';

export type Plate = { weight: number; color: string; height: number };

// Competition-style colours. Heights are relative (largest plate = 1).
const LB_PLATES: Plate[] = [
  { weight: 55, color: '#e0261b', height: 1 },
  { weight: 45, color: '#2459c9', height: 0.94 },
  { weight: 35, color: '#f2c418', height: 0.82 },
  { weight: 25, color: '#1f9a52', height: 0.7 },
  { weight: 10, color: '#e9e7e2', height: 0.5 },
  { weight: 5, color: '#3b3d42', height: 0.38 },
  { weight: 2.5, color: '#8d939b', height: 0.3 },
];

const KG_PLATES: Plate[] = [
  { weight: 25, color: '#e0261b', height: 1 },
  { weight: 20, color: '#2459c9', height: 0.94 },
  { weight: 15, color: '#f2c418', height: 0.82 },
  { weight: 10, color: '#1f9a52', height: 0.7 },
  { weight: 5, color: '#e9e7e2', height: 0.5 },
  { weight: 2.5, color: '#3b3d42', height: 0.38 },
  { weight: 1.25, color: '#8d939b', height: 0.3 },
];

export const BAR_WEIGHT: Record<Unit, number> = { lb: 45, kg: 20 };

/** Plates for ONE side of the bar, heaviest first. Leftover weight that no plate fits is reported. */
export function platesPerSide(total: number, unit: Unit = 'lb'): { plates: Plate[]; leftover: number } {
  const set = unit === 'lb' ? LB_PLATES : KG_PLATES;
  let side = (total - BAR_WEIGHT[unit]) / 2;
  const plates: Plate[] = [];
  if (side <= 0) return { plates, leftover: 0 };
  for (const p of set) {
    while (side >= p.weight - 1e-6) {
      plates.push(p);
      side -= p.weight;
    }
  }
  return { plates, leftover: Math.round(side * 2 * 100) / 100 };
}

/** Round to the nearest loadable increment (smallest plate pair). */
export function roundToLoadable(weight: number, unit: Unit = 'lb'): number {
  const step = unit === 'lb' ? 5 : 2.5;
  return Math.max(BAR_WEIGHT[unit], Math.round(weight / step) * step);
}
