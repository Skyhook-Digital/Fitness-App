import { describe, expect, it } from 'vitest';
import { EXERCISES } from '../db/exercises';
import { CREATORS, creatorByCode, discounted } from './creators';

describe('creators', () => {
  it('finds a creator by code, any case and spacing', () => {
    expect(creatorByCode(' forge ')?.slug).toBe('forge-barbell');
    expect(creatorByCode('NOPE')).toBeUndefined();
  });
  it('takes the discount off and keeps .99 pricing', () => {
    expect(discounted('$59.99', 20)).toBe('$47.99');
    expect(discounted('$9.99', 15)).toBe('$8.99');
  });
  it('only uses exercises in the library', () => {
    const ids = new Set(EXERCISES.map((e) => e.id));
    for (const c of CREATORS) for (const p of c.programs) for (const d of p.days) for (const l of d.lifts) expect(ids.has(l.exerciseId), l.exerciseId).toBe(true);
  });
  it('covers every discipline', () => {
    expect(new Set(CREATORS.map((c) => c.discipline)).size).toBe(5);
  });
  it('has unique codes', () => {
    expect(new Set(CREATORS.map((c) => c.code)).size).toBe(CREATORS.length);
  });
});
