/**
 * Creator spaces: fitness creators who market Iron Log get their own page with their branding,
 * their programs and videos, and a discount code for their followers.
 *
 * These two are made-up samples so the pages can be tried. Real creators will come from the
 * server (Supabase table `creators`) so they can be added and edited without an app update.
 */
export type CreatorDay = { name: string; lifts: { exerciseId: string; sets: number; reps: number }[] };
export type CreatorProgram = { id: string; name: string; summary: string; days: CreatorDay[] };
/** Every creator gets the same discount for their followers. Change it here, in one place. */
export const CREATOR_DISCOUNT = 20;

export type Discipline = 'powerlifting' | 'bodybuilding' | 'strongman' | 'olympic' | 'home';
export const DISCIPLINES: { key: Discipline; label: string }[] = [
  { key: 'powerlifting', label: 'Powerlifting' },
  { key: 'bodybuilding', label: 'Bodybuilding' },
  { key: 'strongman', label: 'Strongman' },
  { key: 'olympic', label: 'Olympic lifting' },
  { key: 'home', label: 'Home gym' },
];
export const disciplineLabel = (d: Discipline) => DISCIPLINES.find((x) => x.key === d)?.label ?? d;

export type Creator = {
  slug: string;
  discipline: Discipline;
  name: string;
  handle: string;
  tagline: string;
  bio: string;
  accent: string;
  code: string;
  programs: CreatorProgram[];
  videos: { title: string; url: string }[];
};

