import type { SQLiteDatabase } from 'expo-sqlite';
import { EXERCISES } from './exercises';

const DATABASE_VERSION = 2;

/** Runs before the app renders. Each migration step upgrades one version. */
export async function migrate(db: SQLiteDatabase) {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  if (version >= DATABASE_VERSION) return;

  if (version === 0) {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;
      CREATE TABLE IF NOT EXISTS exercises (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        muscle TEXT NOT NULL,
        pattern TEXT NOT NULL,
        equipment TEXT NOT NULL,
        is_custom INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS workouts (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        location TEXT NOT NULL DEFAULT 'gym',
        started_at INTEGER NOT NULL,
        ended_at INTEGER,
        notes TEXT
      );
      CREATE TABLE IF NOT EXISTS workout_exercises (
        id TEXT PRIMARY KEY NOT NULL,
        workout_id TEXT NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
        exercise_id TEXT NOT NULL REFERENCES exercises(id),
        position INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS sets (
        id TEXT PRIMARY KEY NOT NULL,
        workout_exercise_id TEXT NOT NULL REFERENCES workout_exercises(id) ON DELETE CASCADE,
        kind TEXT NOT NULL CHECK (kind IN ('warmup','main','backoff')),
        position INTEGER NOT NULL,
        weight REAL NOT NULL DEFAULT 0,
        reps INTEGER NOT NULL DEFAULT 0,
        rpe REAL,
        done INTEGER NOT NULL DEFAULT 0,
        note TEXT,
        completed_at INTEGER
      );
      CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS idx_we_workout ON workout_exercises(workout_id);
      CREATE INDEX IF NOT EXISTS idx_we_exercise ON workout_exercises(exercise_id);
      CREATE INDEX IF NOT EXISTS idx_sets_we ON sets(workout_exercise_id);
    `);
    await db.withTransactionAsync(async () => {
      for (const x of EXERCISES) {
        await db.runAsync(
          'INSERT OR IGNORE INTO exercises (id, name, muscle, pattern, equipment) VALUES (?, ?, ?, ?, ?)',
          x.id, x.name, x.muscle, x.pattern, x.equipment,
        );
      }
    });
    version = 1;
  }

  if (version === 1) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS stickers (
        key TEXT PRIMARY KEY NOT NULL,
        kind TEXT NOT NULL,
        title TEXT NOT NULL,
        subtitle TEXT NOT NULL,
        weight REAL,
        exercise_id TEXT,
        set_id TEXT,
        earned_at INTEGER NOT NULL
      );
    `);
    version = 2;
  }

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}
