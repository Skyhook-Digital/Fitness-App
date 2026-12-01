import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  endProgram, exerciseNames, getActiveProgram, getActiveWorkout, plannedSession, skipProgramDay, startProgramWorkout,
  type Workout,
} from '../../db/queries';
import { useSQLiteContext } from '../../db/sqlite';
import { getTemplate, TEMPLATES, type ProgramState, type Session } from '../../lib/programs';
import { ask } from '../../ui/ask';
import { ChalkButton, Chip, s as k, Title } from '../../ui/kit';
import { C, F } from '../../ui/theme';

export default function Programs() {
  const db = useSQLiteContext();
  const [prog, setProg] = useState<{ id: string; state: ProgramState } | null>(null);
  const [loc, setLoc] = useState<'gym' | 'home'>('gym');
  const [session, setSession] = useState<(Session & { swapped: Record<string, string> }) | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [live, setLive] = useState<Workout | null>(null);

  const load = useCallback(async () => {
    const p = await getActiveProgram(db);
    setProg(p);
    setNames(await exerciseNames(db));
    setLive(await getActiveWorkout(db));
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

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.rubber }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <Title small={prog ? 'Your program' : 'Pick a program'}>Programs</Title>

        {prog && t && session ? (
          <View style={[k.card, { marginTop: 14 }]}>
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

        <Text style={[st.small, { marginTop: 22, marginBottom: 8 }]}>{prog ? 'Switch program' : 'Programs'}</Text>
        {TEMPLATES.map((tp) => (
          <Pressable key={tp.id} onPress={() => router.push({ pathname: '/program-setup', params: { template: tp.id } })}
            style={({ pressed }) => [k.card, { marginBottom: 10 }, pressed && { opacity: 0.8 }]}>
            <Text style={st.day}>{tp.name}</Text>
            <Text style={st.small}>{tp.style} · {tp.level} · {tp.daysPerWeek}</Text>
            <Text style={st.plan}>{tp.summary}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  small: { color: C.steel, fontFamily: F.body, fontSize: 13 },
  day: { color: C.ink, fontFamily: F.display, fontSize: 22, textTransform: 'uppercase', marginTop: 2 },
  row: { paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.line },
  ex: { color: C.ink, fontFamily: F.bold, fontSize: 18 },
  plan: { color: C.steel, fontFamily: F.body, fontSize: 13, marginTop: 2 },
  swap: { color: C.chalk, fontFamily: F.body, fontSize: 12, fontStyle: 'italic', marginTop: 2 },
});
