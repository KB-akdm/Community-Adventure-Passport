/**
 * useAuth.jsx - auth context. Without Supabase config the app is in "guest" mode (data stays
 * on this device). With Supabase, users can sign in; guest data is uploaded to their account.
 */
import { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import { syncNow, clearUserData } from '../lib/cloud';
import { flushOutbox } from '../lib/sync';
import { useMeta } from './useMeta';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(!supabase);
  const [profile] = useMeta('profile', null);

  useEffect(() => {
    if (!supabase) return undefined;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
      syncNow();
    });
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (s && event !== 'TOKEN_REFRESHED') syncNow();
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const value = useMemo(
    () => ({
      cloudEnabled: Boolean(supabase),
      ready,
      user: session?.user ?? null,
      profile,
      /** @returns {Promise<string|null>} error message or null */
      async signIn(email, password) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        return error?.message ?? null;
      },
      /** @returns {Promise<{error:string|null,needsConfirm:boolean}>} */
      async signUp(email, password, displayName) {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { display_name: displayName } } });
        return { error: error?.message ?? null, needsConfirm: !error && !data.session };
      },
      /** Uploads what is waiting, then removes this person's data from the device. */
      async signOut() {
        await flushOutbox();
        await supabase.auth.signOut();
        await clearUserData();
      },
    }),
    [session, ready, profile],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
