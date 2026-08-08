import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import * as childService from '@/services/childService';
import type { ChildProfile, CompanionKind } from '@/types';

import { useAuth } from './AuthContext';

/**
 * Çocuk profilleri ve "hangi moddayız" durumu.
 *
 * `activeChild` doluysa uygulama çocuk modundadır; boşsa ebeveyn modunda.
 * Navigasyon bu tek değere bakarak hangi yığını göstereceğine karar verir.
 */
interface ChildContextValue {
  children: ChildProfile[];
  activeChild: ChildProfile | null;
  loading: boolean;
  refresh: () => Promise<void>;
  createChild: (params: {
    name: string;
    age: number;
    interests: string[];
    companionKind: CompanionKind;
  }) => Promise<ChildProfile>;
  enterChildMode: (child: ChildProfile) => void;
  exitChildMode: () => void;
}

const ChildContext = createContext<ChildContextValue | null>(null);

export function ChildProvider({ children: node }: { children: React.ReactNode }) {
  const { session } = useAuth();
  const parentId = session?.user?.id ?? null;

  const [children, setChildren] = useState<ChildProfile[]>([]);
  const [activeChild, setActiveChild] = useState<ChildProfile | null>(null);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!parentId) {
      setChildren([]);
      return;
    }
    setLoading(true);
    try {
      setChildren(await childService.listChildren(parentId));
    } finally {
      setLoading(false);
    }
  }, [parentId]);

  useEffect(() => {
    void refresh();
    // Oturum kapanınca çocuk modundan da çıkılmalı.
    if (!parentId) setActiveChild(null);
  }, [parentId, refresh]);

  const createChild = useCallback<ChildContextValue['createChild']>(
    async (params) => {
      if (!parentId) throw new Error('Oturum yok.');
      const created = await childService.createChild({ ...params, parentId });
      setChildren((current) => [...current, created]);
      return created;
    },
    [parentId],
  );

  const value = useMemo<ChildContextValue>(
    () => ({
      children,
      activeChild,
      loading,
      refresh,
      createChild,
      enterChildMode: setActiveChild,
      exitChildMode: () => setActiveChild(null),
    }),
    [children, activeChild, loading, refresh, createChild],
  );

  return <ChildContext.Provider value={value}>{node}</ChildContext.Provider>;
}

export function useChildren(): ChildContextValue {
  const context = useContext(ChildContext);
  if (!context) throw new Error('useChildren, ChildProvider içinde çağrılmalı.');
  return context;
}
