import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { G, Line, Rect, Text as SvgText } from 'react-native-svg';
import { formVideoUrl } from '../../db/exercises';
import { exerciseHistory, getExercise, getUnit, toLogged, type Exercise, type HistorySet } from '../../db/queries';
import { platesPerSide } from '../../lib/plates';
import { countsForPR, estimate1RM, repPRs } from '../../lib/strength';
import { Chip, s as k } from '../../ui/kit';
import { C, F } from '../../ui/theme';

type Session = { workoutId: string; date: number; best: number; top: HistorySet; notes: string[] };

export default function ExerciseProgress() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const [ex, setEx] = useState<Exercise | null>(null);
  const [hist, setHist] = useState<HistorySet[]>([]);
  const [unit, setUnit] = useState<'lb' | 'kg'>('lb');
  useFocusEffect(useCallback(() => {
    (async () => {
      setEx(await getExercise(db, id));
      setHist(await exerciseHistory(db, id));
      setUnit(await getUnit(db));
    })();
  }, [db, id]));

  const counted = hist.filter((h) => countsForPR(toLogged(h)));
  const sessions: Session[] = [];
  for (const h of counted) {
    let s = sessions.find((x) => x.workoutId === h.workout_id);
    if (!s) sessions.push((s = { workoutId: h.workout_id, date: h.started_at, best: 0, top: h, notes: [] }));
    const e = estimate1RM(h.weight, h.reps);
    if (e > s.best) { s.best = e; s.top = h; }
  }
  for (const h of hist) if (h.note) sessions.find((x) => x.workoutId === h.workout_id)?.notes.push(h.note);
  const prs = repPRs(counted.map(toLogged));
  const current = sessions.length ? Math.max(...sessions.map((x) => x.best)) : 0;
  const first = sessions[0]?.best ?? 0;
  const recent = sessions.slice(-8);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.rubber }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Stack.Screen options={{ title: (ex?.name ?? '').toUpperCase() }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={st.small}>{ex ? `${ex.muscle} · ${ex.equipment}` : ''}</Text>
        {ex ? <Chip title="▶ How to" onPress={() => Linking.openURL(formVideoUrl(ex.name))} /> : null}
      </View>
      {sessions.length === 0 ? (
        <View style={[k.card, { marginTop: 16 }]}>
          <Text style={st.h}>No sets yet</Text>
          <Text style={st.small}>Log a working set of this lift and your estimated max and rep PRs show up here.</Text>
        </View>
      ) : (
        <>
          <Text style={[st.small, { marginTop: 12 }]}>Estimated 1RM</Text>
          <Text style={st.big}>{Math.round(current)}<Text style={st.unit}> {unit}</Text></Text>
          <Text style={st.chalk}>
            {sessions.length > 1 ? `${current - first >= 0 ? '+' : ''}${Math.round(current - first)} ${unit} since your first session` : 'First session logged'}
          </Text>
          <PlateChart sessions={recent} unit={unit} />
          <View style={st.prs}>
            {[1, 3, 5, 8, 10].map((r) => (
              <View key={r} style={st.pr}>
                <Text style={st.small}>{r}RM</Text>
                <Text style={st.prNum}>{prs.get(r) ?? '–'}</Text>
              </View>
            ))}
          </View>
          <Text style={[st.small, { marginTop: 18, marginBottom: 6 }]}>Sessions</Text>
          {[...sessions].reverse().map((s) => (
            <View key={s.workoutId} style={{ marginBottom: 8 }}>
              <Text style={st.row}>
                <Text style={{ color: C.ink, fontFamily: F.bodySemi }}>{new Date(s.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</Text>
                {`  ${s.top.weight} × ${s.top.reps}${s.top.rpe ? ` @ RPE ${s.top.rpe}` : ''}`}
              </Text>
              {s.notes.map((n, i) => <Text key={i} style={st.note}>“{n}”</Text>)}
            </View>
          ))}
        </>
      )}
    </ScrollView>
  );
}

/** Each session's best set drawn as a small stack of plates. */
function PlateChart({ sessions, unit }: { sessions: Session[]; unit: 'lb' | 'kg' }) {
  const W = 320, H = 120, base = 100, step = 7;
  const gap = W / Math.max(sessions.length, 1);
  return (
    <View style={{ marginTop: 12, alignItems: 'center' }}>
      <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
        <Line x1={0} y1={base} x2={W} y2={base} stroke={C.line} />
        {sessions.map((s, i) => {
          const x = gap * i + gap / 2;
          const plates = platesPerSide(s.top.weight, unit).plates.slice(0, 12);
          return (
            <G key={s.workoutId}>
              <Line x1={x} y1={base} x2={x} y2={base - plates.length * step - 6} stroke="#9aa0a7" strokeWidth={2} />
              {plates.map((p, j) => (
                <Rect key={j} x={x - 9} y={base - (j + 1) * step} width={18} height={step - 1} rx={1.5} fill={p.color} />
              ))}
              <SvgText x={x} y={base + 14} fill={C.steel} fontSize={10} textAnchor="middle">{String(s.top.weight)}</SvgText>
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

const st = StyleSheet.create({
  small: { color: C.steel, fontFamily: F.body, fontSize: 13 },
  h: { color: C.ink, fontFamily: F.display, fontSize: 18, textTransform: 'uppercase', marginBottom: 4 },
  big: { color: C.ink, fontFamily: F.display, fontSize: 56, lineHeight: 60 },
  unit: { color: C.steel, fontFamily: F.semi, fontSize: 22 },
  chalk: { color: C.chalk, fontFamily: F.bodySemi, fontSize: 14 },
  prs: { flexDirection: 'row', gap: 6, marginTop: 12 },
  pr: { flex: 1, backgroundColor: C.card, borderRadius: 10, paddingVertical: 8, alignItems: 'center' },
  prNum: { color: C.ink, fontFamily: F.display, fontSize: 22 },
  row: { color: C.steel, fontFamily: F.body, fontSize: 15 },
  note: { color: C.chalk, fontFamily: F.body, fontStyle: 'italic', fontSize: 13, marginLeft: 12 },
});
