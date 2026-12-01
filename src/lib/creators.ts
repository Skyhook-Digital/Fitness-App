/**
 * Creator spaces: fitness creators who market Iron Log get their own page with their branding,
 * their programs and videos, and a discount code for their followers.
 *
 * These two are made-up samples so the pages can be tried. Real creators will come from the
 * server (Supabase table `creators`) so they can be added and edited without an app update.
 */
export type CreatorDay = { name: string; lifts: { exerciseId: string; sets: number; reps: number }[] };
export type CreatorProgram = { id: string; name: string; summary: string; days: CreatorDay[] };
export type Creator = {
  slug: string;
  name: string;
  handle: string;
  tagline: string;
  bio: string;
  accent: string;
  code: string;
  /** Percent off Premium for followers who use the code. */
  discount: number;
  programs: CreatorProgram[];
  videos: { title: string; url: string }[];
};

export const CREATORS: Creator[] = [
  {
    slug: 'forge-barbell',
    name: 'Forge Barbell',
    handle: '@forgebarbell',
    tagline: 'Sample creator: powerlifting',
    bio: 'Strength coach. Squat, bench, deadlift, and the work that builds them. Heavy singles, honest back-offs.',
    accent: '#e0261b',
    code: 'FORGE20',
    discount: 20,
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
    name: 'Garage Iron',
    handle: '@garageiron',
    tagline: 'Sample creator: home gym bodybuilding',
    bio: 'Dumbbells, bands and a bench in the garage. Big pump, no commute.',
    accent: '#2459c9',
    code: 'GARAGE15',
    discount: 15,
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
];

export const getCreator = (slug: string) => CREATORS.find((c) => c.slug === slug);
export const creatorByCode = (code: string) => {
  const c = code.trim().toUpperCase();
  return CREATORS.find((x) => x.code === c);
};
/** Price after a creator's discount, as $xx.99 style text. */
export function discounted(price: string, pct: number) {
  const n = Number(price.replace(/[^0-9.]/g, ''));
  return `$${(Math.floor(n * (1 - pct / 100)) + 0.99).toFixed(2)}`;
}
