import { Barlow_400Regular, Barlow_500Medium, Barlow_600SemiBold } from '@expo-google-fonts/barlow';
import {
  BarlowCondensed_600SemiBold, BarlowCondensed_700Bold, BarlowCondensed_800ExtraBold, useFonts,
} from '@expo-google-fonts/barlow-condensed';
import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { Suspense } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { migrate } from '../db/schema';
import { C, F } from '../ui/theme';

const Loading = () => (
  <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center' }}>
    <ActivityIndicator color={C.chalk} />
  </View>
);

export default function RootLayout() {
  const [loaded] = useFonts({
    BarlowCondensed_600SemiBold, BarlowCondensed_700Bold, BarlowCondensed_800ExtraBold,
    Barlow_400Regular, Barlow_500Medium, Barlow_600SemiBold,
  });
  if (!loaded) return <Loading />;
  return (
    <Suspense fallback={<Loading />}>
      <SQLiteProvider databaseName="ironlog.db" onInit={migrate} useSuspense>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: C.bg },
            headerTintColor: C.ink,
            headerTitleStyle: { fontFamily: F.display, fontSize: 20 },
            contentStyle: { backgroundColor: C.rubber },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="workout/[id]" options={{ title: 'WORKOUT' }} />
          <Stack.Screen name="exercise/[id]" options={{ title: 'PROGRESS' }} />
          <Stack.Screen name="pick-exercise" options={{ title: 'ADD EXERCISE', presentation: 'modal' }} />
        </Stack>
      </SQLiteProvider>
    </Suspense>
  );
}
