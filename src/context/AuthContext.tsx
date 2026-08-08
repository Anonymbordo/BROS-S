import type { Session } from '@supabase/supabase-js';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { supabase } from '@/lib/supabase/client';
import * as authService from '@/services/authService';
import type { ParentProfile } from '@/types';

interface AuthContextValue {
  session: Session | null;
  parent: ParentProfile | null;
  /** İlk oturum kontrolü sürerken true — bu sırada splash gösterilir. */
  initializing: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (params: {
    email: string;
    password: string;
    fullName: string;
  }) => Promise<authService.SignUpResult>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [parent, setParent] = useState<ParentProfile | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setInitializing(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  // Oturum değiştikçe ebeveyn profilini tazele.
  useEffect(() => {
    if (!session?.user) {
      setParent(null);
      return;
    }

    let active = true;
    authService
      .fetchParentProfile(session.user.id)
      .then((profile) => {
        if (active) setParent(profile);
      })
      .catch((error) => {
        console.warn('[auth] Ebeveyn profili yüklenemedi:', error);
      });

    return () => {
      active = false;
    };
  }, [session?.user?.id]);

  const signIn = useCallback(async (email: string, password: string) => {
    await authService.signIn(email, password);
  }, []);

  const signUp = useCallback(
    async (params: { email: string; password: string; fullName: string }) => {
      return authService.signUp(params);
    },
    [],
  );

  const signOut = useCallback(async () => {
    await authService.signOut();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ session, parent, initializing, signIn, signUp, signOut }),
    [session, parent, initializing, signIn, signUp, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth, AuthProvider içinde çağrılmalı.');
  return context;
}
