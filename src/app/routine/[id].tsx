import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  deleteRoutine, exerciseNames, getActiveWorkout, getRoutine, saveRoutine, startRoutineWorkout, type Routine, type RoutineExercise,
} from '../../db/queries';
import { useSQLiteContext } from '../../db/sqlite';
import { ask } from '../../ui/ask';
import { ChalkButton, Chip, s as k } from '../../ui/kit';
import { C, F } from '../../ui/theme';

/** Build or edit your own routine: pick lifts, how many sets, how many reps. */
export default function RoutineEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const [r, setR] = useState<Routine | null>(null);
  const [name, setName] = useState('');
  const [names, setNames] = useState<Record<string, string>>({});

  useFocusEffect(useCallback(() => {
    (async () => {
      const x = await getRoutine(db, id);
      setR(x);
      if (x) setName((n) => n || x.name);
      setNames(await exerciseNames(db));
    })();
  }, [db, id]));

  if (!r) return <View style={{ flex: 1, backgroundColor: C.rubber }} />;
  const persist = async (exercises: RoutineExercise[], nm = name) => {
    await saveRoutine(db, { id, name: nm, exercises });
    setR({ ...r, name: nm, exercises });
  };
  const setCount = (i: number, d: number) => {
    const ex = r.exercises.map((e, j) => {
      if (j !== i) return e;
      const n = Math.max(1, Math.min(10, e.sets.length + d));
      const last = e.sets.at(-1) ?? { kind: 'main' as const, weight: 0, reps: 8 };
      return { ...e, sets: Array.from({ length: n }, (_, k2) => e.sets[k2] ?? last) };
    });
    persist(ex);
  };
  const setReps = (i: number, reps: number) =>
    persist(r.exercises.map((e, j) => (j === i ? { ...e, sets: e.sets.map((s) => ({ ...s, reps })) } : e)));
  const move = (i: number, d: number) => {
    const ex = [...r.exercises];
    const [x] = ex.splice(i, 1);
    ex.splice(Math.max(0, Math.min(ex.length, i + d)), 0, x);
    persist(ex);
  };
  const start = async () => {
    const live = await getActiveWorkout(db);
    if (live) return router.push(`/workout/${live.id}`);
    router.push(`/workout/${await startRoutineWorkout(db, r)}`);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.rubber }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <TextInput value={name} onChangeText={setName} onBlur={() => persist(r.exercises, name)} style={st.name}
        placeholder="Routine name" placeholderTextColor={C.dim} accessibilityLabel="Routine name" selectTextOnFocus />
      {r.exercises.map((e, i) => (
        <View key={`${e.exerciseId}${i}`} style={[k.card, { marginBottom: 8 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={st.ex}>{names[e.exerciseId] ?? e.exerciseId}</Text>
            <Pressable onPress={() => move(i, -1)} hitSlop={8} accessibilityLabel="Move up"><Text style={st.arrow}>↑</Text></Pressable>
            <Pressable onPress={() => move(i, 1)} hitSlop={8} accessibilityLabel="Move down"><Text style={st.arrow}>↓</Text></Pressable>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
            <Chip title="−" onPress={() => setCount(i, -1)} />
            <Text style={st.val}>{e.sets.length} sets</Text>
            <Chip title="+" onPress={() => setCount(i, 1)} />
            <Text style={[st.val, { marginLeft: 8 }]}>×</Text>
            <TextInput defaultValue={String(e.sets[0]?.reps ?? 8)} keyboardType="number-pad" onBlur={(ev) => setReps(i, Math.max(1, Number((ev.nativeEvent as { text?: string }).text ?? e.sets[0]?.reps) || 8))}
              onChangeText={(v) => { const n = Number(v); if (n > 0) setReps(i, n); }}
              style={st.reps} accessibilityLabel="Reps" />
            <Text style={st.val}>reps</Text>
            <Chip title="Remove" onPress={() => persist(r.exercises.filter((_, j) => j !== i))} />
          </View>
        </View>
      ))}
      <Chip title="+ Add exercise" onPress={() => router.push({ pathname: '/pick-exercise', params: { routineId: id } })} />
      {r.exercises.length ? <ChalkButton title="Start this routine" onPress={start} style={{ marginTop: 20 }} /> : (
        <Text style={st.hint}>Add the lifts you want. Weights fill in from your logbook when you start.</Text>
      )}
      <Pressable onPress={() => ask('Delete this routine?', 'Workouts you logged with it stay in the logbook.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: async () => { await deleteRoutine(db, id); router.back(); } },
      ])} style={{ marginTop: 28, alignSelf: 'flex-start' }}>
        <Text style={{ color: C.dim, fontFamily: F.body }}>Delete routine</Text>
      </Pressable>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  name: { color: C.ink, fontFamily: F.display, fontSize: 28, textTransform: 'uppercase', paddingVertical: 4, marginBottom: 10 },
  ex: { color: C.ink, fontFamily: F.bold, fontSize: 19, flex: 1 },
  arrow: { color: C.steel, fontSize: 20, paddingHorizontal: 8 },
  val: { color: C.ink, fontFamily: F.semi, fontSize: 17 },
  reps: { width: 48, height: 36, borderRadius: 8, backgroundColor: '#18191b', color: C.ink, textAlign: 'center', fontFamily: F.bold, fontSize: 18 },
  hint: { color: C.steel, fontFamily: F.body, fontSize: 14, marginTop: 16 },
});