export const CREATORS: Creator[] = [
  {
    slug: 'forge-barbell',
    discipline: 'powerlifting',
    name: 'Forge Barbell',
    handle: '@forgebarbell',
    tagline: 'Sample creator',
    bio: 'Strength coach. Squat, bench, deadlift, and the work that builds them. Heavy singles, honest back-offs.',
    accent: '#e0261b',
    code: 'FORGE',
    programs: [
      {
        id: 'forge-peak',
        name: 'Forge 4-day peak',
        summary: 'Heavy top set, then back-offs. Four days, built for a meet or a test day.',
        days: [
          { name: 'Squat', lifts: [{ exerciseId: 'back-squat', sets: 5, reps: 3 }, { exerciseId: 'pause-squat', sets: 3, reps: 5 }, { exerciseId: 'hanging-leg-raise', sets: 3, reps: 12 }] },
          { name: 'Bench', lifts: [{ exerciseId: 'bench-press', sets: 5, reps: 3 }, { exerciseId: 'close-grip-bench', sets: 3, reps: 6 }, { exerciseId: 'pendlay-row', sets: 4, reps: 6 }] },
          { name: 'Deadlift', lifts: [{ exerciseId: 'deadlift', sets: 4, reps: 2 }, { exerciseId: 'deficit-deadlift', sets: 3, reps: 4 }, { exerciseId: 'back-extension', sets: 3, reps: 12 }] },
          { name: 'Press', lifts: [{ exerciseId: 'ohp', sets: 5, reps: 5 }, { exerciseId: 'paused-bench', sets: 3, reps: 5 }, { exerciseId: 'face-pull', sets: 3, reps: 15 }] },
        ],
      },
    ],
    videos: [
      { title: 'Bracing for a heavy squat', url: 'https://www.youtube.com/results?search_query=squat+bracing' },
      { title: 'Setting up the bench arch', url: 'https://www.youtube.com/results?search_query=bench+press+setup' },
    ],
  },
  {
    slug: 'garage-iron',
    discipline: 'home',
    name: 'Garage Iron',
    handle: '@garageiron',
    tagline: 'Sample creator',
    bio: 'Dumbbells, bands and a bench in the garage. Big pump, no commute.',
    accent: '#8a5cd6',
    code: 'GARAGE',
    programs: [
      {
        id: 'garage-ppl',
        name: 'Garage push / pull / legs',
        summary: 'Three days with dumbbells and bands. Run it twice a week for six days.',
        days: [
          { name: 'Push', lifts: [{ exerciseId: 'db-bench', sets: 4, reps: 10 }, { exerciseId: 'seated-db-press', sets: 3, reps: 12 }, { exerciseId: 'band-lateral-raise', sets: 3, reps: 20 }, { exerciseId: 'db-overhead-triceps-ext', sets: 3, reps: 12 }] },
          { name: 'Pull', lifts: [{ exerciseId: 'db-row', sets: 4, reps: 10 }, { exerciseId: 'band-pulldown', sets: 3, reps: 15 }, { exerciseId: 'band-face-pull', sets: 3, reps: 20 }, { exerciseId: 'hammer-curl', sets: 3, reps: 12 }] },
          { name: 'Legs', lifts: [{ exerciseId: 'goblet-squat', sets: 4, reps: 12 }, { exerciseId: 'db-rdl', sets: 4, reps: 10 }, { exerciseId: 'bulgarian-split-squat', sets: 3, reps: 10 }, { exerciseId: 'single-leg-calf-raise', sets: 3, reps: 15 }] },
        ],
      },
    ],
    videos: [
      { title: 'Building a garage gym on a budget', url: 'https://www.youtube.com/results?search_query=budget+garage+gym' },
    ],
  },
  {
    slug: 'mass-assembly',
    discipline: 'bodybuilding',
    name: 'Mass Assembly',
    handle: '@massassembly',
    tagline: 'Sample creator',
    bio: 'Physique coach. Hard sets close to failure, full range, and a mind on the muscle. Size first.',
    accent: '#c9a227',
    code: 'MASS',
    programs: [
      {
        id: 'mass-hit',
        name: 'High-intensity 4-day split',
        summary: 'Few sets, every one taken to failure. Chest/back, legs, shoulders/arms, then repeat.',
        days: [
          { name: 'Chest and back', lifts: [{ exerciseId: 'incline-db-press', sets: 2, reps: 8 }, { exerciseId: 'pec-deck', sets: 2, reps: 10 }, { exerciseId: 'chest-supported-row', sets: 2, reps: 8 }, { exerciseId: 'lat-pulldown', sets: 2, reps: 10 }] },
          { name: 'Legs', lifts: [{ exerciseId: 'hack-squat', sets: 2, reps: 8 }, { exerciseId: 'leg-extension', sets: 2, reps: 12 }, { exerciseId: 'lying-leg-curl', sets: 2, reps: 10 }, { exerciseId: 'standing-calf-raise', sets: 3, reps: 12 }] },
          { name: 'Shoulders and arms', lifts: [{ exerciseId: 'seated-db-press', sets: 2, reps: 8 }, { exerciseId: 'cable-lateral-raise', sets: 2, reps: 15 }, { exerciseId: 'preacher-curl', sets: 2, reps: 10 }, { exerciseId: 'triceps-pushdown', sets: 2, reps: 12 }] },
        ],
      },
    ],
    videos: [{ title: 'Taking a set to true failure', url: 'https://www.youtube.com/results?search_query=training+to+failure+hypertrophy' }],
  },
  {
    slug: 'stone-and-yoke',
    discipline: 'strongman',
    name: 'Stone & Yoke',
    handle: '@stoneandyoke',
    tagline: 'Sample creator',
    bio: 'Strongman coach. Odd objects, heavy carries, and the overhead strength to finish an event.',
    accent: '#2e8b57',
    code: 'STONE',
    programs: [
      {
        id: 'stone-event',
        name: 'Event day plus base',
        summary: 'One event day a week on top of two barbell days. Built for a first strongman show.',
        days: [
          { name: 'Overhead', lifts: [{ exerciseId: 'log-press', sets: 5, reps: 3 }, { exerciseId: 'axle-press', sets: 3, reps: 5 }, { exerciseId: 'push-press', sets: 3, reps: 5 }] },
          { name: 'Deadlift', lifts: [{ exerciseId: 'deadlift', sets: 5, reps: 3 }, { exerciseId: 'rdl', sets: 3, reps: 8 }, { exerciseId: 'shrug', sets: 3, reps: 12 }] },
          { name: 'Events', lifts: [{ exerciseId: 'yoke-carry', sets: 4, reps: 1 }, { exerciseId: 'farmers-carry', sets: 4, reps: 1 }, { exerciseId: 'atlas-stone', sets: 5, reps: 1 }, { exerciseId: 'sandbag-carry', sets: 3, reps: 1 }] },
        ],
      },
    ],
    videos: [{ title: 'Lapping an Atlas stone', url: 'https://www.youtube.com/results?search_query=atlas+stone+technique' }],
  },
  {
    slug: 'split-second',
    discipline: 'olympic',
    name: 'Split Second',
    handle: '@splitsecondlifting',
    tagline: 'Sample creator',
    bio: 'Weightlifting coach. Snatch, clean and jerk, and the squats and pulls behind them. Fast and precise.',
    accent: '#2459c9',
    code: 'SPLIT',
    programs: [
      {
        id: 'split-three',
        name: 'Three-day weightlifting',
        summary: 'Technique work in the classic lifts, then strength. Light, crisp singles and doubles.',
        days: [
          { name: 'Snatch', lifts: [{ exerciseId: 'snatch', sets: 6, reps: 2 }, { exerciseId: 'snatch-pull', sets: 4, reps: 3 }, { exerciseId: 'overhead-squat', sets: 3, reps: 3 }] },
          { name: 'Clean and jerk', lifts: [{ exerciseId: 'clean-and-jerk', sets: 6, reps: 1 }, { exerciseId: 'clean-pull', sets: 4, reps: 3 }, { exerciseId: 'front-squat', sets: 4, reps: 3 }] },
          { name: 'Strength', lifts: [{ exerciseId: 'power-snatch', sets: 4, reps: 2 }, { exerciseId: 'power-clean', sets: 4, reps: 2 }, { exerciseId: 'push-jerk', sets: 4, reps: 2 }, { exerciseId: 'back-squat', sets: 4, reps: 4 }] },
        ],
      },
    ],
    videos: [{ title: 'Snatch positions, start to catch', url: 'https://www.youtube.com/results?search_query=snatch+technique+positions' }],
  },
];

export const getCreator = (slug: string) => CREATORS.find((c) => c.slug === slug);
export const creatorByCode = (code: string) => {
  const c = code.trim().toUpperCase();
  return CREATORS.find((x) => x.code === c);
};
/** Price after the creator discount, as $xx.99 style text. */
export function discounted(price: string, pct = CREATOR_DISCOUNT) {
  const n = Number(price.replace(/[^0-9.]/g, ''));
  return `$${(Math.floor(n * (1 - pct / 100)) + 0.99).toFixed(2)}`;
}
