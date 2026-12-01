import type { SQLiteDatabase } from './sqlite';
import type { LoggedSet, SetKind } from '../lib/strength';
import { advance, getTemplate, nextSession, skipDay, type ProgramState, type Session } from '../lib/programs';
import { DEFAULT_HOME, swapFor } from '../lib/swaps';

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export type Exercise = { id: string; name: string; muscle: string; pattern: string; equipment: string };
export type Workout = { id: string; title: string; location: 'gym' | 'home'; started_at: number; ended_at: number | null; notes: string | null; program_id?: string | null };
export type SetRow = {
  id: string; workout_exercise_id: string; kind: SetKind; position: number;
  weight: number; reps: number; rpe: number | null; done: number; note: string | null; completed_at: number | null;
};
export type WorkoutExercise = { id: string; workout_id: string; exercise_id: string; position: number; name: string; plan: string | null; equipment: string };
export type WorkoutSummary = Workout & { set_count: number; volume: number; exercises: string | null };

export const toLogged = (r: SetRow): LoggedSet => ({
  id: r.id, weight: r.weight, reps: r.reps, kind: r.kind, done: r.done === 1, completedAt: r.completed_at,
});

// Exercises
export const listExercises = (db: SQLiteDatabase, search = '') =>
  db.getAllAsync<Exercise>(
    'SELECT id, name, muscle, pattern, equipment FROM exercises WHERE name LIKE ? ORDER BY name',
    `%${search}%`,
  );
export const getExercise = (db: SQLiteDatabase, id: string) =>
  db.getFirstAsync<Exercise>('SELECT id, name, muscle, pattern, equipment FROM exercises WHERE id = ?', id);
export async function addCustomExercise(db: SQLiteDatabase, name: string, muscle: string) {
  const id = `custom-${newId()}`;
  await db.runAsync(
    "INSERT INTO exercises (id, name, muscle, pattern, equipment, is_custom) VALUES (?, ?, ?, 'other', 'other', 1)",
    id, name.trim(), muscle,
  );
  return id;
}

// Workouts
export async function startWorkout(db: SQLiteDatabase, title: string, location: 'gym' | 'home' = 'gym') {
  const id = newId();
  await db.runAsync('INSERT INTO workouts (id, title, location, started_at) VALUES (?, ?, ?, ?)', id, title, location, Date.now());
  return id;
}
export const getWorkout = (db: SQLiteDatabase, id: string) =>
  db.getFirstAsync<Workout>('SELECT * FROM workouts WHERE id = ?', id);
export const getActiveWorkout = (db: SQLiteDatabase) =>
  db.getFirstAsync<Workout>('SELECT * FROM workouts WHERE ended_at IS NULL ORDER BY started_at DESC LIMIT 1');
export const finishWorkout = (db: SQLiteDatabase, id: string) =>
  db.runAsync('UPDATE workouts SET ended_at = ? WHERE id = ?', Date.now(), id);
export const updateWorkout = (db: SQLiteDatabase, id: string, title: string, location: 'gym' | 'home') =>
  db.runAsync('UPDATE workouts SET title = ?, location = ? WHERE id = ?', title, location, id);
export const deleteWorkout = (db: SQLiteDatabase, id: string) => db.runAsync('DELETE FROM workouts WHERE id = ?', id);

export const listWorkoutsSince = (db: SQLiteDatabase, since: number) =>
  db.getAllAsync<WorkoutSummary>(
    `SELECT w.*,
       (SELECT COUNT(*) FROM sets s JOIN workout_exercises we ON we.id = s.workout_exercise_id
          WHERE we.workout_id = w.id AND s.done = 1 AND s.kind != 'warmup') AS set_count,
       (SELECT COALESCE(SUM(s.weight * s.reps), 0) FROM sets s JOIN workout_exercises we ON we.id = s.workout_exercise_id
          WHERE we.workout_id = w.id AND s.done = 1 AND s.kind != 'warmup') AS volume,
       (SELECT GROUP_CONCAT(e.name, ', ') FROM workout_exercises we JOIN exercises e ON e.id = we.exercise_id
          WHERE we.workout_id = w.id ORDER BY we.position) AS exercises
     FROM workouts w WHERE w.started_at >= ? ORDER BY w.started_at DESC`,
    since,
  );

