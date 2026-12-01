import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput } from 'react-native';
import { authMessage, useAuth } from '../auth/AuthProvider';
import { getSetting } from '../db/queries';
import { useSQLiteContext } from '../db/sqlite';
import { ChalkButton, Title } from '../ui/kit';
import { C, F } from '../ui/theme';

/** Email sign-up and sign-in. */
export default function EmailAuth() {
  const db = useSQLiteContext();
  const auth = useAuth();
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<'signup' | 'signin'>(params.mode === 'signin' ? 'signin' : 'signup');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const valid = /^\S+@\S+\.\S+$/.test(email.trim()) && pw.length >= 8;

  const submit = async () => {
    if (!valid) return setMsg({ text: 'Enter your email and a password of at least 8 characters.', bad: true });
    setBusy(true); setMsg(null);
    try {
      if (mode === 'signup') {
        const r = await auth.signUpEmail(email.trim(), pw);
        if (r === 'check-email') { setMsg({ text: `Check ${email.trim()} for a link to confirm your account, then sign in.` }); setMode('signin'); return; }
      } else {
        await auth.signInEmail(email.trim(), pw);
      }
      router.dismissAll();
      router.replace((await getSetting(db, 'onboarded')) ? '/' : '/onboarding');
    } catch (e) {
      const m = authMessage(e);
      if (m) setMsg({ text: m, bad: true });
    } finally { setBusy(false); }
  };

  const forgot = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setMsg({ text: 'Type your email first, then tap Forgot password.', bad: true });
    try { await auth.resetPassword(email.trim()); setMsg({ text: `A reset link is on its way to ${email.trim()}.` }); }
    catch (e) { setMsg({ text: authMessage(e) ?? 'Could not send the reset link.', bad: true }); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.rubber }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 12 }} keyboardShouldPersistTaps="handled">
        <Title small={mode === 'signup' ? 'New here' : 'Welcome back'}>{mode === 'signup' ? 'Create account' : 'Sign in'}</Title>
        <Text style={lab}>Email</Text>
        <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address"
          textContentType="emailAddress" placeholder="you@example.com" placeholderTextColor={C.dim} style={box} accessibilityLabel="Email" />
        <Text style={lab}>Password</Text>
        <TextInput value={pw} onChangeText={setPw} secureTextEntry autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
          textContentType={mode === 'signup' ? 'newPassword' : 'password'} placeholder="At least 8 characters" placeholderTextColor={C.dim}
          style={box} accessibilityLabel="Password" onSubmitEditing={submit} />
        {msg ? <Text style={{ color: msg.bad ? C.red : C.chalk, fontFamily: F.bodyMed, fontSize: 14 }}>{msg.text}</Text> : null}
        <ChalkButton title={busy ? '…' : mode === 'signup' ? 'Create account' : 'Sign in'} onPress={submit} style={{ marginTop: 8 }} />
        {mode === 'signin' ? (
          <Pressable onPress={forgot} style={{ paddingVertical: 8 }}>
            <Text style={{ color: C.steel, fontFamily: F.bodyMed, fontSize: 14 }}>Forgot password</Text>
          </Pressable>
        ) : null}
        <Pressable onPress={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setMsg(null); }} style={{ paddingVertical: 8 }}>
          <Text style={{ color: C.ink, fontFamily: F.bodySemi, fontSize: 15 }}>
            {mode === 'signup' ? 'Already have an account? Sign in' : 'New to Iron Log? Create an account'}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const lab = { color: C.steel, fontFamily: F.bodySemi, fontSize: 13, marginTop: 6 } as const;
const box = { height: 50, borderRadius: 10, backgroundColor: C.card, color: C.ink, paddingHorizontal: 14, fontFamily: F.bodyMed, fontSize: 17 } as const;
