import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { authMessage, useAuth } from '../auth/AuthProvider';
import { getPlan, setSetting, wipeLocalData, type Plan } from '../db/queries';
import { useSQLiteContext } from '../db/sqlite';
import { previewDowngrade, storeConnected } from '../lib/purchases';
import { ask } from '../ui/ask';
import { Chip, Title } from '../ui/kit';
import { C, F } from '../ui/theme';

const PROVIDER = { apple: 'Apple', google: 'Google', email: 'email', preview: 'preview account' } as const;

/** Account details, plan, sign out, and delete account (required by the App Store). */
export default function AccountScreen() {
  const db = useSQLiteContext();
  const auth = useAuth();
  const [plan, setPlan] = useState<Plan>('basic');
  const [err, setErr] = useState<string | null>(null);
  useFocusEffect(useCallback(() => { getPlan(db).then(setPlan); }, [db]));
  const a = auth.account;

  const signOut = async () => {
    await auth.signOut();
    router.dismissAll();
    router.replace('/welcome');
  };
  const remove = () => ask('Delete your account?', 'This deletes your account and every workout, routine and sticker on this phone. It cannot be undone.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete everything', style: 'destructive', onPress: async () => {
      try {
        await auth.deleteAccount();
        await wipeLocalData(db);
        router.dismissAll();
        router.replace('/welcome');
      } catch (e) { setErr(authMessage(e) ?? 'Could not delete the account.'); }
    } },
  ]);
  const manage = () => Linking.openURL(Platform.OS === 'android'
    ? 'https://play.google.com/store/account/subscriptions'
    : 'https://apps.apple.com/account/subscriptions');

  return (
    <ScrollView style={{ backgroundColor: C.rubber }} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <Title small={a ? `Signed in with ${PROVIDER[a.provider]}` : 'Not signed in'}>{a?.name || a?.email || 'Guest'}</Title>
      {a?.name && a.email ? <Text style={{ color: C.steel, fontFamily: F.body, marginTop: 4 }}>{a.email}</Text> : null}

      <Text style={h}>Plan</Text>
      <View style={row}>
        <Text style={{ color: C.ink, fontFamily: F.display, fontSize: 22, textTransform: 'uppercase' }}>{plan}</Text>
        {plan === 'basic'
          ? <Chip title="Go Premium" active onPress={() => router.push('/premium')} />
          : <Chip title="Manage subscription" onPress={storeConnected ? manage : async () => { await previewDowngrade(db); setPlan('basic'); }} />}
      </View>

      <Text style={h}>Backup</Text>
      <Text style={p}>Your log is saved on this phone. Cloud backup to your account comes in a later build.</Text>

      {a ? (
        <>
          <Pressable onPress={signOut} style={[row, { marginTop: 24 }]} accessibilityRole="button">
            <Text style={{ color: C.ink, fontFamily: F.bodySemi, fontSize: 16 }}>Sign out</Text>
          </Pressable>
          <Pressable onPress={remove} style={[row, { marginTop: 10 }]} accessibilityRole="button">
            <Text style={{ color: C.red, fontFamily: F.bodySemi, fontSize: 16 }}>Delete account</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Pressable onPress={() => router.push('/welcome')} style={[row, { marginTop: 24 }]} accessibilityRole="button">
            <Text style={{ color: C.ink, fontFamily: F.bodySemi, fontSize: 16 }}>Sign in or create an account</Text>
          </Pressable>
          <Pressable onPress={() => ask('Erase this phone’s log?', 'Every workout, routine and sticker is deleted. It cannot be undone.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Erase', style: 'destructive', onPress: async () => { await wipeLocalData(db); await setSetting(db, 'onboarded', ''); router.dismissAll(); router.replace('/welcome'); } },
          ])} style={[row, { marginTop: 10 }]} accessibilityRole="button">
            <Text style={{ color: C.red, fontFamily: F.bodySemi, fontSize: 16 }}>Erase data on this phone</Text>
          </Pressable>
        </>
      )}
      {err ? <Text style={{ color: C.red, fontFamily: F.bodyMed, marginTop: 10 }}>{err}</Text> : null}
    </ScrollView>
  );
}

const h = { color: C.ink, fontFamily: F.bold, fontSize: 18, marginTop: 24, marginBottom: 8 } as const;
const p = { color: C.steel, fontFamily: F.body, fontSize: 14, lineHeight: 20 } as const;
const row = { backgroundColor: C.card, borderRadius: 12, padding: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' } as const;
