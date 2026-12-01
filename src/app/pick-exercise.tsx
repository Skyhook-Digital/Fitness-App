import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from '../db/sqlite';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { addCustomExercise, addExerciseToWorkout, addSet, getRoutine, lastSessionSets, listExercises, saveRoutine, type Exercise } from '../db/queries';
import { Chip } from '../ui/kit';
import { C, F } from '../ui/theme';

/** Pick an exercise for a workout. Sets are prefilled from the last time you did it. */
export default function PickExercise() {
  const { workoutId, routineId } = useLocalSearchParams<{ workoutId?: string; routineId?: string }>();
  const db = useSQLiteContext();
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<Exercise[]>([]);
  useEffect(() => { listExercises(db, q).then(setRows); }, [db, q]);

  const pick = async (exerciseId: string) => {
    if (routineId) {
      const r = await getRoutine(db, routineId);
      if (r) await saveRoutine(db, { id: r.id, name: r.name, exercises: [...r.exercises, { exerciseId, sets: Array.from({ length: 3 }, () => ({ kind: 'main' as const, weight: 0, reps: 8 })) }] });
      return router.back();
    }
    if (!workoutId) return router.back();
    const weId = await addExerciseToWorkout(db, workoutId, exerciseId);
    const last = (await lastSessionSets(db, exerciseId, workoutId)).filter((x) => x.kind !== 'warmup');
    if (last.length) for (const x of last) await addSet(db, weId, x.kind, x.weight, x.reps);
    else await addSet(db, weId, 'main', 0, 5);
    router.back();
  };

  const createCustom = async () => {
    if (!q.trim()) return;
    pick(await addCustomExercise(db, q, 'Other'));
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.rubber, padding: 16 }}>
      <TextInput value={q} onChangeText={setQ} placeholder="Search lifts" placeholderTextColor={C.dim} autoFocus
        style={{ height: 44, borderRadius: 10, backgroundColor: C.card, color: C.ink, paddingHorizontal: 12, fontFamily: F.body, fontSize: 16 }} />
      <FlatList
        data={rows}
        keyExtractor={(x) => x.id}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={q.trim() ? (
          <View style={{ paddingVertical: 16, gap: 8, alignItems: 'flex-start' }}>
            <Text style={{ color: C.steel, fontFamily: F.body }}>No lift called “{q.trim()}”.</Text>
            <Chip title={`+ Create “${q.trim()}”`} onPress={createCustom} />
          </View>
        ) : undefined}
        renderItem={({ item }) => (
          <Pressable onPress={() => pick(item.id)} style={({ pressed }) => [{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line }, pressed && { opacity: 0.7 }]}>
            <Text style={{ color: C.ink, fontFamily: F.bold, fontSize: 18 }}>{item.name}</Text>
            <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 13 }}>{item.muscle} · {item.equipment}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}
