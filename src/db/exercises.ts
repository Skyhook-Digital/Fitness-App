export type Equipment = 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bodyweight' | 'band' | 'kettlebell' | 'strongman';
export type SeedExercise = { id: string; name: string; muscle: string; pattern: string; equipment: Equipment };

const e = (id: string, name: string, muscle: string, pattern: string, equipment: Equipment): SeedExercise => ({
  id, name, muscle, pattern, equipment,
});

/** Starter library. Pattern links gym and home swaps later (Phase 2). */
export const EXERCISES: SeedExercise[] = [
  // Squat
  e('back-squat', 'Back squat', 'Quads', 'squat', 'barbell'),
  e('front-squat', 'Front squat', 'Quads', 'squat', 'barbell'),
  e('pause-squat', 'Pause squat', 'Quads', 'squat', 'barbell'),
  e('box-squat', 'Box squat', 'Quads', 'squat', 'barbell'),
  e('ssb-squat', 'Safety bar squat', 'Quads', 'squat', 'barbell'),
  e('hack-squat', 'Hack squat', 'Quads', 'squat', 'machine'),
  e('leg-press', 'Leg press', 'Quads', 'squat', 'machine'),
  e('goblet-squat', 'Goblet squat', 'Quads', 'squat', 'dumbbell'),
  e('bulgarian-split-squat', 'Bulgarian split squat', 'Quads', 'lunge', 'dumbbell'),
  e('walking-lunge', 'Walking lunge', 'Quads', 'lunge', 'dumbbell'),
  e('leg-extension', 'Leg extension', 'Quads', 'knee-extension', 'machine'),
  // Hinge
  e('deadlift', 'Deadlift', 'Back', 'hinge', 'barbell'),
  e('sumo-deadlift', 'Sumo deadlift', 'Glutes', 'hinge', 'barbell'),
  e('deficit-deadlift', 'Deficit deadlift', 'Back', 'hinge', 'barbell'),
  e('rdl', 'Romanian deadlift', 'Hamstrings', 'hinge', 'barbell'),
  e('stiff-leg-deadlift', 'Stiff-leg deadlift', 'Hamstrings', 'hinge', 'barbell'),
  e('good-morning', 'Good morning', 'Hamstrings', 'hinge', 'barbell'),
  e('db-rdl', 'Dumbbell RDL', 'Hamstrings', 'hinge', 'dumbbell'),
  e('hip-thrust', 'Hip thrust', 'Glutes', 'hinge', 'barbell'),
  e('lying-leg-curl', 'Lying leg curl', 'Hamstrings', 'knee-flexion', 'machine'),
  e('seated-leg-curl', 'Seated leg curl', 'Hamstrings', 'knee-flexion', 'machine'),
  e('back-extension', 'Back extension', 'Back', 'hinge', 'bodyweight'),
  e('kb-swing', 'Kettlebell swing', 'Glutes', 'hinge', 'kettlebell'),
  // Press
  e('bench-press', 'Bench press', 'Chest', 'horizontal-push', 'barbell'),
  e('paused-bench', 'Paused bench press', 'Chest', 'horizontal-push', 'barbell'),
  e('close-grip-bench', 'Close-grip bench press', 'Triceps', 'horizontal-push', 'barbell'),
  e('incline-bench', 'Incline bench press', 'Chest', 'horizontal-push', 'barbell'),
  e('floor-press', 'Floor press', 'Triceps', 'horizontal-push', 'barbell'),
  e('db-bench', 'Dumbbell bench press', 'Chest', 'horizontal-push', 'dumbbell'),
  e('incline-db-press', 'Incline dumbbell press', 'Chest', 'horizontal-push', 'dumbbell'),
  e('machine-chest-press', 'Machine chest press', 'Chest', 'horizontal-push', 'machine'),
  e('cable-fly', 'Cable fly', 'Chest', 'fly', 'cable'),
  e('pec-deck', 'Pec deck', 'Chest', 'fly', 'machine'),
  e('dip', 'Dip', 'Chest', 'vertical-push', 'bodyweight'),
  e('push-up', 'Push-up', 'Chest', 'horizontal-push', 'bodyweight'),
  e('ohp', 'Overhead press', 'Shoulders', 'vertical-push', 'barbell'),
  e('push-press', 'Push press', 'Shoulders', 'vertical-push', 'barbell'),
  e('seated-db-press', 'Seated dumbbell press', 'Shoulders', 'vertical-push', 'dumbbell'),
  e('lateral-raise', 'Lateral raise', 'Shoulders', 'raise', 'dumbbell'),
  e('cable-lateral-raise', 'Cable lateral raise', 'Shoulders', 'raise', 'cable'),
  e('rear-delt-fly', 'Rear delt fly', 'Shoulders', 'raise', 'dumbbell'),
  // Pull
  e('pull-up', 'Pull-up', 'Back', 'vertical-pull', 'bodyweight'),
  e('chin-up', 'Chin-up', 'Back', 'vertical-pull', 'bodyweight'),
  e('lat-pulldown', 'Lat pulldown', 'Back', 'vertical-pull', 'cable'),
  e('barbell-row', 'Barbell row', 'Back', 'horizontal-pull', 'barbell'),
  e('pendlay-row', 'Pendlay row', 'Back', 'horizontal-pull', 'barbell'),
  e('db-row', 'One-arm dumbbell row', 'Back', 'horizontal-pull', 'dumbbell'),
  e('chest-supported-row', 'Chest-supported row', 'Back', 'horizontal-pull', 'machine'),
  e('seated-cable-row', 'Seated cable row', 'Back', 'horizontal-pull', 'cable'),
  e('t-bar-row', 'T-bar row', 'Back', 'horizontal-pull', 'barbell'),
  e('face-pull', 'Face pull', 'Shoulders', 'horizontal-pull', 'cable'),
  e('band-pull-apart', 'Band pull-apart', 'Shoulders', 'horizontal-pull', 'band'),
  e('shrug', 'Barbell shrug', 'Traps', 'shrug', 'barbell'),
  e('db-shrug', 'Dumbbell shrug', 'Traps', 'shrug', 'dumbbell'),
  // Arms
  e('barbell-curl', 'Barbell curl', 'Biceps', 'curl', 'barbell'),
  e('db-curl', 'Dumbbell curl', 'Biceps', 'curl', 'dumbbell'),
  e('hammer-curl', 'Hammer curl', 'Biceps', 'curl', 'dumbbell'),
  e('preacher-curl', 'Preacher curl', 'Biceps', 'curl', 'machine'),
  e('cable-curl', 'Cable curl', 'Biceps', 'curl', 'cable'),
  e('skull-crusher', 'Skull crusher', 'Triceps', 'extension', 'barbell'),
  e('triceps-pushdown', 'Triceps pushdown', 'Triceps', 'extension', 'cable'),
  e('overhead-triceps-ext', 'Overhead triceps extension', 'Triceps', 'extension', 'cable'),
  // Calves and core
  e('standing-calf-raise', 'Standing calf raise', 'Calves', 'calf', 'machine'),
  e('seated-calf-raise', 'Seated calf raise', 'Calves', 'calf', 'machine'),
  e('hanging-leg-raise', 'Hanging leg raise', 'Abs', 'core', 'bodyweight'),
  e('cable-crunch', 'Cable crunch', 'Abs', 'core', 'cable'),
  e('ab-wheel', 'Ab wheel', 'Abs', 'core', 'bodyweight'),
  e('plank', 'Plank', 'Abs', 'core', 'bodyweight'),
  // Strongman
  e('log-press', 'Log press', 'Shoulders', 'vertical-push', 'strongman'),
  e('axle-press', 'Axle press', 'Shoulders', 'vertical-push', 'strongman'),
  e('yoke-carry', 'Yoke carry', 'Full body', 'carry', 'strongman'),
  e('farmers-carry', "Farmer's carry", 'Grip', 'carry', 'strongman'),
  e('atlas-stone', 'Atlas stone', 'Full body', 'hinge', 'strongman'),
  e('sandbag-carry', 'Sandbag carry', 'Full body', 'carry', 'strongman'),
];

/** Form video: a YouTube search for now; hand-picked video links replace these before launch. */
export function formVideoUrl(name: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`how to ${name} proper form`)}`;
}
