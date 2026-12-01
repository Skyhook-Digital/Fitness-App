import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { getSetting } from '../../db/queries';
import { useSQLiteContext } from '../../db/sqlite';
import { C, F } from '../../ui/theme';

const Bar = ({ focused }: { focused: boolean }) => (
  <View style={{ width: 22, height: 4, borderRadius: 2, backgroundColor: focused ? C.red : '#38393c' }} />
);

export default function TabsLayout() {
  const db = useSQLiteContext();
  // First launch goes to the welcome screen (sign in or skip), then the two setup questions.
  const [onboarded, setOnboarded] = useState<boolean | null>(null);
  useEffect(() => { getSetting(db, 'onboarded').then((v) => setOnboarded(!!v)); }, [db]);
  if (onboarded === null) return <View style={{ flex: 1, backgroundColor: C.rubber }} />;
  if (!onboarded) return <Redirect href="/welcome" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: '#0f0f10', borderTopColor: C.line, height: 76, paddingTop: 10, paddingBottom: 14 },
        tabBarActiveTintColor: C.ink,
        tabBarInactiveTintColor: C.steel,
        tabBarLabelStyle: { fontFamily: F.bodySemi, fontSize: 12 },
        tabBarIcon: Bar,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Log' }} />
      <Tabs.Screen name="train" options={{ title: 'Train' }} />
      <Tabs.Screen name="coach" options={{ title: 'Coach' }} />
      <Tabs.Screen name="exercises" options={{ title: 'Lifts' }} />
      <Tabs.Screen name="me" options={{ title: 'Me' }} />
    </Tabs>
  );
}
