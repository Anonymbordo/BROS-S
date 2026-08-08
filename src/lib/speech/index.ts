import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import * as Speech from 'expo-speech';

import * as ttsService from '@/services/ttsService';
import type { CompanionKind } from '@/types';

/**
 * Karakterin sesi.
 *
 * İki katman var:
 *
 *   1. Bulut sesi (Azure nöral) — asıl yol. Belirgin daha doğal; çocuk için
 *      farkı yaratan şey bu.
 *   2. Cihaz sesi (expo-speech) — yedek. Azure yapılandırılmamışsa, ağ
 *      yoksa ya da sentez başarısızsa devreye giriyor. Robotik ama sessiz
 *      kalmaktan iyi.
 *
 * Çağıran taraf hangisinin çalıştığını bilmiyor; `speak()` her iki durumda da
 * aynı geri çağrıları veriyor.
 */

const LANGUAGE = 'tr-TR';

/** Aynı cümle tekrar dinlenirse yeniden sentezlemeyelim. */
const cache = new Map<string, string>();
const CACHE_LIMIT = 20;

let player: AudioPlayer | null = null;
let deviceVoiceId: string | undefined;
let initialized = false;

export interface VoiceStatus {
  available: boolean;
  /** Bulut sesi mi cihaz sesi mi kullanılıyor — ayar ekranında göstermek için. */
  source: 'cloud' | 'device' | 'none';
}

let status: VoiceStatus = { available: true, source: 'device' };

export interface SpeakOptions {
  kind: CompanionKind;
  /** Küçük çocuklar için biraz yavaş okumak anlaşılırlığı belirgin artırıyor. */
  slow?: boolean;
  onDone?: () => void;
}

/**
 * Cihazdaki en kaliteli Türkçe sesi seçer (yedek yol için).
 *
 * Cihazlarda genelde iki Türkçe ses bulunur: "Default" (sıkıştırılmış,
 * robotik) ve "Enhanced" (indirilmesi gereken, daha doğal).
 */
export async function initSpeech(): Promise<VoiceStatus> {
  if (initialized) return status;
  initialized = true;

  try {
    const voices = await Speech.getAvailableVoicesAsync();
    const turkish = voices.filter((voice) => voice.language?.toLowerCase().startsWith('tr'));
    const enhanced = turkish.find((voice) => voice.quality === Speech.VoiceQuality.Enhanced);
    deviceVoiceId = (enhanced ?? turkish[0])?.identifier;

    status = { available: turkish.length > 0, source: 'device' };
  } catch (error) {
    console.warn('[speech] Ses listesi alınamadı:', error);
    status = { available: true, source: 'device' };
  }

  return status;
}

export function getVoiceStatus(): VoiceStatus {
  return status;
}

export async function speak(text: string, options: SpeakOptions): Promise<void> {
  stopSpeaking();

  const trimmed = text.trim();
  if (!trimmed) {
    options.onDone?.();
    return;
  }

  const cacheKey = `${options.kind}:${options.slow ? 's' : 'n'}:${trimmed}`;

  try {
    let uri = cache.get(cacheKey);

    if (!uri) {
      const audio = await ttsService.synthesize({
        text: trimmed,
        kind: options.kind,
        slow: options.slow ?? false,
      });

      // expo-audio bir dosya ya da URL istiyor; base64'ü önbelleğe yazıyoruz.
      // `create()` çağrısı şart: var olmayan bir dosyaya doğrudan yazmak
      // platformlara göre sessizce başarısız olabiliyor.
      const file = new File(Paths.cache, `speech-${Date.now()}.mp3`);
      file.create({ overwrite: true });
      file.write(audio.audioBase64, { encoding: 'base64' });

      if (!file.exists) {
        throw new Error('Ses dosyası yazılamadı.');
      }
      uri = file.uri;

      rememberInCache(cacheKey, uri);
    }

    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false });

    player = createAudioPlayer({ uri });
    player.addListener('playbackStatusUpdate', (state) => {
      if (state.didJustFinish) {
        options.onDone?.();
        release();
      }
    });
    player.play();

    status = { available: true, source: 'cloud' };
    return;
  } catch (error) {
    // Bulut sesi kurulmamış (501) ya da ulaşılamıyor — sessiz kalmak yerine
    // cihaz sesine düşüyoruz.
    console.warn('[speech] Bulut sesi kullanılamadı, cihaz sesine düşülüyor:', error);
    status = { available: true, source: 'device' };
  }

  Speech.speak(trimmed, {
    language: LANGUAGE,
    voice: deviceVoiceId,
    rate: options.slow ? 0.88 : 0.94,
    pitch: 1.0,
    onDone: options.onDone,
    onStopped: options.onDone,
    onError: options.onDone,
  });
}

export function stopSpeaking(): void {
  Speech.stop();
  release();
}

function release(): void {
  if (!player) return;
  try {
    player.remove();
  } catch {
    // Oynatıcı zaten kapanmışsa önemsiz.
  }
  player = null;
}

function rememberInCache(key: string, uri: string): void {
  cache.set(key, uri);
  if (cache.size <= CACHE_LIMIT) return;

  // En eski kaydı düşür ve dosyasını sil; önbellek klasörü şişmesin.
  const oldestKey = cache.keys().next().value;
  if (!oldestKey) return;

  const oldestUri = cache.get(oldestKey);
  cache.delete(oldestKey);

  if (oldestUri) {
    try {
      new File(oldestUri).delete();
    } catch {
      // Dosya zaten yoksa önemsiz.
    }
  }
}