// Exercises inside a workout
export const listWorkoutExercises = (db: SQLiteDatabase, workoutId: string) =>
  db.getAllAsync<WorkoutExercise>(
    `SELECT we.*, e.name, e.equipment FROM workout_exercises we JOIN exercises e ON e.id = we.exercise_id
     WHERE we.workout_id = ? ORDER BY we.position`,
    workoutId,
  );
export async function addExerciseToWorkout(db: SQLiteDatabase, workoutId: string, exerciseId: string) {
  const id = newId();
  const row = await db.getFirstAsync<{ n: number }>('SELECT COALESCE(MAX(position), -1) + 1 AS n FROM workout_exercises WHERE workout_id = ?', workoutId);
  await db.runAsync('INSERT INTO workout_exercises (id, workout_id, exercise_id, position) VALUES (?, ?, ?, ?)', id, workoutId, exerciseId, row?.n ?? 0);
  return id;
}
export const removeWorkoutExercise = (db: SQLiteDatabase, id: string) =>
  db.runAsync('DELETE FROM workout_exercises WHERE id = ?', id);

// Sets
const KIND_ORDER = "CASE kind WHEN 'warmup' THEN 0 WHEN 'main' THEN 1 ELSE 2 END";
export const listSets = (db: SQLiteDatabase, workoutExerciseId: string) =>
  db.getAllAsync<SetRow>(`SELECT * FROM sets WHERE workout_exercise_id = ? ORDER BY ${KIND_ORDER}, position`, workoutExerciseId);
export async function addSet(db: SQLiteDatabase, weId: string, kind: SetKind, weight: number, reps: number) {
  const id = newId();
  const row = await db.getFirstAsync<{ n: number }>('SELECT COALESCE(MAX(position), -1) + 1 AS n FROM sets WHERE workout_exercise_id = ? AND kind = ?', weId, kind);
  await db.runAsync('INSERT INTO sets (id, workout_exercise_id, kind, position, weight, reps) VALUES (?, ?, ?, ?, ?, ?)', id, weId, kind, row?.n ?? 0, weight, reps);
  return id;
}
export const updateSet = (db: SQLiteDatabase, id: string, f: { weight: number; reps: number; rpe: number | null; note: string | null }) =>
  db.runAsync('UPDATE sets SET weight = ?, reps = ?, rpe = ?, note = ? WHERE id = ?', f.weight, f.reps, f.rpe, f.note, id);
export const setDone = (db: SQLiteDatabase, id: string, done: boolean) =>
  db.runAsync('UPDATE sets SET done = ?, completed_at = ? WHERE id = ?', done ? 1 : 0, done ? Date.now() : null, id);
export const deleteSet = (db: SQLiteDatabase, id: string) => db.runAsync('DELETE FROM sets WHERE id = ?', id);

/** Every set ever logged for an exercise, oldest first, with when it happened. */
export type HistorySet = SetRow & { started_at: number; workout_id: string; title: string };
export const exerciseHistory = (db: SQLiteDatabase, exerciseId: string) =>
  db.getAllAsync<HistorySet>(
    `SELECT s.*, w.started_at, w.id AS workout_id, w.title FROM sets s
     JOIN workout_exercises we ON we.id = s.workout_exercise_id
     JOIN workouts w ON w.id = we.workout_id
     WHERE we.exercise_id = ? ORDER BY w.started_at, ${KIND_ORDER.replace(/kind/g, 's.kind')}, s.position`,
    exerciseId,
  );

/** The last time this exercise was done, before the given workout: used to prefill sets. */
export const lastSessionSets = (db: SQLiteDatabase, exerciseId: string, beforeWorkoutId: string) =>
  db.getAllAsync<SetRow>(
    `SELECT s.* FROM sets s WHERE s.workout_exercise_id = (
       SELECT we.id FROM workout_exercises we JOIN workouts w ON w.id = we.workout_id
       WHERE we.exercise_id = ? AND w.id != ? AND EXISTS (SELECT 1 FROM sets x WHERE x.workout_exercise_id = we.id AND x.done = 1)
       ORDER BY w.started_at DESC LIMIT 1)
     ORDER BY ${KIND_ORDER}, s.position`,
    exerciseId, beforeWorkoutId,
  );

