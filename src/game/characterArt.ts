import type { ImageSourcePropType } from 'react-native';

import type { CompanionKind, Mood } from '@/types';

/**
 * Karakter görselleri.
 *
 * Görseller gelene kadar bu kayıt boş; `CompanionCharacter` o durumda emoji
 * yedeğine düşüyor, yani uygulama görsel beklemeden çalışıyor.
 *
 * ─── Görseller hazır olduğunda ───────────────────────────────────────────
 * Dosyaları `assets/characters/abi/` ve `assets/characters/abla/` altına
 * koyup aşağıdaki blokların yorumunu kaldırman yeterli. Başka hiçbir yerde
 * değişiklik gerekmiyor.
 *
 * Metro paketleyicisi `require` yolunu derleme anında çözüyor; bu yüzden yol
 * değişken olamaz, her dosya tek tek yazılmak zorunda.
 *
 * Dosya beklentileri: 1024×1024 PNG, şeffaf arka plan, beş ifadede de aynı
 * kamera açısı ve aynı ölçek. Ayrıntı: assets/characters/README.md
 */

/**
 * Beş ruh hali + isteğe bağlı bir "konuşuyor" karesi.
 *
 * `talking` ağzı açık halde, aynı kamera ve ölçekte tek bir render. Karakter
 * konuşurken mevcut ifadeyle bu kare arasında hızlı geçiş yapılıyor; iki
 * kareyle bile konuşma izlenimi ikna edici oluyor. Yoksa yalnızca nefes
 * animasyonu kalıyor, uygulama çalışmaya devam ediyor.
 */
type CharacterArt = Record<Mood, ImageSourcePropType> & {
  talking?: ImageSourcePropType;
};

export const characterArt: Partial<Record<CompanionKind, CharacterArt>> = {
  // abi: {
  //   happy: require('../../assets/characters/abi/happy.png'),
  //   curious: require('../../assets/characters/abi/curious.png'),
  //   excited: require('../../assets/characters/abi/excited.png'),
  //   calm: require('../../assets/characters/abi/calm.png'),
  //   thinking: require('../../assets/characters/abi/thinking.png'),
  //   talking: require('../../assets/characters/abi/talking.png'),
  // },
  // abla: {
  //   happy: require('../../assets/characters/abla/happy.png'),
  //   curious: require('../../assets/characters/abla/curious.png'),
  //   excited: require('../../assets/characters/abla/excited.png'),
  //   calm: require('../../assets/characters/abla/calm.png'),
  //   thinking: require('../../assets/characters/abla/thinking.png'),
  //   talking: require('../../assets/characters/abla/talking.png'),
  // },
};

/** Görsel varsa döndürür, yoksa null — çağıran taraf emoji yedeğine düşer. */
export function artFor(kind: CompanionKind, mood: Mood): ImageSourcePropType | null {
  return characterArt[kind]?.[mood] ?? null;
}

/** Ağzı açık kare. Yoksa null döner ve konuşma animasyonu atlanır. */
export function talkingArtFor(kind: CompanionKind): ImageSourcePropType | null {
  return characterArt[kind]?.talking ?? null;
}

/** Görsel yokken kullanılan yedek yüzler. */
export const moodEmoji: Record<Mood, string> = {
  happy: '😄',
  curious: '🧐',
  excited: '🤩',
  calm: '🙂',
  thinking: '🤔',
};
