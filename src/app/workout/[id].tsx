import * as Haptics from 'expo-haptics';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from '../../db/sqlite';
import { useCallback, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { formVideoUrl } from '../../db/exercises';
import {
  addSet, awardSticker, completeProgramWorkout, deleteSet, deleteWorkout, exerciseHistory, finishWorkout, getProfile, getUnit, getWorkout, listSets,
  listWorkoutExercises, removeWorkoutExercise, revokeStickersForSet, routineFromWorkout, setDone, stickerKeys, toLogged, updateSet, updateWorkout,
  type SetRow, type Workout, type WorkoutExercise,
} from '../../db/queries';
import { strengthLevel } from '../../lib/levels';
import { stickersForSet, type Sticker } from '../../lib/stickers';
import { checkPR, backoffFrom, countsForPR, estimate1RM, warmupRamp, type SetKind } from '../../lib/strength';
import { Celebration } from '../../ui/Celebration';
import { Barbell } from '../../ui/Barbell';
import { ChalkButton, Chip, s as k, Stamp } from '../../ui/kit';
import { ask } from '../../ui/ask';
import { Led, mmss } from '../../ui/Led';
import { C, F } from '../../ui/theme';

/** Wall-clock time `sec` seconds from now. Kept outside the component so render stays pure. */
const nowPlus = (sec: number) => Date.now() + sec * 1000;
const REST: Record<SetKind, number> = { warmup: 60, main: 180, backoff: 120 };
type Block = WorkoutExercise & { sets: SetRow[] };

export default function WorkoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const [w, setW] = useState<Workout | null>(null);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [unit, setUnit] = useState<'lb' | 'kg'>('lb');
  const [prs, setPrs] = useState<Record<string, string>>({});
  const [restEnd, setRestEnd] = useState<number | null>(null);
  const [cheering, setCheering] = useState<Sticker[]>([]);
  const [title, setTitle] = useState('');
  const [now, setNow] = useState(() => Date.now());

  const load = useCallback(async () => {
    const wk = await getWorkout(db, id);
    setW(wk);
    if (wk) setTitle((t) => t || wk.title);
    setUnit(await getUnit(db));
    const wes = await listWorkoutExercises(db, id);
    setBlocks(await Promise.all(wes.map(async (we) => ({ ...we, sets: await listSets(db, we.id) }))));
  }, [db, id]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (!w) return <View style={{ flex: 1, backgroundColor: C.rubber }} />;
  const live = !w.ended_at;
  const rest = restEnd ? (restEnd - now) / 1000 : null;

  const toggle = async (b: Block, saved: SetRow, f: Fields) => {
    // Save what's typed first: a tap on the tick can arrive before the input loses focus.
    await updateSet(db, saved.id, f);
    const set = { ...saved, ...f };
    const done = set.done !== 1;
    await setDone(db, set.id, done);
    if (done) {
      const hist = (await exerciseHistory(db, b.exercise_id)).filter((h) => h.id !== set.id).map(toLogged);
      const cand = { ...toLogged(set), done: true };
      const r = checkPR(cand, hist);
      if (r.repPR || r.e1rmPR) setPrs((p) => ({ ...p, [set.id]: r.repPR ? `${set.reps}RM PR` : 'e1RM PR' }));
      if (live) setRestEnd(nowPlus(REST[set.kind]));
      if (countsForPR(cand)) {
        const prior = hist.filter(countsForPR);
        const earned = stickersForSet({
          exerciseId: b.exercise_id, exerciseName: b.name, weight: set.weight, reps: set.reps, unit, pr: r,
          priorBest: Math.max(0, ...prior.map((h) => h.weight)), ownedKeys: await stickerKeys(db), date: nowPlus(0),
        });
        const profile = await getProfile(db);
        if (profile.sex && profile.bodyweight > 0 && prior.length) {
          const before = strengthLevel(b.exercise_id, Math.max(...prior.map((h) => estimate1RM(h.weight, h.reps))), profile.bodyweight, profile.sex, unit);
          const after = strengthLevel(b.exercise_id, estimate1RM(set.weight, set.reps), profile.bodyweight, profile.sex, unit);
          if (before && after && after.index > before.index) {
            earned.push({ key: `level:${b.exercise_id}:${after.level}`, kind: 'level', title: after.level.toUpperCase(), subtitle: `${b.name} · ${after.level} level` });
          }
        }
        const fresh: Sticker[] = [];
        for (const st of earned) if (await awardSticker(db, st, b.exercise_id, set.id)) fresh.push(st);
        if (fresh.length) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          setCheering(fresh);
        }
      }
    } else {
      setPrs(({ [set.id]: _, ...p }) => p);
      await revokeStickersForSet(db, set.id);
    }
    load();
  };

  const add = async (b: Block, kind: SetKind) => {
    const mains = b.sets.filter((x) => x.kind === 'main');
    const top = mains.reduce<SetRow | null>((a, x) => (!a || x.weight > a.weight ? x : a), null);
    if (kind === 'warmup') {
      if (!top || top.weight <= 0) return ask('Add a main set first', 'Warm-ups are built from your working weight.');
      for (const x of warmupRamp(top.weight, unit)) await addSet(db, b.id, 'warmup', x.weight, x.reps);
    } else if (kind === 'backoff') {
      const base = top ?? { weight: 0, reps: 5 };
      const last = b.sets.filter((x) => x.kind === 'backoff').at(-1);
      const x = last ? { weight: last.weight, reps: last.reps } : backoffFrom(base, unit);
      await addSet(db, b.id, 'backoff', x.weight, x.reps);
    } else {
      const last = mains.at(-1);
      await addSet(db, b.id, 'main', last?.weight ?? 0, last?.reps ?? 5);
    }
    load();
  };

  const finish = () =>
    ask('Finish workout?', 'You can still edit it from the logbook.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Finish', onPress: async () => { await finishWorkout(db, id); await completeProgramWorkout(db, id); router.back(); } },
    ]);
  const discard = () =>
    ask('Delete this workout?', 'All its sets are removed. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await deleteWorkout(db, id); router.back(); } },
    ]);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.rubber }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ headerRight: () => <Led text={rest !== null && rest > 0 ? mmss(rest) : mmss((now - w.started_at) / 1000)} size={18} /> }} />
      <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
        <TextInput
          value={title}
          onChangeText={setTitle} onBlur={() => updateWorkout(db, id, title.trim() || w.title, w.location)}
          style={st.title}
          accessibilityLabel="Workout name"
        />
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12, alignItems: 'center' }}>
          <Chip title="Gym" active={w.location === 'gym'} onPress={async () => { await updateWorkout(db, id, w.title, 'gym'); load(); }} />
          <Chip title="Home" active={w.location === 'home'} onPress={async () => { await updateWorkout(db, id, w.title, 'home'); load(); }} />
          <Text style={st.meta}>{rest !== null && rest > 0 ? 'Resting' : live ? 'Elapsed' : 'Finished'}</Text>
        </View>

        {blocks.map((b) => (
          <View key={b.id} style={[k.card, { marginBottom: 12, paddingHorizontal: 8 }]}>
            <View style={st.exHead}>
              <Pressable onPress={() => router.push(`/exercise/${b.exercise_id}`)} style={{ flex: 1 }}>
                <Text style={st.exName}>{b.name}</Text>
              </Pressable>
              <Chip title="▶ How to" onPress={() => Linking.openURL(formVideoUrl(b.name))} />
            </View>
            {b.plan ? <Text style={st.plan}>{b.plan}</Text> : null}
            {(['warmup', 'main', 'backoff'] as SetKind[]).map((kind) => {
              const rows = b.sets.filter((x) => x.kind === kind);
              if (!rows.length) return null;
              return (
                <View key={kind}>
                  <Text style={st.grp}>{kind === 'warmup' ? 'Warm-up' : kind === 'main' ? 'Main sets' : 'Back-off'}</Text>
                  {rows.map((x, i) => (
                    <SetLine key={x.id} set={x} label={kind === 'warmup' ? `W${i + 1}` : kind === 'backoff' ? `B${i + 1}` : `${i + 1}`}
                      unit={unit} pr={prs[x.id]} barbell={b.equipment === 'barbell'} onToggle={(f) => toggle(b, x, f)}
                      onSave={async (f) => { await updateSet(db, x.id, f); load(); }}
                      onDelete={async () => { await deleteSet(db, x.id); load(); }} />
                  ))}
                </View>
              );
            })}
            <View style={st.actions}>
              <Chip title="+ Warm-ups" onPress={() => add(b, 'warmup')} />
              <Chip title="+ Set" onPress={() => add(b, 'main')} />
              <Chip title="+ Back-off" onPress={() => add(b, 'backoff')} />
              <Chip title="Remove" onPress={() => ask(`Remove ${b.name}?`, 'Its sets in this workout are deleted.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Remove', style: 'destructive', onPress: async () => { await removeWorkoutExercise(db, b.id); load(); } },
              ])} />
            </View>
          </View>
        ))}

        <Chip title="+ Add exercise" onPress={() => router.push({ pathname: '/pick-exercise', params: { workoutId: id } })} />
        {blocks.length ? (
          <View style={{ marginTop: 10 }}>
            <Chip title="Save as routine" onPress={async () => {
              const rid = await routineFromWorkout(db, id, title.replace(/ · .*/, '') || 'My routine');
              router.push(`/routine/${rid}`);
            }} />
          </View>
        ) : null}
        <Pressable onPress={discard} style={{ marginTop: 28, alignSelf: 'flex-start' }}>
          <Text style={{ color: C.dim, fontFamily: F.body }}>Delete workout</Text>
        </Pressable>
      </ScrollView>
      {live ? (
        <View style={st.dock}><ChalkButton title="Finish workout" onPress={finish} /></View>
      ) : null}
      <Celebration stickers={cheering} unit={unit} onClose={() => setCheering([])} />
    </KeyboardAvoidingView>
  );
}

