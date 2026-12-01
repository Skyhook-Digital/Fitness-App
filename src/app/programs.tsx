import { router } from 'expo-router';
import { Pressable, ScrollView, Text } from 'react-native';
import { TEMPLATES } from '../lib/programs';
import { s as k } from '../ui/kit';
import { C, F } from '../ui/theme';

/** Pre-built programs, shown only when someone asks to browse them. */
export default function BrowsePrograms() {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.rubber }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 14, marginBottom: 12 }}>
        Pick one and the app plans each session and moves your weights up as you hit your reps. You can end it any time.
      </Text>
      {TEMPLATES.map((tp) => (
        <Pressable key={tp.id} onPress={() => router.push({ pathname: '/program-setup', params: { template: tp.id } })}
          style={({ pressed }) => [k.card, { marginBottom: 10 }, pressed && { opacity: 0.8 }]}>
          <Text style={{ color: C.ink, fontFamily: F.display, fontSize: 22, textTransform: 'uppercase' }}>{tp.name}</Text>
          <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 13 }}>{tp.style} · {tp.level} · {tp.daysPerWeek}</Text>
          <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 13, marginTop: 4 }}>{tp.summary}</Text>
          <Text style={{ color: C.chalk, fontFamily: F.bodySemi, fontSize: 13, marginTop: 6 }}>
            {tp.days.map((d) => d.name).join(' · ')}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
