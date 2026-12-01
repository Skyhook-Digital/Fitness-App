import { addExerciseToWorkout, addSet, awardSticker, setDone, setSetting } from './queries';
import type { SQLiteDatabase } from './sqlite';

const DAY = 86_400_000;

/** Sample training history for the web preview: six weeks of squat, bench and deadlift progress. */
export async function seedDemo(db: SQLiteDatabase) {
  await setSetting(db, 'bodyweight', '200');
  await setSetting(db, 'sex', 'male');
  const now = Date.now();
  const plan = [
    { title: 'Squat day', ex: [['back-squat', [295, 300, 305, 310, 315, 320]], ['rdl', [225, 225, 235, 235, 245, 245]], ['leg-press', [360, 380, 380, 400, 400, 410]]] },
    { title: 'Bench day', ex: [['bench-press', [215, 220, 220, 225, 230, 230]], ['barbell-row', [185, 185, 195, 195, 205, 205]], ['triceps-pushdown', [60, 60, 65, 65, 70, 70]]] },
    { title: 'Pull day', ex: [['deadlift', [385, 395, 405, 405, 415, 425]], ['lat-pulldown', [150, 155, 155, 160, 160, 165]], ['db-curl', [35, 35, 35, 40, 40, 40]]] },
  ] as const;
  for (let wk = 0; wk < 6; wk++) {
    for (let d = 0; d < plan.length; d++) {
      const started = now - ((5 - wk) * 7 + (6 - d * 2)) * DAY;
      const id = `demo${wk}${d}`;
      await db.runAsync('INSERT INTO workouts (id, title, location, started_at, ended_at) VALUES (?, ?, ?, ?, ?)',
        id, plan[d].title, wk === 3 && d === 2 ? 'home' : 'gym', started, started + 70 * 60_000);
      for (const [exId, weights] of plan[d].ex) {
        const we = await addExerciseToWorkout(db, id, exId);
        const w = weights[wk];
        for (let i = 0; i < 3; i++) {
          const sid = await addSet(db, we, 'main', w, 5);
          await setDone(db, sid, true);
          await db.runAsync('UPDATE sets SET completed_at = ?, rpe = ? WHERE id = ?', started + i * 240_000, 7 + i * 0.5, sid);
        }
      }
    }
  }
  await db.runAsync("UPDATE sets SET note = 'Knee better with the wider stance.' WHERE id = (SELECT s.id FROM sets s JOIN workout_exercises we ON we.id = s.workout_exercise_id WHERE we.workout_id = 'demo40' AND we.exercise_id = 'back-squat' LIMIT 1)");
  await awardSticker(db, { key: 'milestone:bench-press:225', kind: 'milestone', title: '2 PLATES', subtitle: 'First 225 lb bench press', weight: 225 }, 'bench-press', 'demo');
  await awardSticker(db, { key: 'milestone:back-squat:315', kind: 'milestone', title: '3 PLATES', subtitle: 'First 315 lb back squat', weight: 315 }, 'back-squat', 'demo');
  await awardSticker(db, { key: 'milestone:deadlift:405', kind: 'milestone', title: '4 PLATES', subtitle: 'First 405 lb deadlift', weight: 405 }, 'deadlift', 'demo');
  await awardSticker(db, { key: 'rep-pr:deadlift:5:425', kind: 'rep-pr', title: '5RM PR', subtitle: 'Deadlift · 425 × 5', weight: 425 }, 'deadlift', 'demo');
}