// Settings
export async function getUnit(db: SQLiteDatabase): Promise<'lb' | 'kg'> {
  const r = await db.getFirstAsync<{ value: string }>("SELECT value FROM settings WHERE key = 'unit'");
  return r?.value === 'kg' ? 'kg' : 'lb';
}
export const setUnit = (db: SQLiteDatabase, unit: 'lb' | 'kg') =>
  db.runAsync("INSERT INTO settings (key, value) VALUES ('unit', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", unit);

// Profile (for strength levels)
export type Profile = { bodyweight: number; sex: 'male' | 'female' | null };
export async function getProfile(db: SQLiteDatabase): Promise<Profile> {
  const rows = await db.getAllAsync<{ key: string; value: string }>("SELECT key, value FROM settings WHERE key IN ('bodyweight','sex')");
  const m = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return { bodyweight: Number(m.bodyweight) || 0, sex: m.sex === 'male' || m.sex === 'female' ? m.sex : null };
}
export const setSetting = (db: SQLiteDatabase, key: string, value: string) =>
  db.runAsync('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, value);

export async function getSetting(db: SQLiteDatabase, key: string): Promise<string | null> {
  return (await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key))?.value ?? null;
}
/** How the lifter chose to train at sign-up. Programs show up only for 'program'. */
export type TrainStyle = 'own' | 'program' | 'log';
export type Plan = 'basic' | 'premium';
export async function getPlan(db: SQLiteDatabase): Promise<Plan> {
  return (await getSetting(db, 'plan')) === 'premium' ? 'premium' : 'basic';
}
/** Wipes everything on this phone: used by Delete account. Exercises reseed on next launch. */
export async function wipeLocalData(db: SQLiteDatabase) {
  await db.execAsync('DELETE FROM sets; DELETE FROM workout_exercises; DELETE FROM workouts; DELETE FROM stickers; DELETE FROM programs; DELETE FROM routines; DELETE FROM settings; DELETE FROM exercises WHERE is_custom = 1;');
}

// Stickers
export type StickerRow = { key: string; kind: string; title: string; subtitle: string; weight: number | null; exercise_id: string | null; set_id: string | null; earned_at: number };
export const listStickers = (db: SQLiteDatabase) => db.getAllAsync<StickerRow>('SELECT * FROM stickers ORDER BY earned_at DESC');
export async function stickerKeys(db: SQLiteDatabase): Promise<Set<string>> {
  return new Set((await db.getAllAsync<{ key: string }>('SELECT key FROM stickers')).map((r) => r.key));
}
/** Saves a sticker; returns false if it was already earned. */
export async function awardSticker(db: SQLiteDatabase, s: { key: string; kind: string; title: string; subtitle: string; weight?: number }, exerciseId: string, setId: string) {
  const r = await db.runAsync(
    'INSERT OR IGNORE INTO stickers (key, kind, title, subtitle, weight, exercise_id, set_id, earned_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    s.key, s.kind, s.title, s.subtitle, s.weight ?? null, exerciseId, setId, Date.now(),
  );
  return r.changes > 0;
}
/** Unticking a set takes back the stickers it earned. */
export const revokeStickersForSet = (db: SQLiteDatabase, setId: string) => db.runAsync('DELETE FROM stickers WHERE set_id = ?', setId);

// Programs

export type ProgramRow = { id: string; template_id: string; state: string; active: number; started_at: number };
export async function getActiveProgram(db: SQLiteDatabase): Promise<{ id: string; state: ProgramState } | null> {
  const r = await db.getFirstAsync<ProgramRow>('SELECT * FROM programs WHERE active = 1 ORDER BY started_at DESC LIMIT 1');
  return r ? { id: r.id, state: JSON.parse(r.state) as ProgramState } : null;
}
export async function startProgram(db: SQLiteDatabase, state: ProgramState) {
  await db.runAsync('UPDATE programs SET active = 0 WHERE active = 1');
  const id = newId();
  await db.runAsync('INSERT INTO programs (id, template_id, state, active, started_at) VALUES (?, ?, ?, 1, ?)', id, state.templateId, JSON.stringify(state), Date.now());
  return id;
}
export const saveProgramState = (db: SQLiteDatabase, id: string, state: ProgramState) =>
  db.runAsync('UPDATE programs SET state = ? WHERE id = ?', JSON.stringify(state), id);
export const endProgram = (db: SQLiteDatabase, id: string) => db.runAsync('UPDATE programs SET active = 0 WHERE id = ?', id);

