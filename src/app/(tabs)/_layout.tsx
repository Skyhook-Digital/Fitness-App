import { Tabs } from 'expo-router/js-tabs';
import { View } from 'react-native';
import { C, F } from '../../ui/theme';

const Bar = ({ focused }: { focused: boolean }) => (
  <View style={{ width: 22, height: 4, borderRadius: 2, backgroundColor: focused ? C.red : '#38393c' }} />
);

export default function TabsLayout() {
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
      <Tabs.Screen name="programs" options={{ title: 'Programs' }} />
      <Tabs.Screen name="exercises" options={{ title: 'Exercises' }} />
      <Tabs.Screen name="stickers" options={{ title: 'Stickers' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}
