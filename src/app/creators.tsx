import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { CREATORS } from '../lib/creators';
import { C, F } from '../ui/theme';

/** Every creator space, each card in that creator's colour. */
export default function Creators() {
  return (
    <ScrollView style={{ backgroundColor: C.rubber }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 14, marginBottom: 12 }}>
        Programs and videos from the lifters you follow. Save any program to your routines.
      </Text>
      {CREATORS.map((c) => (
        <Pressable key={c.slug} onPress={() => router.push(`/creator/${c.slug}`)} accessibilityRole="button"
          style={({ pressed }) => ({ backgroundColor: C.card, borderRadius: 12, padding: 14, marginBottom: 10, borderLeftWidth: 6, borderLeftColor: c.accent, opacity: pressed ? 0.8 : 1 })}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Text style={{ color: C.ink, fontFamily: F.display, fontSize: 24, textTransform: 'uppercase' }}>{c.name}</Text>
            <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 12 }}>{c.handle}</Text>
          </View>
          <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 13 }}>{c.tagline}</Text>
          <Text style={{ color: C.chalk, fontFamily: F.body, fontSize: 14, marginTop: 6 }}>
            {c.programs.map((p) => p.name).join(' · ')}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
