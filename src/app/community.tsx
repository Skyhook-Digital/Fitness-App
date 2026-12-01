import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { getSetting, setSetting } from '../db/queries';
import { useSQLiteContext } from '../db/sqlite';
import { ChalkButton, Stamp, Title } from '../ui/kit';
import { C, F } from '../ui/theme';

const COMING = [
  ['PR wall', 'Your PR stickers go up on a shared wall. Others can slap a chalk hand on them.'],
  ['Crews', 'Small groups by how you train: powerlifting, bodybuilding, strongman, home gym.'],
  ['Share a routine', 'Post a routine you built. Anyone can save it and run it.'],
];

/** Community (Premium). Coming soon: the plan, and a switch to be told when it opens. */
export default function Community() {
  const db = useSQLiteContext();
  const [notify, setNotify] = useState(false);
  useEffect(() => { getSetting(db, 'community_notify').then((v) => setNotify(v === '1')); }, [db]);
  const toggle = async () => { await setSetting(db, 'community_notify', notify ? '0' : '1'); setNotify(!notify); };
  return (
    <ScrollView style={{ backgroundColor: C.rubber }} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Title small="Premium">Community</Title>
        <Stamp text="SOON" />
      </View>
      <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 15, lineHeight: 22, marginTop: 8 }}>
        A place to lift together, without the noise of a social feed.
      </Text>
      {COMING.map(([t, b]) => (
        <View key={t} style={{ backgroundColor: C.card, borderRadius: 12, padding: 14, marginTop: 12 }}>
          <Text style={{ color: C.ink, fontFamily: F.display, fontSize: 20, textTransform: 'uppercase' }}>{t}</Text>
          <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 14, marginTop: 4, lineHeight: 20 }}>{b}</Text>
        </View>
      ))}
      <ChalkButton title={notify ? "You're on the list" : 'Tell me when it opens'} onPress={toggle} style={{ marginTop: 20 }} />
    </ScrollView>
  );
}
