import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { initSpeech, speak, stopSpeaking } from '@/lib/speech';
import * as companionService from '@/services/companionService';
import type { Choice, CompanionTurn, GameProgress } from '@/types';

import { useChildren } from './ChildContext';

/**
 * Karakterin ve oyunun durumu.
 *
 * Çocuk yazmıyor: her tur modelden gelen bir cümle ve birkaç seçenekten ibaret.
 * İlerleme (yıldız, bulunulan mekan) sunucudan geliyor — istemci yıldız
 * sayısını kendi hesaplamıyor, aksi halde oyun kolayca kandırılabilirdi.
 */
interface CompanionContextValue {
  turn: CompanionTurn | null;
  progress: GameProgress | null;
  /** İlk tur yükleniyor — ekran henüz hiçbir şey gösteremiyor. */
  loading: boolean;
  /** Çocuk bir seçenek seçti, yanıt bekleniyor. */
  thinking: boolean;
  /** Ses motoru şu an konuşuyor. */
  speaking: boolean;
  /** Bu turda yıldız kazanıldı — kutlama gösterildikten sonra temizlenir. */
  celebrating: boolean;
  error: string | null;
  choose: (choice: Choice) => Promise<void>;
  /** Çocuk mikrofona konuştuğunda, tanınan metin buradan giriyor. */
  sendText: (text: string) => Promise<void>;
  travelTo: (placeId: string) => Promise<void>;
  /** Çocuk anlamadıysa aynı cümleyi tekrar okur. */
  replay: () => void;
  retry: () => Promise<void>;
  dismissCelebration: () => void;
}

const CompanionContext = createContext<CompanionContextValue | null>(null);

/** Kutlama rozetinin ekranda kalma süresi. */
const CELEBRATION_MS = 2600;

/**
 * Bir şey ters gittiğinde gösterilen tur.
 *
 * Önceden ekrana "Şu an konuşamıyorum" diye bir hata kartı çıkıyordu. Çocuk
 * için bu, arkadaşının aniden kaybolması demek — üstelik en sık tetiklendiği
 * an, sesini anlayamadığımız an. Karakter bozulmuyor artık; kendi ağzından
 * toparlıyor ve devam edecek bir yol sunuyor.
 */
const RECOVERY_TURN: CompanionTurn = {
  say: 'Pardon, bir an dalmışım. Ne yapmak istersin?',
  mood: 'calm',
  rewardEarned: false,
  choices: [
    { emoji: '🔁', label: 'Tekrar söyle' },
    { emoji: '🧩', label: 'Bilmece sor' },
    { emoji: '📖', label: 'Hikâye anlat' },
  ],
};

