import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from '../../db/sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getActiveProgram, getActiveWorkout, getUnit, listWorkoutsSince, startProgramWorkout, startWorkout, type Workout, type WorkoutSummary } from '../../db/queries';
import { getTemplate, type ProgramState } from '../../lib/programs';
import { ChalkButton, Chip, s as k, Stamp, Title } from '../../ui/kit';
import { C, F } from '../../ui/theme';

const DAY = 86_400_000;
const monthName = (d: Date) => d.toLocaleString(undefined, { month: 'long' });

export default function Logbook() {
  const db = useSQLiteContext();
  const [rows, setRows] = useState<WorkoutSummary[]>([]);
  const [active, setActive] = useState<Workout | null>(null);
  const [unit, setUnit] = useState<'lb' | 'kg'>('lb');
  const [prog, setProg] = useState<{ id: string; state: ProgramState } | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const now = new Date(nowMs);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const t = Date.now();
        const d = new Date(t);
        setNowMs(t);
        setRows(await listWorkoutsSince(db, new Date(d.getFullYear(), d.getMonth(), 1).getTime() - 60 * DAY));
        setActive(await getActiveWorkout(db));
        setUnit(await getUnit(db));
        setProg(await getActiveProgram(db));
      })();
    }, [db]),
  );

  const weekAgo = nowMs - 7 * DAY;
  const week = rows.filter((r) => r.started_at >= weekAgo);
  // Last five weeks, Monday first, ending this week.
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const gridStart = today - (((now.getDay() + 6) % 7) + 28) * DAY;
  const grid = Array.from({ length: 35 }, (_, i) => gridStart + i * DAY);
  const trainedOn = new Set(rows.map((r) => { const d = new Date(r.started_at); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); }));

  const tpl = prog ? getTemplate(prog.state.templateId) : undefined;
  const nextDay = tpl && prog ? tpl.days[prog.state.dayIndex % tpl.days.length].name : null;

  const start = async () => {
    if (active) return router.push(`/workout/${active.id}`);
    const id = prog && nextDay
      ? await startProgramWorkout(db, prog.id, prog.state, 'gym')
      : await startWorkout(db, `${now.toLocaleString(undefined, { weekday: 'short' })} workout`);
    router.push(`/workout/${id}`);
  };
  const startEmpty = async () => {
    const id = await startWorkout(db, `${now.toLocaleString(undefined, { weekday: 'short' })} workout`);
    router.push(`/workout/${id}`);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.rubber }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 110 }}>
        <Title small={`${monthName(now)} · last 5 weeks`}>Logbook</Title>
        <View style={st.cal}>
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <Text key={`h${i}`} style={st.dow}>{d}</Text>)}
          {grid.map((t) => {
            const on = trainedOn.has(t);
            return (
              <View key={t} style={st.cell}>
                <View style={[st.day, on && st.dayOn, t === today && st.today, t > today && { opacity: 0.3 }]}>
                  <Text style={[st.dayText, on && { color: '#fff' }]}>{new Date(t).getDate()}</Text>
                </View>
              </View>
            );
          })}
        </View>
        <View style={st.sum}>
          <Stat n={week.length} label="sessions this week" />
          <Stat n={week.reduce((t, r) => t + r.set_count, 0)} label="work sets" />
          <Stat n={Math.round(week.reduce((t, r) => t + r.volume, 0)).toLocaleString()} label={`${unit} moved`} />
        </View>
        {rows.length === 0 ? (
          <View style={[k.card, { alignItems: 'flex-start', gap: 6 }]}>
            <Text style={st.h}>Your logbook is empty</Text>
            <Text style={st.p}>Start a workout and log your first set. Warm-ups, main sets and back-offs are tracked separately.</Text>
          </View>
        ) : (
          rows.map((r) => (
            <Pressable key={r.id} onPress={() => router.push(`/workout/${r.id}`)} style={({ pressed }) => [k.card, st.ses, pressed && { opacity: 0.8 }]}>
              <Text style={st.h}>
                {new Date(r.started_at).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} · {r.title}
                {r.location === 'home' ? ' (home)' : ''}
              </Text>
              <Text style={st.p} numberOfLines={2}>
                {r.exercises ?? 'No exercises'}. {r.set_count} work sets{r.ended_at ? '' : ' · in progress'}.
              </Text>
              {!r.ended_at ? <View style={st.stamp}><Stamp text="LIVE" size={11} /></View> : null}
            </Pressable>
          ))
        )}
      </ScrollView>
      <View style={st.dock}>
        {!active && nextDay ? (
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 8 }}>
            <Chip title="Empty workout" onPress={startEmpty} />
          </View>
        ) : null}
        <ChalkButton title={active ? 'Resume workout' : nextDay ? `Start ${nextDay}` : 'Start workout'} onPress={start} />
      </View>
    </SafeAreaView>
  );
}

const Stat = ({ n, label }: { n: number | string; label: string }) => (
  <View style={{ flexShrink: 1 }}>
    <Text style={{ fontFamily: F.display, fontSize: 24, color: C.ink }}>{n}</Text>
    <Text style={{ fontFamily: F.body, fontSize: 12, color: C.steel }}>{label}</Text>
  </View>
);

const st = StyleSheet.create({
  cal: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 12, marginBottom: 14 },
  dow: { width: `${100 / 7}%`, textAlign: 'center', color: C.dim, fontFamily: F.bodySemi, fontSize: 11, marginBottom: 4 },
  cell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 3 },
  day: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, borderColor: '#333', alignItems: 'center', justifyContent: 'center' },
  dayOn: { backgroundColor: C.red, borderColor: C.red },
  today: { borderColor: C.chalk },
  dayText: { color: C.steel, fontFamily: F.bodySemi, fontSize: 12 },
  sum: { flexDirection: 'row', gap: 20, marginBottom: 14 },
  ses: { marginBottom: 8 },
  h: { color: C.ink, fontFamily: F.display, fontSize: 17, textTransform: 'uppercase' },
  p: { color: C.steel, fontFamily: F.body, fontSize: 13, marginTop: 3 },
  stamp: { position: 'absolute', right: 14, top: 10 },
  dock: { position: 'absolute', left: 16, right: 16, bottom: 16 },
});
