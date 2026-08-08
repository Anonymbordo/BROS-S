/**
 * Oyun dünyasının mekanları — İSTEMCİ tarafı.
 *
 * ⚠️ `supabase/functions/_shared/game/places.ts` ile aynı id'leri ve aynı
 * `starsRequired` değerlerini taşımak zorunda. Orada modelin ihtiyacı olan
 * anlatı bağlamı var; burada ekranın ihtiyacı olan görsel bilgi. Bölünmelerinin
 * sebebi Deno'nun `src/` altını paketleyememesi.
 *
 * Yeni mekan eklerken iki dosyayı da güncelle.
 */

export type PlaceId = 'home' | 'garden' | 'space' | 'sea' | 'workshop';

export interface PlaceVisual {
  id: PlaceId;
  name: string;
  starsRequired: number;
  /** Harita kartında ve ekran üstünde görünen simge. */
  emoji: string;
  /** Mekanın arka plan geçişi — dünyanın her köşesi farklı hissettirsin diye. */
  gradient: readonly [string, string];
  /** Haritada kartın altında görünen tek satırlık tanıtım. */
  tagline: string;
}

export const placeVisuals: Record<PlaceId, PlaceVisual> = {
  home: {
    id: 'home',
    name: 'Ağaç Ev',
    starsRequired: 0,
    emoji: '🏡',
    gradient: ['#FFF8F0', '#FFE2CC'],
    tagline: 'Sohbet etmek ve dinlenmek için',
  },
  garden: {
    id: 'garden',
    name: 'Bahçe',
    starsRequired: 0,
    emoji: '🌻',
    gradient: ['#F4FBEF', '#D6EFC7'],
    tagline: 'Böcekler, fideler, küçük deneyler',
  },
  space: {
    id: 'space',
    name: 'Uzay Gemisi',
    starsRequired: 3,
    emoji: '🚀',
    gradient: ['#F2F0FF', '#D6D2F5'],
    tagline: 'Gezegenler ve yıldızlar',
  },
  sea: {
    id: 'sea',
    name: 'Deniz Altı',
    starsRequired: 6,
    emoji: '🐠',
    gradient: ['#EFF9FC', '#C6E7F2'],
    tagline: 'Balıklar, mercanlar, batık sandık',
  },
  workshop: {
    id: 'workshop',
    name: 'Atölye',
    starsRequired: 9,
    emoji: '🎨',
    gradient: ['#FFF7EC', '#FFE3B8'],
    tagline: 'Boya, karton, icat',
  },
};

export const placeOrder: PlaceId[] = ['home', 'garden', 'space', 'sea', 'workshop'];

export function isUnlocked(place: PlaceVisual, stars: number): boolean {
  return place.starsRequired <= stars;
}

export function visualFor(id: string): PlaceVisual {
  // Sunucu bilmediğimiz bir mekan gönderirse ekranı boş bırakmak yerine
  // başlangıç mekanına düşüyoruz.
  return placeVisuals[id as PlaceId] ?? placeVisuals.home;
}
