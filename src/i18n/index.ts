import { tr, type Translations } from './locales/tr';

/**
 * Küçük, bağımlılıksız bir i18n katmanı. Şu an tek dil (TR) var; ikinci dil
 * eklenince `translations`'a bir kayıt daha girilir ve `setLocale` çağrılır.
 * Arayüzde metin sabitleri doğrudan yazılmaz, hep `t()` üzerinden geçer.
 */

export type Locale = 'tr';

const translations: Record<Locale, Translations> = { tr };

let currentLocale: Locale = 'tr';

export function setLocale(locale: Locale): void {
  currentLocale = locale;
}

export function getLocale(): Locale {
  return currentLocale;
}

/** `tr` nesnesindeki her yaprağa giden noktalı yolların birleşimi. */
type Leaves<T> = {
  [K in keyof T & string]: T[K] extends string ? K : `${K}.${Leaves<T[K]>}`;
}[keyof T & string];

export type TranslationKey = Leaves<Translations>;

/**
 * Çeviri metnini döndürür. `{{name}}` biçimindeki yer tutucular `params` ile
 * doldurulur. Anahtar bulunamazsa anahtarın kendisi döner — böylece eksik
 * çeviri arayüzde çökme yerine gözle görülür bir iz bırakır.
 */
export function t(key: TranslationKey, params?: Record<string, string | number>): string {
  const value = key
    .split('.')
    .reduce<unknown>((node, part) => (node as Record<string, unknown>)?.[part], translations[currentLocale]);

  if (typeof value !== 'string') {
    if (__DEV__) console.warn(`[i18n] Çeviri bulunamadı: ${key}`);
    return key;
  }

  if (!params) return value;

  return value.replace(/\{\{(\w+)\}\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}
