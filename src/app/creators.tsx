import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { CREATOR_DISCOUNT, CREATORS, DISCIPLINES, disciplineLabel, type Discipline } from '../lib/creators';
import { Chip } from '../ui/kit';
import { C, F } from '../ui/theme';

/** Every creator space, filterable by the kind of lifting they coach. */
export default function Creators() {
  const [filter, setFilter] = useState<Discipline | null>(null);
  const list = filter ? CREATORS.filter((c) => c.discipline === filter) : CREATORS;
  return (
    <ScrollView style={{ backgroundColor: C.rubber }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 14, marginBottom: 12 }}>
        Programs and videos from lifters across the sport. Every creator code takes {CREATOR_DISCOUNT}% off Premium.
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 14 }}>
        <Chip title="All" active={!filter} onPress={() => setFilter(null)} />
        {DISCIPLINES.map((d) => (
          <Chip key={d.key} title={d.label} active={filter === d.key} onPress={() => setFilter(d.key)} />
        ))}
      </ScrollView>
      {list.length === 0 ? (
        <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 14 }}>No creators here yet.</Text>
      ) : list.map((c) => (
        <Pressable key={c.slug} onPress={() => router.push(`/creator/${c.slug}`)} accessibilityRole="button"
          style={({ pressed }) => ({ backgroundColor: C.card, borderRadius: 12, padding: 14, marginBottom: 10, borderLeftWidth: 6, borderLeftColor: c.accent, opacity: pressed ? 0.8 : 1 })}>
          <Text style={{ color: c.accent, fontFamily: F.bodySemi, fontSize: 12, textTransform: 'uppercase' }}>{disciplineLabel(c.discipline)}</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Text style={{ color: C.ink, fontFamily: F.display, fontSize: 24, textTransform: 'uppercase' }}>{c.name}</Text>
            <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 12 }}>{c.handle}</Text>
          </View>
          <Text style={{ color: C.chalk, fontFamily: F.body, fontSize: 14, marginTop: 4 }}>
            {c.programs.map((p) => p.name).join(' · ')}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