export function CompanionProvider({ children }: { children: React.ReactNode }) {
  const { activeChild } = useChildren();

  const [turn, setTurn] = useState<CompanionTurn | null>(null);
  const [progress, setProgress] = useState<GameProgress | null>(null);
  const [loading, setLoading] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Yaşa göre okuma hızı: küçükler için biraz yavaş.
  const slowSpeech = activeChild?.ageGroup === 'age_6_9';

  /**
   * Çocuk hızlıca iki seçeneğe dokunursa geç dönen ilk yanıt ikinciyi ezmesin
   * diye her isteğe sıra numarası veriyoruz.
   */
  const requestSeq = useRef(0);
  const celebrationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // En kaliteli Türkçe sesi bir kez seçip önbelleğe alıyoruz; her konuşmada
  // ses listesini taramak gereksiz gecikme yaratıyordu.
  useEffect(() => {
    void initSpeech();
  }, []);

  const companionKind = activeChild?.companionKind ?? 'abi';

  const applyTurn = useCallback(
    (next: CompanionTurn) => {
      setTurn(next);
      setSpeaking(true);
      void speak(next.say, {
        kind: companionKind,
        slow: slowSpeech,
        onDone: () => setSpeaking(false),
      });
    },
    [slowSpeech, companionKind],
  );

  const fetchTurn = useCallback(
    async (options: { choiceLabel?: string; goTo?: string } = {}) => {
      const child = activeChild;
      if (!child) return;

      const seq = ++requestSeq.current;
      const isFirst = !options.choiceLabel && !options.goTo;

      setError(null);
      if (isFirst) setLoading(true);
      else setThinking(true);

      // Yeni tur gelirken eski cümle okunmaya devam etmesin.
      stopSpeaking();
      setSpeaking(false);

      try {
        const response = await companionService.requestTurn({
          childId: child.id,
          choiceLabel: options.choiceLabel,
          goTo: options.goTo,
        });
        if (seq !== requestSeq.current) return; // Daha yeni bir istek var.

        setProgress(response.progress);
        applyTurn(response.turn);

        if (response.progress.starAwarded) {
          setCelebrating(true);
          if (celebrationTimer.current) clearTimeout(celebrationTimer.current);
          celebrationTimer.current = setTimeout(() => setCelebrating(false), CELEBRATION_MS);
        }
      } catch (err) {
        if (seq !== requestSeq.current) return;
        // Hata kaydı geliştirici içindir; çocuk hata görmüyor, karakterin
        // kendi ağzından toparlamasını görüyor.
        console.warn('[companion] Tur alınamadı:', err);
        setError(err instanceof Error ? err.message : 'Bilinmeyen hata');
        applyTurn(RECOVERY_TURN);
      } finally {
        if (seq === requestSeq.current) {
          setThinking(false);
          setLoading(false);
        }
      }
    },
    [activeChild, applyTurn],
  );

  // Çocuk moduna girildiğinde açılış turunu iste.
  useEffect(() => {
    if (!activeChild) {
      stopSpeaking();
      setTurn(null);
      setProgress(null);
      setError(null);
      return;
    }
    void fetchTurn();

    return () => {
      stopSpeaking();
      if (celebrationTimer.current) clearTimeout(celebrationTimer.current);
    };
    // fetchTurn activeChild'a bağlı; sadece çocuk değişince yeniden çalışmalı.
  }, [activeChild?.id]);

  const choose = useCallback(
    async (choice: Choice) => {
      if (thinking) return;
      await fetchTurn({ choiceLabel: choice.label, goTo: choice.goTo });
    },
    [fetchTurn, thinking],
  );

  const sendText = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (thinking || !trimmed) return;
      await fetchTurn({ choiceLabel: trimmed });
    },
    [fetchTurn, thinking],
  );

  const travelTo = useCallback(
    async (placeId: string) => {
      if (thinking) return;
      await fetchTurn({ goTo: placeId });
    },
    [fetchTurn, thinking],
  );

  const replay = useCallback(() => {
    if (!turn) return;
    setSpeaking(true);
    void speak(turn.say, {
      kind: companionKind,
      slow: slowSpeech,
      onDone: () => setSpeaking(false),
    });
  }, [turn, slowSpeech, companionKind]);

  const retry = useCallback(() => fetchTurn(), [fetchTurn]);
  const dismissCelebration = useCallback(() => setCelebrating(false), []);

  const value = useMemo<CompanionContextValue>(
    () => ({
      turn,
      progress,
      loading,
      thinking,
      speaking,
      celebrating,
      error,
      choose,
      sendText,
      travelTo,
      replay,
      retry,
      dismissCelebration,
    }),
    [
      turn,
      progress,
      loading,
      thinking,
      speaking,
      celebrating,
      error,
      choose,
      sendText,
      travelTo,
      replay,
      retry,
      dismissCelebration,
    ],
  );

  return <CompanionContext.Provider value={value}>{children}</CompanionContext.Provider>;
}

export function useCompanion(): CompanionContextValue {
  const context = useContext(CompanionContext);
  if (!context) throw new Error('useCompanion, CompanionProvider içinde çağrılmalı.');
  return context;
}
