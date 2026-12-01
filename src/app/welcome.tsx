import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { authMessage, useAuth } from '../auth/AuthProvider';
import { getSetting } from '../db/queries';
import { useSQLiteContext } from '../db/sqlite';
import { Barbell } from '../ui/Barbell';
import { C, F } from '../ui/theme';

/** First screen: sign in with Apple, Google or email, or skip and keep everything on the phone. */
export default function Welcome() {
  const db = useSQLiteContext();
  const auth = useAuth();
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const next = async () => {
    router.replace((await getSetting(db, 'onboarded')) ? '/' : '/onboarding');
  };
  const run = (key: string, fn: () => Promise<void>) => async () => {
    setErr(null); setBusy(key);
    try { await fn(); await next(); } catch (e) { setErr(authMessage(e)); } finally { setBusy(null); }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 24, justifyContent: 'space-between' }}>
        <View style={{ marginTop: 40 }}>
          <View style={{ alignSelf: 'flex-start', marginBottom: 18 }}><Barbell weight={315} width={220} height={52} /></View>
          <Text style={{ color: C.ink, fontFamily: F.display, fontSize: 64, lineHeight: 60, textTransform: 'uppercase' }}>Iron{'\n'}Log</Text>
          <View style={{ height: 6, width: 64, backgroundColor: C.red, marginTop: 14, marginBottom: 14 }} />
          <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 17, lineHeight: 24 }}>
            Every set, every PR, kept for good.{'\n'}Warm-ups, top sets and back-offs, at the gym or at home.
          </Text>
        </View>

        <View style={{ gap: 10, marginTop: 32 }}>
          {Platform.OS !== 'android' ? (
            <AuthButton label="Continue with Apple" icon={<AppleMark />} dark busy={busy === 'apple'} onPress={run('apple', auth.signInApple)} />
          ) : null}
          <AuthButton label="Continue with Google" icon={<GoogleMark />} busy={busy === 'google'} onPress={run('google', auth.signInGoogle)} />
          <AuthButton label="Sign up with email" outline onPress={() => router.push({ pathname: '/email', params: { mode: 'signup' } })} />
          {err ? <Text style={{ color: C.red, fontFamily: F.bodyMed, fontSize: 14 }}>{err}</Text> : null}
          <Pressable onPress={() => router.push({ pathname: '/email', params: { mode: 'signin' } })} style={{ paddingVertical: 10, alignItems: 'center' }}>
            <Text style={{ color: C.ink, fontFamily: F.bodySemi, fontSize: 15 }}>I already have an account</Text>
          </Pressable>
          <Pressable onPress={next} style={{ paddingVertical: 6, alignItems: 'center' }} accessibilityRole="button">
            <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 14 }}>Use without an account</Text>
            <Text style={{ color: C.dim, fontFamily: F.body, fontSize: 12, marginTop: 2 }}>Your log stays on this phone only</Text>
          </Pressable>
          {!auth.configured ? (
            <Text style={{ color: C.dim, fontFamily: F.body, fontSize: 11, textAlign: 'center', marginTop: 6 }}>
              Preview build: sign-in is simulated until the account service is connected.
            </Text>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function AuthButton({ label, icon, dark, outline, busy, onPress }: {
  label: string; icon?: React.ReactNode; dark?: boolean; outline?: boolean; busy?: boolean; onPress: () => void;
}) {
  const bg = dark ? '#000' : outline ? 'transparent' : C.chalk;
  const fg = dark || outline ? C.ink : '#111';
  return (
    <Pressable onPress={onPress} disabled={busy} accessibilityRole="button"
      style={({ pressed }) => ({
        height: 54, borderRadius: 10, backgroundColor: bg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
        borderWidth: dark || outline ? 1 : 0, borderColor: outline ? '#3a3b3f' : '#2b2c2f', opacity: pressed ? 0.8 : 1,
      })}>
      {busy ? <ActivityIndicator color={fg} /> : (<>{icon}<Text style={{ color: fg, fontFamily: F.bodySemi, fontSize: 17 }}>{label}</Text></>)}
    </Pressable>
  );
}

const AppleMark = () => (
  <Svg width={18} height={20} viewBox="0 0 16 20">
    <Path fill="#fff" d="M13.4 10.6c0-2.5 2-3.7 2.1-3.8-1.2-1.7-3-1.9-3.6-1.9-1.5-.2-3 .9-3.7.9-.8 0-2-.9-3.2-.9C3.3 4.9 1.8 5.8 1 7.3c-1.7 2.9-.4 7.2 1.2 9.6.8 1.2 1.8 2.5 3 2.4 1.2-.1 1.7-.8 3.2-.8s1.9.8 3.2.8c1.3 0 2.2-1.2 3-2.4.9-1.3 1.3-2.6 1.3-2.7 0 0-2.6-1-2.5-3.6zM11 3.3c.7-.8 1.1-1.9 1-3-1 0-2.1.6-2.8 1.5-.6.7-1.2 1.8-1 2.9 1 .1 2.1-.5 2.8-1.4z" />
  </Svg>
);

const GoogleMark = () => (
  <Svg width={18} height={18} viewBox="0 0 48 48">
    <Path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.800 2.400 30.300 0 24 0 14.600 0 6.600 5.400 2.700 13.200l7.900 6.200C12.500 13.600 17.800 9.500 24 9.500z" />
    <Path fill="#4285F4" d="M46.100 24.500c0-1.600-.1-3.100-.4-4.500H24v9h12.400c-.5 2.900-2.200 5.300-4.600 6.900l7.200 5.600c4.200-3.900 7.100-9.600 7.100-17z" />
    <Path fill="#FBBC05" d="M10.500 28.600c-.5-1.400-.8-3-.8-4.600s.3-3.200.8-4.600l-7.900-6.200C1 16.400 0 20.100 0 24s1 7.600 2.700 10.800l7.800-6.200z" />
    <Path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.200-5.600c-2.200 1.500-5.100 2.400-8.700 2.400-6.200 0-11.500-4.200-13.400-9.800l-7.900 6.200C6.600 42.600 14.600 48 24 48z" />
  </Svg>
);