export async function getHomeEquipment(db: SQLiteDatabase): Promise<string[]> {
  const r = await db.getFirstAsync<{ value: string }>("SELECT value FROM settings WHERE key = 'home_equipment'");
  return r ? (JSON.parse(r.value) as string[]) : DEFAULT_HOME;
}

/** The program's next session, with gym lifts swapped for home ones when training at home. */
export async function plannedSession(db: SQLiteDatabase, state: ProgramState, location: 'gym' | 'home'): Promise<(Session & { swapped: Record<string, string> }) | null> {
  const t = getTemplate(state.templateId);
  if (!t) return null;
  const unit = await getUnit(db);
  const s = nextSession(t, state, unit);
  const swapped: Record<string, string> = {};
  if (location === 'home') {
    const lib = await db.getAllAsync<Exercise>('SELECT id, name, muscle, pattern, equipment FROM exercises');
    const have = await getHomeEquipment(db);
    s.exercises = s.exercises.map((p) => {
      const ex = lib.find((x) => x.id === p.exerciseId);
      const sw = ex ? swapFor(ex, lib, have) : null;
      if (!sw || sw.id === p.exerciseId) return p;
      swapped[sw.id] = p.exerciseId;
      // A swapped lift has its own weight history: start from what the program remembers for it, if anything.
      const w = state.weights[sw.id] ?? 0;
      return { exerciseId: sw.id, plan: `${p.plan.replace(/ at .*of TM \d+/, '')} (home swap for ${ex!.name})`, sets: p.sets.map((x) => ({ ...x, weight: w })) };
    });
  }
  return { ...s, swapped };
}

/** Creates the workout for the program's next day and fills in every planned set. */
export async function startProgramWorkout(db: SQLiteDatabase, programId: string, state: ProgramState, location: 'gym' | 'home') {
  const s = await plannedSession(db, state, location);
  if (!s) throw new Error('Unknown program');
  const t = getTemplate(state.templateId)!;
  const id = newId();
  await db.runAsync(
    'INSERT INTO workouts (id, title, location, started_at, program_id, program_day) VALUES (?, ?, ?, ?, ?, ?)',
    id, `${s.title} · ${t.name}`, location, Date.now(), programId, state.dayIndex,
  );
  for (const ex of s.exercises) {
    const weId = await addExerciseToWorkout(db, id, ex.exerciseId);
    await db.runAsync('UPDATE workout_exercises SET plan = ? WHERE id = ?', ex.plan, weId);
    for (const set of ex.sets) await addSet(db, weId, set.kind, set.weight, set.reps);
  }
  return id;
}

/** On finishing a program workout: apply progression once and move to the next day. */
export async function completeProgramWorkout(db: SQLiteDatabase, workoutId: string) {
  const w = await db.getFirstAsync<{ program_id: string | null; program_day: number | null; program_advanced: number }>(
    'SELECT program_id, program_day, program_advanced FROM workouts WHERE id = ?', workoutId);
  if (!w?.program_id || w.program_advanced) return;
  const prog = await getActiveProgram(db);
  if (!prog || prog.id !== w.program_id || prog.state.dayIndex !== w.program_day) return;
  const t = getTemplate(prog.state.templateId);
  if (!t) return;
  const rows = await db.getAllAsync<{ exercise_id: string; kind: SetRow['kind']; weight: number; reps: number; done: number }>(
    `SELECT we.exercise_id, s.kind, s.weight, s.reps, s.done FROM sets s JOIN workout_exercises we ON we.id = s.workout_exercise_id WHERE we.workout_id = ?`, workoutId);
  const next = advance(t, prog.state, rows.map((r) => ({ exerciseId: r.exercise_id, kind: r.kind, weight: r.weight, reps: r.reps, done: r.done === 1 })), await getUnit(db));
  await saveProgramState(db, prog.id, next);
  await db.runAsync('UPDATE workouts SET program_advanced = 1 WHERE id = ?', workoutId);
}

export async function skipProgramDay(db: SQLiteDatabase, programId: string, state: ProgramState) {
  const t = getTemplate(state.templateId);
  if (t) await saveProgramState(db, programId, skipDay(t, state, await getUnit(db)));
}

