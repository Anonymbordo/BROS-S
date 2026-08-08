import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';

import { artFor, moodEmoji, talkingArtFor } from '@/game/characterArt';
import { colors, elevation, moodHalo, radius } from '@/theme';
import type { CompanionKind, Mood } from '@/types';

/**
 * Karakterin görsel karşılığı.
 *
 * Görsel varlıklar `src/game/characterArt.ts` üzerinden geliyor. Henüz
 * yoksa emoji yedeğine düşüyor — böylece oyun döngüsü çizim beklemeden
 * test edilebiliyor ve varlıklar geldiğinde bu dosya değişmiyor.
 */

interface CompanionCharacterProps {
  kind: CompanionKind;
  mood: Mood;
  /** Konuşurken nabız — çocuk sesin karakterden geldiğini böyle anlıyor. */
  speaking: boolean;
  /** Yanıt beklenirken düşünme hali. */
  thinking: boolean;
  size?: number;
}

const DEFAULT_SIZE = 180;

export function CompanionCharacter({
  kind,
  mood,
  speaking,
  thinking,
  size = DEFAULT_SIZE,
}: CompanionCharacterProps) {
  // Yanıt beklenirken ruh hali ne olursa olsun "düşünüyor" gösteriyoruz.
  const activeMood: Mood = thinking ? 'thinking' : mood;
  const moodArt = artFor(kind, activeMood);
  const talkingArt = talkingArtFor(kind);

  // Konuşurken ifade karesi ile ağzı açık kare arasında gidip geliyoruz.
  // İki kare, gerçek dudak senkronu değil — ama çocuk için "konuşuyor"
  // izlenimini fazlasıyla veriyor ve hiçbir ek bağımlılık gerektirmiyor.
  const [mouthOpen, setMouthOpen] = useState(false);

  useEffect(() => {
    if (!speaking || !talkingArt) {
      setMouthOpen(false);
      return;
    }
    const timer = setInterval(() => setMouthOpen((open) => !open), 160);
    return () => clearInterval(timer);
  }, [speaking, talkingArt]);

  const artwork = mouthOpen && talkingArt ? talkingArt : moodArt;

  const breath = useRef(new Animated.Value(0)).current;
  const halo = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;

  // Gövde: her zaman nefes alır, konuşurken hızlanır.
  useEffect(() => {
    const duration = speaking ? 380 : thinking ? 1100 : 2000;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, {
          toValue: 1,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(breath, {
          toValue: 0,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [speaking, thinking, breath]);

  // Hale: yalnızca konuşurken genişleyip daralır, sesi görünür kılar.
  useEffect(() => {
    if (!speaking) {
      halo.stopAnimation();
      Animated.timing(halo, { toValue: 0, duration: 240, useNativeDriver: true }).start();
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(halo, {
          toValue: 1,
          duration: 620,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(halo, {
          toValue: 0,
          duration: 620,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [speaking, halo]);

  // İfade değişince sert geçiş yerine kısa bir yumuşama.
  useEffect(() => {
    fade.setValue(0.55);
    Animated.timing(fade, {
      toValue: 1,
      duration: 260,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [activeMood, fade]);

  const bodyScale = breath.interpolate({
    inputRange: [0, 1],
    outputRange: [1, speaking ? 1.045 : 1.018],
  });
  const haloScale = halo.interpolate({ inputRange: [0, 1], outputRange: [1, 1.22] });
  const haloOpacity = halo.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.75] });

  const bodySize = size;
  const haloSize = size * 1.12;

  return (
    <View style={[styles.wrapper, { width: haloSize * 1.25, height: haloSize * 1.25 }]}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.halo,
          {
            width: haloSize,
            height: haloSize,
            borderRadius: haloSize / 2,
            backgroundColor: moodHalo[activeMood],
            opacity: haloOpacity,
            transform: [{ scale: haloScale }],
          },
        ]}
      />

      <Animated.View
        style={[
          styles.body,
          elevation.md,
          {
            width: bodySize,
            height: bodySize,
            borderRadius: bodySize / 2,
            transform: [{ scale: bodyScale }],
            opacity: fade,
          },
        ]}
      >
        {artwork ? (
          <Image
            source={artwork}
            style={{ width: bodySize * 0.92, height: bodySize * 0.92 }}
            resizeMode="contain"
            accessibilityLabel={`Karakter, ${activeMood} halinde`}
          />
        ) : (
          <Text
            style={[styles.face, { fontSize: bodySize * 0.48, lineHeight: bodySize * 0.58 }]}
            accessibilityLabel={`Karakter, ${activeMood} halinde`}
          >
            {moodEmoji[activeMood]}
          </Text>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute' },
  body: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 4,
    borderColor: colors.surface,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  face: { textAlign: 'center' },
});
