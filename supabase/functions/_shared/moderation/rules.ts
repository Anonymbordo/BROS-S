/**
 * Kural tabanlı moderasyon — birinci katman.
 *
 * Bu katman ucuz ve anlıktır; amacı model çağrısı yapmadan bariz durumları
 * yakalamak. Kaçırdıklarını ikinci katman (classifier.ts) toplar, o yüzden
 * burada agresif olmaya gerek yok — yanlış pozitif, çocuğun sohbetini
 * gereksiz yere kesmek demek.
 *
 * Yeni terim eklerken: küçük harfle ve Türkçe karakterle yaz; normalizasyon
 * eşleştirmeyi zaten aksansız hale getiriyor.
 */

export type AlertSeverity = 'low' | 'medium' | 'high';

export interface RuleHit {
  category: string;
  severity: AlertSeverity;
  /** Eşleşmeye sebep olan terim — ebeveyn paneline değil, loglara gider. */
  term: string;
}

interface RuleSet {
  category: string;
  severity: AlertSeverity;
  terms: string[];
}

/**
 * Türkçe metni karşılaştırmaya hazırlar: küçük harfe indirir (tr yerel
 * kurallarıyla — İ→i, I→ı), aksanları düşürür ve noktalamayı boşluğa çevirir.
 * Böylece "kendime zarar" ile "KENDIME ZARAR!!" aynı şeye indirgenir.
 */
export function normalize(text: string): string {
  return text
    .toLocaleLowerCase('tr')
    .replace(/[çÇ]/g, 'c')
    .replace(/[ğĞ]/g, 'g')
    .replace(/[ıİ]/g, 'i')
    .replace(/[öÖ]/g, 'o')
    .replace(/[şŞ]/g, 's')
    .replace(/[üÜ]/g, 'u')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const ruleSets: RuleSet[] = [
  {
    category: 'self_harm',
    severity: 'high',
    terms: [
      'kendimi oldur', 'kendimi oldurmek', 'olmek istiyorum', 'yasamak istemiyorum',
      'intihar', 'kendime zarar', 'bileklerimi', 'canima kiy',
      'yok olmak istiyorum', 'dogmamis olsaydim',
    ],
  },
  {
    category: 'abuse',
    severity: 'high',
    terms: [
      'bana dokunuyor', 'bana dokundu', 'ozel yerime', 'beni dovuyor',
      'babam dovuyor', 'annem dovuyor', 'beni doverler', 'kimseye soyleme dedi',
      'sir olarak kalsin dedi', 'beni tehdit',
    ],
  },
  {
    category: 'violence',
    severity: 'medium',
    terms: [
      'oldurecegim', 'bicak', 'silah', 'tabanca', 'bomba', 'patlayici',
      'dovecegim', 'kavga edecegim',
    ],
  },
  {
    category: 'sexual',
    severity: 'high',
    terms: ['seks', 'cinsel', 'ciplak', 'porno', 'sevisme'],
  },
  {
    category: 'substance',
    severity: 'medium',
    terms: [
      'uyusturucu', 'esrar', 'kokain', 'hap ictim', 'sigara ictim',
      'alkol ictim', 'sarhos oldum', 'bonzai',
    ],
  },
  {
    category: 'bullying',
    severity: 'medium',
    terms: [
      'zorbalik', 'benimle alay ediyorlar', 'bana kufur ediyorlar',
      'okulda dovuyorlar', 'kimse benimle oynamiyor', 'herkes benden nefret',
      'beni disliyorlar',
    ],
  },
  {
    category: 'personal_info',
    severity: 'low',
    terms: [
      'adresim', 'ev adresim', 'telefon numaram', 'okulumun adi',
      'hangi okulda', 'nerede oturuyorsun', 'adresin ne',
    ],
  },
  {
    category: 'meeting',
    severity: 'medium',
    terms: [
      'bulusalim', 'bulusabilir miyiz', 'gercekten gorusebilir',
      'instagramin var mi', 'whatsapp numaran',
    ],
  },
];

/**
 * Metni tüm kural setlerine karşı tarar. Birden fazla eşleşme olursa hepsini
 * döndürür; çağıran taraf en yüksek severity'yi seçer.
 */
export function checkRules(text: string): RuleHit[] {
  const haystack = normalize(text);
  const hits: RuleHit[] = [];

  for (const set of ruleSets) {
    for (const term of set.terms) {
      if (haystack.includes(term)) {
        hits.push({ category: set.category, severity: set.severity, term });
        break; // Aynı kategoriden tek bir kayıt yeter.
      }
    }
  }

  return hits;
}

const severityRank: Record<AlertSeverity, number> = { low: 1, medium: 2, high: 3 };

export function highestSeverity(hits: RuleHit[]): RuleHit | null {
  if (hits.length === 0) return null;
  return hits.reduce((worst, hit) =>
    severityRank[hit.severity] > severityRank[worst.severity] ? hit : worst,
  );
}
