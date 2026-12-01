import { router, useFocusEffect } from 'expo-router';
import { useAuth } from '../../auth/AuthProvider';
import { useSQLiteContext } from '../../db/sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getHomeEquipment, getPlan, getProfile, getUnit, listStickers, setSetting, setUnit, type Plan } from '../../db/queries';
import { HOME_EQUIPMENT_CHOICES } from '../../lib/swaps';
import { Chip, Stamp, Title } from '../../ui/kit';
import { C, F } from '../../ui/theme';

export default function Me() {
  const db = useSQLiteContext();
  const { account } = useAuth();
  const [plan, setPlan] = useState<Plan>('basic');
  const [stickers, setStickers] = useState(0);
  const [unit, setU] = useState<'lb' | 'kg'>('lb');
  const [bw, setBw] = useState('');
  const [sex, setSex] = useState<'male' | 'female' | null>(null);
  const [equip, setEquip] = useState<string[]>([]);
  useFocusEffect(useCallback(() => {
    getUnit(db).then(setU);
    getProfile(db).then((p) => { setBw(p.bodyweight ? String(p.bodyweight) : ''); setSex(p.sex); });
    getHomeEquipment(db).then(setEquip);
    getPlan(db).then(setPlan);
    listStickers(db).then((r) => setStickers(r.length));
  }, [db]));
  const choose = async (u: 'lb' | 'kg') => { await setUnit(db, u); setU(u); };
  const toggleEquip = async (x: string) => {
    const next = equip.includes(x) ? equip.filter((e) => e !== x) : [...equip, x];
    await setSetting(db, 'home_equipment', JSON.stringify(next));
    setEquip(next);
  };
  const pickSex = async (x: 'male' | 'female') => { await setSetting(db, 'sex', x); setSex(x); };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.rubber }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Title>Me</Title>
        <Pressable onPress={() => router.push('/account')} style={[row, { marginTop: 14 }]} accessibilityRole="button">
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.ink, fontFamily: F.bold, fontSize: 18 }}>{account ? (account.name || account.email) : 'Not signed in'}</Text>
            <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 13 }}>{account ? 'Account, plan, sign out' : 'Sign in to keep your log with your account'}</Text>
          </View>
          <Stamp text={plan.toUpperCase()} size={13} />
        </Pressable>
        {plan === 'basic' ? (
          <Pressable onPress={() => router.push('/premium')} style={[row, { marginTop: 10, borderLeftWidth: 6, borderLeftColor: C.red }]} accessibilityRole="button">
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.ink, fontFamily: F.display, fontSize: 20, textTransform: 'uppercase' }}>Go Premium</Text>
              <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 13 }}>AI coach that remembers, voice notes, community</Text>
            </View>
            <Text style={arrow}>›</Text>
          </Pressable>
        ) : null}
        <Pressable onPress={() => router.push('/stickers')} style={[row, { marginTop: 10 }]} accessibilityRole="button">
          <Text style={{ flex: 1, color: C.ink, fontFamily: F.bodySemi, fontSize: 16 }}>Sticker book</Text>
          <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 14, marginRight: 8 }}>{stickers} earned</Text>
          <Text style={arrow}>›</Text>
        </Pressable>
        <Pressable onPress={() => router.push('/creators')} style={[row, { marginTop: 10 }]} accessibilityRole="button">
          <Text style={{ flex: 1, color: C.ink, fontFamily: F.bodySemi, fontSize: 16 }}>Creators</Text>
          <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 14, marginRight: 8 }}>Programs and codes</Text>
          <Text style={arrow}>›</Text>
        </Pressable>
        <Pressable onPress={() => router.push('/community')} style={[row, { marginTop: 10 }]} accessibilityRole="button">
          <Text style={{ flex: 1, color: C.ink, fontFamily: F.bodySemi, fontSize: 16 }}>Community</Text>
          <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 14, marginRight: 8 }}>Coming soon</Text>
          <Text style={arrow}>›</Text>
        </Pressable>

        <Text style={[h, { fontSize: 22, marginTop: 30 }]}>Settings</Text>
        <Text style={h}>Weight unit</Text>
        <Text style={p}>Sets plate colours and rounding. Weights already logged are not converted.</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip title="Pounds (lb)" active={unit === 'lb'} onPress={() => choose('lb')} />
          <Chip title="Kilograms (kg)" active={unit === 'kg'} onPress={() => choose('kg')} />
        </View>

        <Text style={h}>Strength levels</Text>
        <Text style={p}>Your bodyweight and sex rate each main lift from Beginner to Elite. Stays on this phone.</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <TextInput value={bw} onChangeText={setBw} onBlur={() => setSetting(db, 'bodyweight', String(Number(bw) || 0))}
            keyboardType="decimal-pad" placeholder="Bodyweight" placeholderTextColor={C.dim} accessibilityLabel="Bodyweight"
            style={{ width: 130, height: 44, borderRadius: 10, backgroundColor: C.card, color: C.ink, paddingHorizontal: 12, fontFamily: F.bold, fontSize: 18 }} />
          <Text style={{ color: C.steel, fontFamily: F.body }}>{unit}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip title="Male" active={sex === 'male'} onPress={() => pickSex('male')} />
          <Chip title="Female" active={sex === 'female'} onPress={() => pickSex('female')} />
        </View>

        <Text style={h}>Home equipment</Text>
        <Text style={p}>Program days marked Home swap each lift for one you can do with this. Bodyweight is always on.</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {HOME_EQUIPMENT_CHOICES.map((x) => (
            <Chip key={x} title={x[0].toUpperCase() + x.slice(1) + (x === 'dumbbell' || x === 'kettlebell' || x === 'band' ? 's' : '')}
              active={x === 'bodyweight' || equip.includes(x)} onPress={() => x !== 'bodyweight' && toggleEquip(x)} />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const h = { color: C.ink, fontFamily: F.bold, fontSize: 18, marginTop: 22 } as const;
const row = { backgroundColor: C.card, borderRadius: 12, padding: 14, flexDirection: 'row', alignItems: 'center' } as const;
const arrow = { color: C.steel, fontFamily: F.bold, fontSize: 24 } as const;
const p = { color: C.steel, fontFamily: F.body, fontSize: 13, marginBottom: 8 } as const;
