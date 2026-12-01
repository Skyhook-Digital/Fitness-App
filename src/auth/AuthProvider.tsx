import AsyncStorage from '@react-native-async-storage/async-storage';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';

WebBrowser.maybeCompleteAuthSession();

export type Provider = 'apple' | 'google' | 'email' | 'preview';
export type Account = { id: string; email: string | null; name: string | null; provider: Provider };

type Auth = {
  ready: boolean;
  /** False until the Supabase keys are set; sign-in is then simulated on the device. */
  configured: boolean;
  account: Account | null;
  signInApple: () => Promise<void>;
  signInGoogle: () => Promise<void>;
  signUpEmail: (email: string, password: string) => Promise<'signed-in' | 'check-email'>;
  signInEmail: (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
};

const Ctx = createContext<Auth | null>(null);
const PREVIEW_KEY = 'ironlog.previewAccount';

function fromSession(s: Session | null): Account | null {
  if (!s) return null;
  const u = s.user;
  const p = (u.app_metadata?.provider as string | undefined) ?? 'email';
  return {
    id: u.id,
    email: u.email ?? null,
    name: (u.user_metadata?.full_name as string | undefined) ?? (u.user_metadata?.name as string | undefined) ?? null,
    provider: p === 'apple' || p === 'google' ? p : 'email',
  };
}

/** Runs an OAuth sign-in in the system browser and brings the code back to ironlog://auth-callback. */
async function oauth(provider: 'google' | 'apple') {
  if (!supabase) return;
  const redirectTo = Linking.createURL('auth-callback');
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw error;
  const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (res.type !== 'success') throw new Error('cancelled');
  const code = new URL(res.url).searchParams.get('code');
  if (!code) throw new Error('No sign-in code came back.');
  const { error: e2 } = await supabase.auth.exchangeCodeForSession(code);
  if (e2) throw e2;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [account, setAccount] = useState<Account | null>(null);

  useEffect(() => {
    if (!supabase) {
      AsyncStorage.getItem(PREVIEW_KEY).then((v) => {
        setAccount(v ? (JSON.parse(v) as Account) : null);
        setReady(true);
      });
      return;
    }
    supabase.auth.getSession().then(({ data }) => { setAccount(fromSession(data.session)); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setAccount(fromSession(s)));
    return () => data.subscription.unsubscribe();
  }, []);

  const value = useMemo<Auth>(() => {
    const preview = async (email: string | null) => {
      const a: Account = { id: 'preview', email, name: null, provider: 'preview' };
      await AsyncStorage.setItem(PREVIEW_KEY, JSON.stringify(a));
      setAccount(a);
    };
    return {
      ready,
      configured: !!supabase,
      account,
      async signInApple() {
        if (!supabase) return preview('you@privaterelay.appleid.com');
        if (Platform.OS === 'ios') {
          const cred = await AppleAuthentication.signInAsync({
            requestedScopes: [
              AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
              AppleAuthentication.AppleAuthenticationScope.EMAIL,
            ],
          });
          if (!cred.identityToken) throw new Error('Apple did not return a sign-in token.');
          const { error } = await supabase.auth.signInWithIdToken({ provider: 'apple', token: cred.identityToken });
          if (error) throw error;
          // Apple shares the name only on the first sign-in, so keep it.
          const name = [cred.fullName?.givenName, cred.fullName?.familyName].filter(Boolean).join(' ');
          if (name) await supabase.auth.updateUser({ data: { full_name: name } });
          return;
        }
        await oauth('apple');
      },
      async signInGoogle() {
        if (!supabase) return preview('you@gmail.com');
        await oauth('google');
      },
      async signUpEmail(email, password) {
        if (!supabase) { await preview(email); return 'signed-in'; }
        const { data, error } = await supabase.auth.signUp({
          email, password, options: { emailRedirectTo: Linking.createURL('auth-callback') },
        });
        if (error) throw error;
        return data.session ? 'signed-in' : 'check-email';
      },
      async signInEmail(email, password) {
        if (!supabase) return preview(email);
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      },
      async resetPassword(email) {
        if (!supabase) return;
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: Linking.createURL('auth-callback') });
        if (error) throw error;
      },
      async signOut() {
        if (!supabase) { await AsyncStorage.removeItem(PREVIEW_KEY); setAccount(null); return; }
        await supabase.auth.signOut();
      },
      async deleteAccount() {
        if (!supabase) { await AsyncStorage.removeItem(PREVIEW_KEY); setAccount(null); return; }
        // The delete-account edge function removes the user with the service key (supabase/functions).
        const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
        if (error) throw error;
        await supabase.auth.signOut();
      },
    };
  }, [ready, account]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth outside AuthProvider');
  return v;
}

/** Turns an auth error into a sentence for the screen; a cancelled sheet says nothing. */
export function authMessage(e: unknown): string | null {
  const m = e instanceof Error ? e.message : String(e);
  if (/cancel/i.test(m) || (e as { code?: string })?.code === 'ERR_REQUEST_CANCELED') return null;
  if (/invalid login/i.test(m)) return 'That email and password do not match.';
  if (/already registered/i.test(m)) return 'That email already has an account. Sign in instead.';
  if (/password/i.test(m) && /6|short|weak/i.test(m)) return 'Use a password of at least 8 characters.';
  return m;
}
