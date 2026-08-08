import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '@/i18n';
import { useVoiceInput } from '@/lib/audio/useVoiceInput';
import { stopSpeaking } from '@/lib/speech';
import * as transcribeService from '@/services/transcribeService';
import { colors, elevation, radius, spacing, typography } from '@/theme';

interface MicButtonProps {
  childId: string;
  disabled?: boolean;
  onTranscript: (text: string) => void;
}

/**
 * Bas-konuş düğmesi.
 *
 * Telsiz mantığı bilinçli: küçük çocuk "ne zaman durmalıyım" sorusuyla
 * uğraşmıyor, parmağını çekince bitiyor. Kazara dokunmalar çok kısa kayıt
 * ürettiği için yok sayılıyor (bkz. useVoiceInput).
 */
export function MicButton({ childId, disabled = false, onTranscript }: MicButtonProps) {
  const { state, start, stopAndRead } = useVoiceInput();
  const [notice, setNotice] = useState<string | null>(null);

  const ring = useRef(new Animated.Value(0)).current;
  const recording = state === 'recording';
  const busy = state === 'processing';

  useEffect(() => {
    if (!recording) {
      ring.stopAnimation();
      Animated.timing(ring, { toValue: 0, duration: 200, useNativeDriver: true }).start();
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(ring, {
          toValue: 1,
          duration: 700,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(ring, {
          toValue: 0,
          duration: 700,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [recording, ring]);

  const finish = useCallback(async () => {
    const audio = await stopAndRead();
    if (!audio) return; // Çok kısa kayıt ya da iptal — sessizce yok sayılıyor.

    try {
      const text = await transcribeService.transcribe({
        childId,
        base64: audio.base64,
        mimeType: audio.mimeType,
      });

      if (!text) {
        setNotice(t('game.didntCatch'));
        return;
      }
      setNotice(null);
      onTranscript(text);
    } catch (error) {
      console.warn('[mic] Ses tanıma başarısız:', error);
      setNotice(t('game.didntCatch'));
    }
  }, [childId, onTranscript, stopAndRead]);

  const begin = useCallback(async () => {
    setNotice(null);
    // Karakter konuşurken kayda başlarsak mikrofon onu da alıyor.
    stopSpeaking();
    const ok = await start(() => void finish());
    if (!ok) setNotice(t('game.micDenied'));
  }, [start, finish]);

  const ringScale = ring.interpolate({ inputRange: [0, 1], outputRange: [1, 1.45] });
  const ringOpacity = ring.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] });

  return (
    <View style={styles.wrapper}>
      <Text style={styles.hint}>
        {recording
          ? t('game.listening')
          : busy
            ? t('game.transcribing')
            : (notice ?? t('game.holdToTalk'))}
      </Text>

      <View style={styles.buttonArea}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.ring,
            { opacity: ringOpacity, transform: [{ scale: ringScale }] },
          ]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('game.holdToTalk')}
          accessibilityState={{ disabled: disabled || busy, busy }}
          disabled={disabled || busy}
          onPressIn={() => void begin()}
          onPressOut={() => void finish()}
          style={[
            styles.button,
            elevation.md,
            recording && styles.buttonRecording,
            (disabled || busy) && styles.buttonDisabled,
          ]}
        >
          <Text style={styles.glyph}>{busy ? '⏳' : '🎤'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center', gap: spacing.sm },
  hint: { ...typography.parent.body, color: colors.textMuted, textAlign: 'center' },
  buttonArea: { alignItems: 'center', justifyContent: 'center' },
  ring: {
    position: 'absolute',
    width: 88,
    height: 88,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  button: {
    width: 88,
    height: 88,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 3,
    borderColor: colors.primaryBorder,
  },
  buttonRecording: { backgroundColor: colors.primary, borderColor: colors.primaryDark },
  buttonDisabled: { opacity: 0.45 },
  glyph: { fontSize: 38, lineHeight: 46 },
});
