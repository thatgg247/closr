import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { Profile, UserRole } from '../types';
import { getProfile } from '../services/api';

interface AuthCtx {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (
    email: string, password: string, role: UserRole, fullName: string, companyName?: string
  ) => Promise<string | null>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const Ctx = createContext<AuthCtx>(null as unknown as AuthCtx);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = async (s: Session | null) => {
    try {
      if (!s?.user) { setProfile(null); return; }
      setProfile(await getProfile(s.user.id));
    } catch {
      setProfile(null); // never let a profile fetch failure hang the app
    }
  };

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        setSession(data.session);
        await loadProfile(data.session);
      })
      .catch(() => setSession(null))
      .finally(() => setLoading(false));
    const { data: sub } = supabase.auth.onAuthStateChange(async (_e, s) => {
      setSession(s);
      await loadProfile(s);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? error.message : null;
  };

  const signUp = async (
    email: string, password: string, role: UserRole, fullName: string, companyName?: string
  ) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { role, full_name: fullName, company_name: companyName ?? null } },
    });
    return error ? error.message : null;
  };

  const signOut = async () => { await supabase.auth.signOut(); };
  const refreshProfile = async () => loadProfile(session);

  return (
    <Ctx.Provider value={{ session, profile, loading, signIn, signUp, signOut, refreshProfile }}>
      {children}
    </Ctx.Provider>
  );
}
