import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSQLiteContext } from '../db/sqlite';
import { BASIC_PRICE, buyPremium, PRODUCTS, restorePurchases, storeConnected } from '../lib/purchases';
import { ChalkButton, Stamp, Title } from '../ui/kit';
import { C, F } from '../ui/theme';

const BASIC = ['Logbook: warm-up, main and back-off sets', 'PR stickers and strength levels', 'Build your own routines', 'Pre-built programs', 'Form videos'];
const PREMIUM = [
  'AI coach that remembers every session you log',
  'Ask for a plan in plain words and it builds it',
  'Weekly review of what moved and what stalled',
  'Voice notes on any set',
  'The lifting community',
];

/** Premium paywall: monthly or annual. */
export default function Premium() {
  const db = useSQLiteContext();
  const [pick, setPick] = useState<'annual' | 'monthly'>('annual');
  const [msg, setMsg] = useState<string | null>(null);

  const buy = async () => {
    await buyPremium(db, pick);
    router.back();
  };
  const restore = async () => {
    const p = await restorePurchases(db);
    setMsg(p === 'premium' ? 'Premium restored.' : 'No Premium purchase found for this account.');
  };

  return (
    <ScrollView style={{ backgroundColor: C.rubber }} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Title small="Iron Log">Premium</Title>
        <Stamp text="COACH" size={18} />
      </View>
      <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 15, marginTop: 8, lineHeight: 22 }}>
        A coach that never forgets what you did last week.
      </Text>

      <View style={[card, { marginTop: 18, borderColor: C.red, borderWidth: 2 }]}>
        {PREMIUM.map((x) => <Row key={x} text={x} on />)}
      </View>

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
        {(['annual', 'monthly'] as const).map((k) => {
          const p = PRODUCTS[k];
          const on = pick === k;
          return (
            <Pressable key={k} onPress={() => setPick(k)} accessibilityRole="radio" accessibilityState={{ selected: on }}
              style={{ flex: 1, borderRadius: 12, padding: 14, backgroundColor: on ? C.chalk : C.card, borderWidth: 2, borderColor: on ? C.chalk : '#2f3033' }}>
              <Text style={{ color: on ? '#111' : C.steel, fontFamily: F.bodySemi, fontSize: 13, textTransform: 'uppercase' }}>{k}</Text>
              <Text style={{ color: on ? '#111' : C.ink, fontFamily: F.display, fontSize: 30 }}>{p.price}</Text>
              <Text style={{ color: on ? '#333' : C.steel, fontFamily: F.body, fontSize: 13 }}>per {p.per}</Text>
              {'note' in p ? <Text style={{ color: C.red, fontFamily: F.bold, fontSize: 14, marginTop: 4 }}>{p.note}</Text> : null}
            </Pressable>
          );
        })}
      </View>

      <ChalkButton title="Start Premium" onPress={buy} style={{ marginTop: 18 }} />
      <Text style={{ color: C.dim, fontFamily: F.body, fontSize: 12, marginTop: 10, lineHeight: 17 }}>
        Renews automatically until cancelled. Cancel any time in your App Store or Google Play subscriptions.
        {storeConnected ? '' : ' Preview build: this unlocks Premium on this phone only, no charge.'}
      </Text>
      <Pressable onPress={restore} style={{ paddingVertical: 12 }}>
        <Text style={{ color: C.ink, fontFamily: F.bodySemi, fontSize: 14 }}>Restore purchases</Text>
      </Pressable>
      {msg ? <Text style={{ color: C.chalk, fontFamily: F.body }}>{msg}</Text> : null}

      <Text style={{ color: C.ink, fontFamily: F.bold, fontSize: 18, marginTop: 20, marginBottom: 8 }}>Basic, {BASIC_PRICE} once</Text>
      <View style={card}>{BASIC.map((x) => <Row key={x} text={x} />)}</View>
    </ScrollView>
  );
}

const Row = ({ text, on }: { text: string; on?: boolean }) => (
  <View style={{ flexDirection: 'row', gap: 10, paddingVertical: 5, alignItems: 'flex-start' }}>
    <View style={{ width: 14, height: 4, borderRadius: 2, backgroundColor: on ? C.red : C.steel, marginTop: 9 }} />
    <Text style={{ flex: 1, color: on ? C.ink : C.steel, fontFamily: on ? F.bodyMed : F.body, fontSize: 15, lineHeight: 21 }}>{text}</Text>
  </View>
);
const card = { backgroundColor: C.card, borderRadius: 12, padding: 14 } as const;