/** Best estimated 1RM and most recent top working weight for an exercise, for prefilling a program. */
export async function liftSnapshot(db: SQLiteDatabase, exerciseId: string): Promise<{ e1rm: number; lastTop: number }> {
  const rows = await db.getAllAsync<{ weight: number; reps: number; started_at: number }>(
    `SELECT s.weight, s.reps, w.started_at FROM sets s JOIN workout_exercises we ON we.id = s.workout_exercise_id
     JOIN workouts w ON w.id = we.workout_id WHERE we.exercise_id = ? AND s.done = 1 AND s.kind != 'warmup' AND s.weight > 0 AND s.reps > 0`,
    exerciseId);
  if (!rows.length) return { e1rm: 0, lastTop: 0 };
  const e1rm = Math.max(...rows.map((r) => (r.reps === 1 ? r.weight : r.weight * (1 + r.reps / 30))));
  const lastDay = Math.max(...rows.map((r) => r.started_at));
  const lastTop = Math.max(...rows.filter((r) => r.started_at === lastDay).map((r) => r.weight));
  return { e1rm, lastTop };
}
export const exerciseNames = async (db: SQLiteDatabase) =>
  Object.fromEntries((await db.getAllAsync<{ id: string; name: string }>('SELECT id, name FROM exercises')).map((r) => [r.id, r.name]));

// Routines: workouts you build yourself and reuse
export type RoutineSet = { kind: SetKind; weight: number; reps: number };
export type RoutineExercise = { exerciseId: string; sets: RoutineSet[] };
export type Routine = { id: string; name: string; exercises: RoutineExercise[]; created_at: number; last_used_at: number | null };
type RoutineRow = { id: string; name: string; body: string; created_at: number; last_used_at: number | null };
const toRoutine = (r: RoutineRow): Routine => ({ ...r, exercises: JSON.parse(r.body) as RoutineExercise[] });

export const listRoutines = async (db: SQLiteDatabase) =>
  (await db.getAllAsync<RoutineRow>('SELECT * FROM routines ORDER BY COALESCE(last_used_at, created_at) DESC')).map(toRoutine);
export const getRoutine = async (db: SQLiteDatabase, id: string) => {
  const r = await db.getFirstAsync<RoutineRow>('SELECT * FROM routines WHERE id = ?', id);
  return r ? toRoutine(r) : null;
};
export async function saveRoutine(db: SQLiteDatabase, r: { id?: string; name: string; exercises: RoutineExercise[] }) {
  const id = r.id ?? newId();
  await db.runAsync(
    'INSERT INTO routines (id, name, body, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name, body = excluded.body',
    id, r.name.trim() || 'My routine', JSON.stringify(r.exercises), Date.now(),
  );
  return id;
}
export const deleteRoutine = (db: SQLiteDatabase, id: string) => db.runAsync('DELETE FROM routines WHERE id = ?', id);

/** Save what you did in a workout as a routine you can repeat. */
export async function routineFromWorkout(db: SQLiteDatabase, workoutId: string, name: string) {
  const wes = await listWorkoutExercises(db, workoutId);
  const exercises: RoutineExercise[] = [];
  for (const we of wes) {
    const sets = (await listSets(db, we.id)).filter((s) => s.kind !== 'warmup');
    exercises.push({ exerciseId: we.exercise_id, sets: sets.map((s) => ({ kind: s.kind, weight: s.weight, reps: s.reps })) });
  }
  return saveRoutine(db, { name, exercises });
}

/** Start a workout from a routine. Weights come from your last session of each lift when you have one. */
export async function startRoutineWorkout(db: SQLiteDatabase, routine: Routine, location: 'gym' | 'home' = 'gym') {
  const id = newId();
  await db.runAsync('INSERT INTO workouts (id, title, location, started_at) VALUES (?, ?, ?, ?)', id, routine.name, location, Date.now());
  for (const ex of routine.exercises) {
    const weId = await addExerciseToWorkout(db, id, ex.exerciseId);
    const last = (await lastSessionSets(db, ex.exerciseId, id)).filter((s) => s.kind === 'main');
    const lastTop = Math.max(0, ...last.map((s) => s.weight));
    for (const s of ex.sets) await addSet(db, weId, s.kind, s.kind === 'main' && lastTop ? lastTop : s.weight, s.reps);
  }
  await db.runAsync('UPDATE routines SET last_used_at = ? WHERE id = ?', Date.now(), routine.id);
  return id;
}
