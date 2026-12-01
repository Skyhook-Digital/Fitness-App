import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getUnit, setUnit } from '../../db/queries';
import { Chip, Title } from '../../ui/kit';
import { C, F } from '../../ui/theme';

export default function Settings() {
  const db = useSQLiteContext();
  const [unit, setU] = useState<'lb' | 'kg'>('lb');
  useFocusEffect(useCallback(() => { getUnit(db).then(setU); }, [db]));
  const choose = async (u: 'lb' | 'kg') => { await setUnit(db, u); setU(u); };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.rubber, padding: 16 }} edges={['top']}>
      <Title>Settings</Title>
      <Text style={{ color: C.ink, fontFamily: F.bold, fontSize: 18, marginTop: 20 }}>Weight unit</Text>
      <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 13, marginBottom: 8 }}>
        Sets plate colours and rounding. Weights already logged are not converted.
      </Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip title="Pounds (lb)" active={unit === 'lb'} onPress={() => choose('lb')} />
        <Chip title="Kilograms (kg)" active={unit === 'kg'} onPress={() => choose('kg')} />
      </View>
    </SafeAreaView>
  );
}
