import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  endProgram, exerciseNames, getActiveProgram, getActiveWorkout, listRoutines, plannedSession, saveRoutine, skipProgramDay,
  startProgramWorkout, startRoutineWorkout, type Routine, type Workout,
} from '../../db/queries';
import { useSQLiteContext } from '../../db/sqlite';
import { CREATORS, disciplineLabel } from '../../lib/creators';
import { getTemplate, type ProgramState, type Session } from '../../lib/programs';
import { ask } from '../../ui/ask';
import { ChalkButton, Chip, s as k, Title } from '../../ui/kit';
import { C, F } from '../../ui/theme';

/** Train: your own routines first; a pre-built program only if you chose one. */
export default function Train() {
  const db = useSQLiteContext();
  const [prog, setProg] = useState<{ id: string; state: ProgramState } | null>(null);
  const [loc, setLoc] = useState<'gym' | 'home'>('gym');
  const [session, setSession] = useState<(Session & { swapped: Record<string, string> }) | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [live, setLive] = useState<Workout | null>(null);
  const [routines, setRoutines] = useState<Routine[]>([]);

  const load = useCallback(async () => {
    const p = await getActiveProgram(db);
    setProg(p);
    setNames(await exerciseNames(db));
    setLive(await getActiveWorkout(db));
    setRoutines(await listRoutines(db));
    setSession(p ? await plannedSession(db, p.state, loc) : null);
  }, [db, loc]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const t = prog ? getTemplate(prog.state.templateId) : undefined;
  const start = async () => {
    if (!prog) return;
    if (live) return router.push(`/workout/${live.id}`);
    const id = await startProgramWorkout(db, prog.id, prog.state, loc);
    router.push(`/workout/${id}`);
  };

  const build = async () => {
    const id = await saveRoutine(db, { name: 'New routine', exercises: [] });
    router.push(`/routine/${id}`);
  };
  const runRoutine = async (r: Routine) => {
    if (live) return router.push(`/workout/${live.id}`);
    const id = await startRoutineWorkout(db, r);
    router.push(`/workout/${id}`);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.rubber }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <Title small="Your routines and programs">Train</Title>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, marginBottom: 8 }}>
          <Text style={st.section}>Creators</Text>
          <Chip title="See all" onPress={() => router.push('/creators')} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {CREATORS.map((c) => (
            <Pressable key={c.slug} onPress={() => router.push(`/creator/${c.slug}`)} accessibilityRole="button"
              style={({ pressed }) => [k.card, { width: 200, borderTopWidth: 5, borderTopColor: c.accent, opacity: pressed ? 0.8 : 1 }]}>
              <Text style={{ color: c.accent, fontFamily: F.bodySemi, fontSize: 11, textTransform: 'uppercase' }}>{disciplineLabel(c.discipline)}</Text>
              <Text style={[st.ex, { fontFamily: F.display, fontSize: 20, textTransform: 'uppercase' }]} numberOfLines={1}>{c.name}</Text>
              <Text style={[st.plan, { color: C.chalk, marginTop: 4 }]} numberOfLines={1}>{c.programs[0]?.name}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, marginBottom: 8 }}>
          <Text style={st.section}>My routines</Text>
          <Chip title="+ Build a routine" onPress={build} />
        </View>
        {routines.length === 0 ? (
          <Text style={st.plan}>Build your own workout from the exercise list, or save any logged workout as a routine to repeat it.</Text>
        ) : routines.map((r) => (
          <Pressable key={r.id} onPress={() => router.push(`/routine/${r.id}`)} style={({ pressed }) => [k.card, st.routine, pressed && { opacity: 0.8 }]}>
            <View style={{ flex: 1 }}>
              <Text style={st.ex}>{r.name}</Text>
              <Text style={st.plan} numberOfLines={1}>{r.exercises.map((e) => names[e.exerciseId] ?? e.exerciseId).join(', ') || 'No exercises yet'}</Text>
            </View>
            {r.exercises.length ? <Chip title="Start" onPress={() => runRoutine(r)} /> : null}
          </Pressable>
        ))}

        {prog && t && session ? (
          <View style={[k.card, { marginTop: 22 }]}>
            <Text style={st.small}>{t.name} · {t.weekCycle ? `cycle ${prog.state.cycle + 1}, week ${prog.state.week + 1}${prog.state.week === 3 ? ' (deload)' : ''}` : `week ${prog.state.week + 1}`}</Text>
            <Text style={st.day}>Next: {session.title}</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginVertical: 10 }}>
              <Chip title="Gym" active={loc === 'gym'} onPress={() => setLoc('gym')} />
              <Chip title="Home" active={loc === 'home'} onPress={() => setLoc('home')} />
            </View>
            {session.exercises.map((ex) => {
              const top = ex.sets.filter((x) => x.kind === 'main');
              const heaviest = Math.max(0, ...top.map((x) => x.weight));
              return (
                <View key={ex.exerciseId} style={st.row}>
                  <Text style={st.ex}>{names[ex.exerciseId] ?? ex.exerciseId}</Text>
                  <Text style={st.plan}>{ex.plan}{heaviest ? ` · top set ${heaviest}` : ''}</Text>
                  {session.swapped[ex.exerciseId] ? <Text style={st.swap}>Swapped from {names[session.swapped[ex.exerciseId]]}</Text> : null}
                </View>
              );
            })}
            <ChalkButton title={live ? 'Resume current workout' : `Start ${session.title}`} onPress={start} style={{ marginTop: 12 }} />
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
              <Chip title="Skip this day" onPress={async () => { await skipProgramDay(db, prog.id, prog.state); load(); }} />
              <Chip title="End program" onPress={() => ask('End this program?', 'Your logged workouts stay in the logbook.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'End', style: 'destructive', onPress: async () => { await endProgram(db, prog.id); load(); } },
              ])} />
            </View>
          </View>
        ) : null}

        <Pressable onPress={() => router.push('/programs')} style={({ pressed }) => [st.browse, pressed && { opacity: 0.7 }]}>
          <Text style={st.ex}>{prog ? 'Switch to another program' : 'Browse pre-built programs'}</Text>
          <Text style={st.plan}>5/3/1, Push / Pull / Legs, Upper / Lower and a beginner program, with weights worked out for you.</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  section: { color: C.ink, fontFamily: F.display, fontSize: 20, textTransform: 'uppercase' },
  routine: { marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 10 },
  browse: { marginTop: 22, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#3a3b3f', borderStyle: 'dashed' },
  small: { color: C.steel, fontFamily: F.body, fontSize: 13 },
  day: { color: C.ink, fontFamily: F.display, fontSize: 22, textTransform: 'uppercase', marginTop: 2 },
  row: { paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.line },
  ex: { color: C.ink, fontFamily: F.bold, fontSize: 18 },
  plan: { color: C.steel, fontFamily: F.body, fontSize: 13, marginTop: 2 },
  swap: { color: C.chalk, fontFamily: F.body, fontSize: 12, fontStyle: 'italic', marginTop: 2 },
});
