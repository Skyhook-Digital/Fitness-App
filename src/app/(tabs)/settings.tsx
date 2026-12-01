import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getProfile, getUnit, setSetting, setUnit } from '../../db/queries';
import { Chip, Title } from '../../ui/kit';
import { C, F } from '../../ui/theme';

export default function Settings() {
  const db = useSQLiteContext();
  const [unit, setU] = useState<'lb' | 'kg'>('lb');
  const [bw, setBw] = useState('');
  const [sex, setSex] = useState<'male' | 'female' | null>(null);
  useFocusEffect(useCallback(() => {
    getUnit(db).then(setU);
    getProfile(db).then((p) => { setBw(p.bodyweight ? String(p.bodyweight) : ''); setSex(p.sex); });
  }, [db]));
  const choose = async (u: 'lb' | 'kg') => { await setUnit(db, u); setU(u); };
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
          <TextInput value={bw} onChangeText={setBw} onEndEditing={() => setSetting(db, 'bodyweight', String(Number(bw) || 0))}
            keyboardType="decimal-pad" placeholder="Bodyweight" placeholderTextColor={C.dim} accessibilityLabel="Bodyweight"
            style={{ width: 130, height: 44, borderRadius: 10, backgroundColor: C.card, color: C.ink, paddingHorizontal: 12, fontFamily: F.bold, fontSize: 18 }} />
          <Text style={{ color: C.steel, fontFamily: F.body }}>{unit}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip title="Male" active={sex === 'male'} onPress={() => pickSex('male')} />
          <Chip title="Female" active={sex === 'female'} onPress={() => pickSex('female')} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const h = { color: C.ink, fontFamily: F.bold, fontSize: 18, marginTop: 22 } as const;
const p = { color: C.steel, fontFamily: F.body, fontSize: 13, marginBottom: 8 } as const;
