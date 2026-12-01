import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from '../../db/sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getHomeEquipment, getProfile, getUnit, setSetting, setUnit } from '../../db/queries';
import { HOME_EQUIPMENT_CHOICES } from '../../lib/swaps';
import { Chip, Title } from '../../ui/kit';
import { C, F } from '../../ui/theme';

export default function Settings() {
  const db = useSQLiteContext();
  const [unit, setU] = useState<'lb' | 'kg'>('lb');
  const [bw, setBw] = useState('');
  const [sex, setSex] = useState<'male' | 'female' | null>(null);
  const [equip, setEquip] = useState<string[]>([]);
  useFocusEffect(useCallback(() => {
    getUnit(db).then(setU);
    getProfile(db).then((p) => { setBw(p.bodyweight ? String(p.bodyweight) : ''); setSex(p.sex); });
    getHomeEquipment(db).then(setEquip);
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
      <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        <Title>Settings</Title>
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
const p = { color: C.steel, fontFamily: F.body, fontSize: 13, marginBottom: 8 } as const;