type Fields = { weight: number; reps: number; rpe: number | null; note: string | null };
function SetLine({ set, label, unit, pr, barbell, onToggle, onSave, onDelete }: {
  set: SetRow; label: string; unit: 'lb' | 'kg'; pr?: string; barbell: boolean;
  onToggle: (f: Fields) => void; onSave: (f: Fields) => void; onDelete: () => void;
}) {
  const [weight, setWeight] = useState(String(set.weight || ''));
  const [reps, setReps] = useState(String(set.reps || ''));
  const [rpe, setRpe] = useState(set.rpe != null ? String(set.rpe) : '');
  const [note, setNote] = useState(set.note ?? '');
  const [showNote, setShowNote] = useState(!!set.note);
  const fields = (): Fields => ({
    weight: Number(weight) || 0, reps: Math.round(Number(reps) || 0),
    rpe: rpe ? Math.min(10, Number(rpe)) : null, note: note.trim() || null,
  });
  const save = () => onSave(fields());
  const warm = set.kind === 'warmup';
  return (
    <View style={{ opacity: warm && set.done ? 0.45 : 1 }}>
      <Pressable onLongPress={() => ask('Delete set?', undefined, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: onDelete }])}
        style={[st.set, !set.done && !warm && st.setOpen]}>
        <Text style={st.idx}>{label}</Text>
        <TextInput value={weight} onChangeText={setWeight} onBlur={save} keyboardType="decimal-pad" style={[st.in, { width: 58 }]} accessibilityLabel={`Set ${label} weight`} selectTextOnFocus />
        <Text style={st.x}>×</Text>
        <TextInput value={reps} onChangeText={setReps} onBlur={save} keyboardType="number-pad" style={[st.in, { width: 36 }]} accessibilityLabel={`Set ${label} reps`} selectTextOnFocus />
        {warm ? <View style={{ width: 40 }} /> : (
          <TextInput value={rpe} onChangeText={setRpe} onBlur={save} placeholder="RPE" placeholderTextColor={C.dim} keyboardType="decimal-pad" style={[st.in, st.rpe]} accessibilityLabel={`Set ${label} RPE`} />
        )}
        <View style={{ flex: 1, alignItems: 'center' }}>
          {pr ? <Stamp text={pr.toUpperCase()} size={11} /> : barbell ? <Barbell weight={Number(weight) || 0} unit={unit} width={74} height={24} /> : null}
        </View>
        <Pressable onPress={() => setShowNote((v) => !v)} hitSlop={8} accessibilityLabel="Note">
          <Text style={[st.noteBtn, note ? { color: C.chalk } : null]}>✎</Text>
        </Pressable>
        <Pressable onPress={() => onToggle(fields())} hitSlop={10} accessibilityRole="checkbox" accessibilityState={{ checked: set.done === 1 }}>
          <View style={[st.tick, set.done === 1 && st.tickOn]}>{set.done === 1 ? <Text style={st.tickMark}>✓</Text> : null}</View>
        </Pressable>
      </Pressable>
      {showNote ? (
        <TextInput value={note} onChangeText={setNote} onBlur={save} placeholder="How did it feel? (voice notes come in Phase 3)" placeholderTextColor={C.dim}
          style={st.note} multiline />
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  title: { color: C.ink, fontFamily: F.display, fontSize: 28, textTransform: 'uppercase', paddingVertical: 4 },
  meta: { color: C.steel, fontFamily: F.body, fontSize: 13, marginLeft: 'auto' },
  exHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4, marginBottom: 4 },
  exName: { color: C.ink, fontFamily: F.display, fontSize: 20, textTransform: 'uppercase' },
  plan: { color: C.chalk, fontFamily: F.body, fontSize: 13, paddingHorizontal: 4, marginBottom: 2 },
  grp: { color: C.steel, fontFamily: F.bodySemi, fontSize: 12, marginTop: 8, marginBottom: 2, paddingHorizontal: 4 },
  set: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingHorizontal: 4, borderRadius: 8 },
  setOpen: { backgroundColor: C.cardHi },
  idx: { width: 26, color: C.steel, fontFamily: F.semi, fontSize: 14 },
  in: { color: C.ink, fontFamily: F.bold, fontSize: 19, textAlign: 'right', paddingVertical: 4, paddingHorizontal: 4, borderRadius: 6, backgroundColor: '#18191b' },
  rpe: { width: 40, fontSize: 15, textAlign: 'center' },
  x: { color: C.steel, fontFamily: F.semi, fontSize: 15 },
  noteBtn: { color: C.dim, fontSize: 18, paddingHorizontal: 4 },
  tick: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: '#46474b', alignItems: 'center', justifyContent: 'center' },
  tickOn: { backgroundColor: C.chalk, borderColor: C.chalk },
  tickMark: { color: '#111', fontWeight: '800', fontSize: 15 },
  note: { marginLeft: 30, marginRight: 4, marginBottom: 4, color: C.chalk, fontFamily: F.body, fontSize: 14, fontStyle: 'italic', backgroundColor: '#18191b', borderRadius: 6, padding: 8 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10, paddingHorizontal: 4 },
  dock: { position: 'absolute', left: 16, right: 16, bottom: 24 },
});
