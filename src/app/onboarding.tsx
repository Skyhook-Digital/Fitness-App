import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { saveRoutine, setSetting, setUnit, type TrainStyle } from '../db/queries';
import { useSQLiteContext } from '../db/sqlite';
import { ChalkButton, Chip, Title } from '../ui/kit';
import { C, F } from '../ui/theme';

const STYLES: { key: TrainStyle; title: string; body: string }[] = [
  { key: 'own', title: 'Build my own', body: 'Make your own workouts from the exercise library and save them to run again.' },
  { key: 'program', title: 'Follow a program', body: 'Pick a proven plan. The app sets your weights and moves you forward each session.' },
  { key: 'log', title: 'Just log', body: 'No plans. Open the log, add lifts as you go, and track your PRs.' },
];

/** Three quick questions after sign-in. Nothing here pushes a program unless they pick one. */
export default function Onboarding() {
  const db = useSQLiteContext();
  const [style, setStyle] = useState<TrainStyle | null>(null);
  const [unit, setU] = useState<'lb' | 'kg'>('lb');
  const [bw, setBw] = useState('');
  const [sex, setSex] = useState<'male' | 'female' | null>(null);

  const done = async () => {
    const s = style ?? 'log';
    await setUnit(db, unit);
    if (Number(bw) > 0) await setSetting(db, 'bodyweight', String(Number(bw)));
    if (sex) await setSetting(db, 'sex', sex);
    await setSetting(db, 'train_style', s);
    await setSetting(db, 'onboarded', '1');
    router.replace('/');
    if (s === 'program') router.push('/programs');
    if (s === 'own') {
      const id = await saveRoutine(db, { name: 'My first routine', exercises: [] });
      router.push(`/routine/${id}`);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.rubber }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Title small="Step 1 of 2">How do you train?</Title>
        <Text style={p}>You can change this any time from the Train tab.</Text>
        <View style={{ gap: 10 }}>
          {STYLES.map((x) => {
            const on = style === x.key;
            return (
              <Pressable key={x.key} onPress={() => setStyle(x.key)} accessibilityRole="radio" accessibilityState={{ selected: on }}
                style={{ backgroundColor: on ? C.cardHi : C.card, borderRadius: 12, padding: 16, borderWidth: 2, borderColor: on ? C.red : 'transparent' }}>
                <Text style={{ color: C.ink, fontFamily: F.display, fontSize: 22, textTransform: 'uppercase' }}>{x.title}</Text>
                <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 14, marginTop: 4, lineHeight: 20 }}>{x.body}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={{ marginTop: 30 }}><Title small="Step 2 of 2">About you</Title></View>
        <Text style={h}>Weight unit</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip title="Pounds (lb)" active={unit === 'lb'} onPress={() => setU('lb')} />
          <Chip title="Kilograms (kg)" active={unit === 'kg'} onPress={() => setU('kg')} />
        </View>
        <Text style={h}>Bodyweight and sex <Text style={{ color: C.dim, fontFamily: F.body, fontSize: 13 }}>optional</Text></Text>
        <Text style={p}>Used only to rate your lifts from Beginner to Elite.</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <TextInput value={bw} onChangeText={setBw} keyboardType="decimal-pad" placeholder="Bodyweight" placeholderTextColor={C.dim}
            accessibilityLabel="Bodyweight"
            style={{ width: 130, height: 44, borderRadius: 10, backgroundColor: C.card, color: C.ink, paddingHorizontal: 12, fontFamily: F.bold, fontSize: 18 }} />
          <Text style={{ color: C.steel, fontFamily: F.body }}>{unit}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip title="Male" active={sex === 'male'} onPress={() => setSex('male')} />
          <Chip title="Female" active={sex === 'female'} onPress={() => setSex('female')} />
        </View>

        <ChalkButton title={style ? "Let's lift" : 'Pick how you train'} onPress={() => style && done()} style={{ marginTop: 30, opacity: style ? 1 : 0.5 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const h = { color: C.ink, fontFamily: F.bold, fontSize: 18, marginTop: 18, marginBottom: 8 } as const;
const p = { color: C.steel, fontFamily: F.body, fontSize: 13, marginBottom: 12, marginTop: 4 } as const;
