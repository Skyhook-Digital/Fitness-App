import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getPlan, type Plan } from '../../db/queries';
import { useSQLiteContext } from '../../db/sqlite';
import { ChalkButton, Stamp, Title } from '../../ui/kit';
import { C, F } from '../../ui/theme';

type Msg = { from: 'you' | 'coach'; text: string };

// What the coach sounds like, shown on the locked screen. It reads the lifter's real log once live.
const SAMPLE: Msg[] = [
  { from: 'you', text: 'Bench felt heavy today. What should I do Thursday?' },
  { from: 'coach', text: 'Your top set has been 225 x 5 three weeks running, and RPE went from 8 to 9.5. Thursday: 205 x 6 for 4 sets, then close-grip 3 x 10. We go back to 225 next week.' },
  { from: 'you', text: 'Give me a home day, I only have dumbbells.' },
  { from: 'coach', text: 'Same pattern as your gym push day, swapped for your gear: DB floor press 4 x 10, DB shoulder press 3 x 12, push-ups to 2 short of failure.' },
];

/** AI coach (Premium). Locked preview on Basic; on Premium, the chat that goes live in Phase 3. */
export default function Coach() {
  const db = useSQLiteContext();
  const [plan, setPlan] = useState<Plan>('basic');
  const [draft, setDraft] = useState('');
  const [chat, setChat] = useState<Msg[]>([]);
  useFocusEffect(useCallback(() => { getPlan(db).then(setPlan); }, [db]));

  const send = () => {
    const t = draft.trim();
    if (!t) return;
    setChat((c) => [...c, { from: 'you', text: t }, {
      from: 'coach',
      text: 'Got it. I can read your whole log once the coach is switched on in the next build. Until then this chat is a preview.',
    }]);
    setDraft('');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.rubber }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Title small="Remembers every set">Coach</Title>
          {plan === 'basic' ? <Stamp text="PREMIUM" /> : null}
        </View>

        {plan === 'basic' ? (
          <>
            <Text style={p}>Ask anything about your training. The coach reads your log, so you never have to remind it what you did last week.</Text>
            <View style={{ opacity: 0.55 }}>{SAMPLE.map((m, i) => <Bubble key={i} m={m} />)}</View>
            <ChalkButton title="Unlock the coach" onPress={() => router.push('/premium')} style={{ marginTop: 16 }} />
          </>
        ) : (
          <>
            <Text style={p}>Ask for a plan, a swap, or why a lift stalled.</Text>
            {chat.length ? chat.map((m, i) => <Bubble key={i} m={m} />) : (
              <Text style={{ color: C.dim, fontFamily: F.body, fontSize: 14, marginVertical: 12 }}>Try: “Build me a 4-day upper/lower for strength.”</Text>
            )}
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <TextInput value={draft} onChangeText={setDraft} onSubmitEditing={send} placeholder="Ask the coach" placeholderTextColor={C.dim}
                accessibilityLabel="Ask the coach"
                style={{ flex: 1, height: 48, borderRadius: 10, backgroundColor: C.card, color: C.ink, paddingHorizontal: 12, fontFamily: F.body, fontSize: 16 }} />
              <ChalkButton title="Send" onPress={send} style={{ width: 90, height: 48 }} />
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Bubble({ m }: { m: Msg }) {
  const you = m.from === 'you';
  return (
    <View style={{
      alignSelf: you ? 'flex-end' : 'flex-start', maxWidth: '86%', marginTop: 10, padding: 12, borderRadius: 12,
      backgroundColor: you ? C.chalk : C.card, borderLeftWidth: you ? 0 : 4, borderLeftColor: C.red,
    }}>
      <Text style={{ color: you ? '#111' : C.ink, fontFamily: F.body, fontSize: 15, lineHeight: 21 }}>{m.text}</Text>
    </View>
  );
}

const p = { color: C.steel, fontFamily: F.body, fontSize: 14, lineHeight: 20, marginTop: 8, marginBottom: 6 } as const;
