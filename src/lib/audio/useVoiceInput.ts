import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import { File } from 'expo-file-system';
import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Mikrofon kaydı.
 *
 * Kaydı base64 olarak döndürür; metne çevirme sunucuda yapılıyor (bkz.
 * supabase/functions/transcribe). Cihaz üstü tanıma daha hızlı olurdu ama
 * Expo Go'da çalışmıyor — development build ve iOS'ta ücretli Apple hesabı
 * gerektiriyordu.
 */

export type VoiceInputState = 'idle' | 'recording' | 'processing' | 'denied';

/** Çocuk konuşmasında bundan uzun kayıt genelde unutulmuş bir parmak demek. */
const MAX_RECORDING_MS = 20_000;

/** Bu süreden kısa kayıtlar kazara dokunma sayılıp yok sayılıyor. */
const MIN_RECORDING_MS = 400;

export interface RecordedAudio {
  base64: string;
  mimeType: string;
}

export function useVoiceInput() {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [state, setState] = useState<VoiceInputState>('idle');

  const startedAt = useRef<number>(0);
  const autoStopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (autoStopTimer.current) clearTimeout(autoStopTimer.current);
    };
  }, []);

  const start = useCallback(
    async (onAutoStop?: () => void) => {
      try {
        const permission = await requestRecordingPermissionsAsync();
        if (!permission.granted) {
          setState('denied');
          return false;
        }

        // Kayıt sırasında sesli okuma sürerse mikrofon karakteri de kaydeder.
        await setAudioModeAsync({
          allowsRecording: true,
          playsInSilentMode: true,
          interruptionMode: 'doNotMix',
          shouldPlayInBackground: false,
          shouldRouteThroughEarpiece: false,
        });

        await recorder.prepareToRecordAsync();
        recorder.record();

        startedAt.current = Date.now();
        setState('recording');

        // Çocuk parmağını çekmeyi unutursa kayıt sonsuza kadar sürmesin.
        autoStopTimer.current = setTimeout(() => onAutoStop?.(), MAX_RECORDING_MS);
        return true;
      } catch (error) {
        console.warn('[voice] Kayıt başlatılamadı:', error);
        setState('idle');
        return false;
      }
    },
    [recorder],
  );

  const stopAndRead = useCallback(async (): Promise<RecordedAudio | null> => {
    if (autoStopTimer.current) {
      clearTimeout(autoStopTimer.current);
      autoStopTimer.current = null;
    }

    if (state !== 'recording') return null;

    const duration = Date.now() - startedAt.current;
    setState('processing');

    try {
      await recorder.stop();
      // Kayıt bittikten sonra ses çıkışını normale döndür, yoksa karakterin
      // sesi kulaklıktan/kısık gelebiliyor.
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
        interruptionMode: 'mixWithOthers',
        shouldPlayInBackground: false,
        shouldRouteThroughEarpiece: false,
      });

      if (duration < MIN_RECORDING_MS) {
        setState('idle');
        return null;
      }

      const uri = recorder.uri;
      if (!uri) {
        setState('idle');
        return null;
      }

      const base64 = await new File(uri).base64();
      setState('idle');
      return { base64, mimeType: 'audio/m4a' };
    } catch (error) {
      console.warn('[voice] Kayıt okunamadı:', error);
      setState('idle');
      return null;
    }
  }, [recorder, state]);

  const reset = useCallback(() => setState('idle'), []);

  return { state, start, stopAndRead, reset };
}
