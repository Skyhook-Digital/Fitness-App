import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { exerciseNames, getUnit, liftSnapshot, startProgram } from '../db/queries';
import { useSQLiteContext } from '../db/sqlite';
import { getTemplate, newProgram, trainingMaxFrom } from '../lib/programs';
import { ChalkButton } from '../ui/kit';
import { C, F } from '../ui/theme';

/** Set training maxes (5/3/1) or starting weights, prefilled from your history. */
export default function ProgramSetup() {
  const { template } = useLocalSearchParams<{ template: string }>();
  const db = useSQLiteContext();
  const t = getTemplate(template);
  const [unit, setUnit] = useState<'lb' | 'kg'>('lb');
  const [names, setNames] = useState<Record<string, string>>({});
  const [values, setValues] = useState<Record<string, string>>({});
  const tmMode = !!t?.trainingMaxLifts;
  const lifts = t ? (t.trainingMaxLifts ?? [...new Set(t.days.flatMap((d) => d.slots.map((s) => s.exerciseId)))]) : [];

  useEffect(() => {
    if (!t) return;
    (async () => {
      const u = await getUnit(db);
      setUnit(u);
      setNames(await exerciseNames(db));
      const init: Record<string, string> = {};
      for (const id of t.trainingMaxLifts ?? [...new Set(t.days.flatMap((d) => d.slots.map((s) => s.exerciseId)))]) {
        const snap = await liftSnapshot(db, id);
        const v = t.trainingMaxLifts ? (snap.e1rm ? trainingMaxFrom(snap.e1rm, u) : 0) : snap.lastTop;
        init[id] = v ? String(v) : '';
      }
      setValues(init);
    })();
  }, [db, t]);

  if (!t) return null;
  const nums = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, Number(v) || 0]).filter(([, v]) => (v as number) > 0));
  const missingTM = tmMode && lifts.some((l) => !nums[l]);

  const start = async () => {
    await startProgram(db, tmMode ? newProgram(t.id, nums) : newProgram(t.id, {}, nums));
    router.replace('/programs');
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.rubber }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: t.name.toUpperCase() }} />
      <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 15 }}>{t.summary}</Text>
      <Text style={{ color: C.ink, fontFamily: F.display, fontSize: 20, marginTop: 18, textTransform: 'uppercase' }}>
        {tmMode ? 'Training maxes' : 'Starting weights'}
      </Text>
      <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 13, marginBottom: 10 }}>
        {tmMode
          ? 'About 90% of your true max. Filled in from your logbook where it can be; adjust if it looks off.'
          : 'Filled in from your last session. Leave any blank and pick the weight on the day.'}
      </Text>
      {lifts.map((id) => (
        <View key={id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.line }}>
          <Text style={{ color: C.ink, fontFamily: F.bold, fontSize: 18, flex: 1 }}>{names[id] ?? id}</Text>
          <TextInput value={values[id] ?? ''} onChangeText={(v) => setValues((s) => ({ ...s, [id]: v }))} keyboardType="decimal-pad"
            placeholder="–" placeholderTextColor={C.dim} accessibilityLabel={`${names[id] ?? id} weight`}
            style={{ width: 90, height: 40, borderRadius: 8, backgroundColor: C.card, color: C.ink, textAlign: 'right', paddingHorizontal: 10, fontFamily: F.bold, fontSize: 19 }} />
          <Text style={{ color: C.steel, fontFamily: F.body, width: 26, textAlign: 'right' }}>{unit}</Text>
        </View>
      ))}
      <ChalkButton title="Start program" onPress={start} disabled={missingTM} style={{ marginTop: 20, opacity: missingTM ? 0.5 : 1 }} />
      {missingTM ? <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 13, marginTop: 8 }}>Enter a training max for every lift.</Text> : null}
    </ScrollView>
  );
}
