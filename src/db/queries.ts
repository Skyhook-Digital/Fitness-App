import type { SQLiteDatabase } from 'expo-sqlite';
import type { LoggedSet, SetKind } from '../lib/strength';

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export type Exercise = { id: string; name: string; muscle: string; pattern: string; equipment: string };
export type Workout = { id: string; title: string; location: 'gym' | 'home'; started_at: number; ended_at: number | null; notes: string | null };
export type SetRow = {
  id: string; workout_exercise_id: string; kind: SetKind; position: number;
  weight: number; reps: number; rpe: number | null; done: number; note: string | null; completed_at: number | null;
};
export type WorkoutExercise = { id: string; workout_id: string; exercise_id: string; position: number; name: string };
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
    `SELECT we.*, e.name FROM workout_exercises we JOIN exercises e ON e.id = we.exercise_id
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
