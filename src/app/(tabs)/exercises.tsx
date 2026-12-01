import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from '../../db/sqlite';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { listExercises, type Exercise } from '../../db/queries';
import { Title } from '../../ui/kit';
import { C, F } from '../../ui/theme';

export default function Exercises() {
  const db = useSQLiteContext();
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<Exercise[]>([]);
  useFocusEffect(useCallback(() => { listExercises(db, q).then(setRows); }, [db, q]));
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.rubber }} edges={['top']}>
      <View style={{ padding: 16, paddingBottom: 8 }}>
        <Title small={`${rows.length} lifts`}>Exercises</Title>
        <TextInput value={q} onChangeText={setQ} placeholder="Search" placeholderTextColor={C.dim} style={search} />
      </View>
      <FlatList
        data={rows}
        keyExtractor={(x) => x.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push(`/exercise/${item.id}`)} style={({ pressed }) => [row, pressed && { opacity: 0.7 }]}>
            <Text style={{ color: C.ink, fontFamily: F.bold, fontSize: 18 }}>{item.name}</Text>
            <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 13 }}>{item.muscle} · {item.equipment}</Text>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const search = { marginTop: 12, height: 44, borderRadius: 10, backgroundColor: C.card, color: C.ink, paddingHorizontal: 12, fontFamily: F.body, fontSize: 16 } as const;
const row = { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line } as const;
