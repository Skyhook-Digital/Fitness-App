import { Barlow_400Regular, Barlow_500Medium, Barlow_600SemiBold } from '@expo-google-fonts/barlow';
import {
  BarlowCondensed_600SemiBold, BarlowCondensed_700Bold, BarlowCondensed_800ExtraBold, useFonts,
} from '@expo-google-fonts/barlow-condensed';
import { router, Stack } from 'expo-router';
import { SQLiteProvider } from '../db/sqlite';
import { StatusBar } from 'expo-status-bar';
import { Suspense } from 'react';
import { ActivityIndicator, Platform, Pressable, Text, View } from 'react-native';
import { AuthProvider } from '../auth/AuthProvider';
import { migrate } from '../db/schema';
import { C, F } from '../ui/theme';

const Loading = () => (
  <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center' }}>
    <ActivityIndicator color={C.chalk} />
  </View>
);

const WebBack = () => (
  <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={10} style={{ paddingHorizontal: 12 }}>
    <Text style={{ color: C.ink, fontFamily: F.bodySemi, fontSize: 16 }}>‹ Back</Text>
  </Pressable>
);

export default function RootLayout() {
  // Web preview ships its fonts in the page itself, so it loads none here.
  const [loaded, fontError] = useFonts(Platform.OS === 'web' ? {} : {
    BarlowCondensed_600SemiBold, BarlowCondensed_700Bold, BarlowCondensed_800ExtraBold,
    Barlow_400Regular, Barlow_500Medium, Barlow_600SemiBold,
  });
  if (!loaded && !fontError && Platform.OS !== 'web') return <Loading />;
  return (
    <AuthProvider>
      <Suspense fallback={<Loading />}>
        <SQLiteProvider databaseName="ironlog.db" onInit={migrate} useSuspense>
          <StatusBar style="light" />
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: C.bg },
              headerTintColor: C.ink,
              headerTitleStyle: { fontFamily: F.display, fontSize: 20 },
              contentStyle: { backgroundColor: C.rubber },
              // The web preview has no system back arrow image, so it gets a text one.
              ...(Platform.OS === 'web' ? { headerLeft: WebBack } : {}),
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="workout/[id]" options={{ title: 'WORKOUT' }} />
            <Stack.Screen name="exercise/[id]" options={{ title: 'PROGRESS' }} />
            <Stack.Screen name="pick-exercise" options={{ title: 'ADD EXERCISE', presentation: 'modal' }} />
            <Stack.Screen name="program-setup" options={{ title: 'PROGRAM' }} />
            <Stack.Screen name="programs" options={{ title: 'PROGRAMS' }} />
            <Stack.Screen name="routine/[id]" options={{ title: 'ROUTINE' }} />
            <Stack.Screen name="welcome" options={{ headerShown: false, animation: 'fade' }} />
            <Stack.Screen name="email" options={{ title: 'ACCOUNT' }} />
            <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
            <Stack.Screen name="account" options={{ title: 'ACCOUNT' }} />
            <Stack.Screen name="premium" options={{ title: 'PREMIUM', presentation: 'modal' }} />
            <Stack.Screen name="stickers" options={{ title: 'STICKER BOOK' }} />
            <Stack.Screen name="community" options={{ title: 'COMMUNITY' }} />
            <Stack.Screen name="creators" options={{ title: 'CREATORS' }} />
            <Stack.Screen name="creator/[slug]" options={{ title: 'CREATOR' }} />
          </Stack>
        </SQLiteProvider>
      </Suspense>
    </AuthProvider>
  );
}
