import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { exerciseNames, getSetting, saveRoutine, setSetting } from '../../db/queries';
import { useSQLiteContext } from '../../db/sqlite';
import { CREATOR_DISCOUNT, disciplineLabel, getCreator, type CreatorProgram } from '../../lib/creators';
import { ChalkButton, Chip } from '../../ui/kit';
import { C, F } from '../../ui/theme';

/** A creator's own space: their look, their programs, their videos, their code. */
export default function CreatorSpace() {
  const db = useSQLiteContext();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const c = getCreator(slug);
  const [names, setNames] = useState<Record<string, string>>({});
  const [code, setCode] = useState<string | null>(null);
  const [following, setFollowing] = useState<string[]>([]);
  const [saved, setSaved] = useState<string | null>(null);

  useFocusEffect(useCallback(() => {
    exerciseNames(db).then(setNames);
    getSetting(db, 'promo_code').then(setCode);
    getSetting(db, 'following').then((v) => setFollowing(v ? (JSON.parse(v) as string[]) : []));
  }, [db]));

  if (!c) return <Text style={{ color: C.steel, padding: 20, fontFamily: F.body }}>This creator page is gone.</Text>;
  const applied = code === c.code;
  const follows = following.includes(c.slug);

  const apply = async () => {
    await setSetting(db, 'promo_code', c.code);
    await setSetting(db, 'creator', c.slug);
    setCode(c.code);
  };
  const follow = async () => {
    const next = follows ? following.filter((x) => x !== c.slug) : [...following, c.slug];
    await setSetting(db, 'following', JSON.stringify(next));
    setFollowing(next);
  };
  const save = async (p: CreatorProgram) => {
    for (const d of p.days) {
      await saveRoutine(db, {
        name: `${p.name} · ${d.name}`,
        exercises: d.lifts.map((l) => ({ exerciseId: l.exerciseId, sets: Array.from({ length: l.sets }, () => ({ kind: 'main' as const, weight: 0, reps: l.reps })) })),
      });
    }
    setSaved(p.id);
  };

  return (
    <ScrollView style={{ backgroundColor: C.rubber }} contentContainerStyle={{ paddingBottom: 40 }}>
      <Stack.Screen options={{ title: c.name.toUpperCase() }} />
      <View style={{ backgroundColor: C.bg, padding: 20, borderBottomWidth: 6, borderBottomColor: c.accent }}>
        <Text style={{ color: c.accent, fontFamily: F.bodySemi, fontSize: 13 }}>{c.handle}</Text>
        <Text style={{ color: C.ink, fontFamily: F.display, fontSize: 40, lineHeight: 42, textTransform: 'uppercase' }}>{c.name}</Text>
        <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 13 }}>{disciplineLabel(c.discipline)} · {c.tagline}</Text>
        <Text style={{ color: C.chalk, fontFamily: F.body, fontSize: 15, lineHeight: 22, marginTop: 10 }}>{c.bio}</Text>
        <View style={{ flexDirection: 'row', marginTop: 12 }}>
          <Chip title={follows ? 'Following' : 'Follow'} active={follows} onPress={follow} />
        </View>
      </View>

      <View style={{ padding: 16 }}>
        <View style={{ backgroundColor: C.card, borderRadius: 12, padding: 14, borderLeftWidth: 6, borderLeftColor: c.accent }}>
          <Text style={{ color: C.steel, fontFamily: F.bodySemi, fontSize: 12 }}>CREATOR CODE</Text>
          <Text style={{ color: C.ink, fontFamily: F.display, fontSize: 32, letterSpacing: 2 }}>{c.code}</Text>
          <Text style={{ color: C.chalk, fontFamily: F.body, fontSize: 14 }}>{CREATOR_DISCOUNT}% off Premium</Text>
          {applied
            ? <Text style={{ color: c.accent, fontFamily: F.bold, fontSize: 16, marginTop: 10 }}>Code applied</Text>
            : <ChalkButton title="Use this code" onPress={apply} style={{ marginTop: 12, height: 48 }} />}
          {applied ? <Chip title="See Premium" onPress={() => router.push('/premium')} /> : null}
        </View>

        <Text style={h}>Programs</Text>
        {c.programs.map((p) => (
          <View key={p.id} style={{ backgroundColor: C.card, borderRadius: 12, padding: 14, marginBottom: 10 }}>
            <Text style={{ color: C.ink, fontFamily: F.display, fontSize: 22, textTransform: 'uppercase' }}>{p.name}</Text>
            <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 14, marginVertical: 6 }}>{p.summary}</Text>
            {p.days.map((d) => (
              <Text key={d.name} style={{ color: C.chalk, fontFamily: F.body, fontSize: 13, marginTop: 4 }}>
                <Text style={{ fontFamily: F.bodySemi, color: C.ink }}>{d.name}: </Text>
                {d.lifts.map((l) => `${names[l.exerciseId] ?? l.exerciseId} ${l.sets}x${l.reps}`).join(', ')}
              </Text>
            ))}
            {saved === p.id ? (
              <Pressable onPress={() => router.push('/train')} style={{ marginTop: 12 }}>
                <Text style={{ color: c.accent, fontFamily: F.bold, fontSize: 16 }}>Saved to your routines ›</Text>
              </Pressable>
            ) : <ChalkButton title="Save to my routines" onPress={() => save(p)} style={{ marginTop: 12, height: 48 }} />}
          </View>
        ))}

        {c.videos.length ? <Text style={h}>Videos</Text> : null}
        {c.videos.map((v) => (
          <Pressable key={v.url} onPress={() => Linking.openURL(v.url)} style={{ backgroundColor: C.card, borderRadius: 12, padding: 14, marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text style={{ color: c.accent, fontSize: 16 }}>▶</Text>
            <Text style={{ color: C.ink, fontFamily: F.bodyMed, fontSize: 15, flex: 1 }}>{v.title}</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const h = { color: C.ink, fontFamily: F.bold, fontSize: 20, marginTop: 22, marginBottom: 10 } as const;
