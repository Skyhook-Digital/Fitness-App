import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from '../../db/sqlite';
import { useCallback, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getUnit, listStickers, type StickerRow } from '../../db/queries';
import { Title } from '../../ui/kit';
import { StickerView } from '../../ui/Sticker';
import { C, F } from '../../ui/theme';

/** Every sticker you've earned, like a gym bag covered in them. */
export default function StickerBook() {
  const db = useSQLiteContext();
  const [rows, setRows] = useState<StickerRow[]>([]);
  const [unit, setUnit] = useState<'lb' | 'kg'>('lb');
  useFocusEffect(useCallback(() => { listStickers(db).then(setRows); getUnit(db).then(setUnit); }, [db]));
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.rubber }} edges={['top']}>
      <FlatList
        data={rows}
        keyExtractor={(x) => x.key}
        numColumns={2}
        columnWrapperStyle={{ justifyContent: 'space-around', marginBottom: 18 }}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        ListHeaderComponent={<View style={{ marginBottom: 16 }}><Title small={`${rows.length} earned`}>Sticker book</Title></View>}
        ListEmptyComponent={
          <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 15 }}>
            Hit a PR or load a new plate milestone (135, 225, 315, 405…) and a sticker lands here.
          </Text>
        }
        renderItem={({ item, index }) => (
          <StickerView kind={item.kind} title={item.title} subtitle={item.subtitle} weight={item.weight} unit={unit} size={140} tilt={[-6, 5, -3, 7][index % 4]} />
        )}
      />
    </SafeAreaView>
  );
}
