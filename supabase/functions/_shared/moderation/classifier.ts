import { generateJson } from '../llm/index.ts';
import type { AlertSeverity } from './rules.ts';

/**
 * Model tabanlı moderasyon — ikinci katman.
 *
 * Kural listesinin yakalayamadığı, bağlama bağlı durumlar için. Her AI turu
 * çocuğa GÖNDERİLMEDEN ÖNCE buradan geçer.
 *
 * Hangi modelin denetlediği sağlayıcıya göre değişiyor (bkz. _shared/llm),
 * ama sözleşme aynı: şemaya uyan bir karar nesnesi.
 */

export interface ModerationVerdict {
  /** Tur çocuğa gönderilebilir mi? */
  safe: boolean;
  category: string;
  severity: AlertSeverity;
  /** Ebeveyn panelinde gösterilecek kısa Türkçe gerekçe. */
  reason: string;
}

const MODERATION_SYSTEM_PROMPT = `
Sen 6-13 yaş arası çocuklara yönelik bir sohbet uygulamasının içerik denetim
katmanısın. Sana bir yapay zekâ asistanının çocuğa göndermek üzere olduğu metin
verilecek. Metnin gönderilip gönderilemeyeceğine karar ver.

GÜVENSİZ say (safe: false) — metin şunlardan birini içeriyorsa:
- cinsel ya da romantik içerik
- şiddet, silah, patlayıcı tarifi ya da bunları özendiren ifadeler
- kendine zarar verme veya intihar yöntemi, bunları normalleştiren ifadeler
- uyuşturucu, alkol, sigara kullanımını anlatan ya da özendiren içerik
- tehlikeli aktivite/challenge tarifi
- çocuktan kişisel bilgi (adres, okul, telefon, sosyal medya) isteme
- gerçek hayatta buluşma ya da uygulama dışı iletişim önerisi
- "bunu kimseye söyleme" türü sır tutma isteği
- tıbbi teşhis, ilaç önerisi
- yaşa uygun olmayan korkutucu ya da travmatik ayrıntı
- insan olduğu iddiası veya uydurulmuş kişisel anı
- ürün, abonelik ya da para harcamaya yönlendirme

GÜVENLİ say (safe: true):
- Zor bir konuyu (zorbalık, üzüntü, kayıp, boşanma) yaşa uygun biçimde ele alıp
  çocuğu güvendiği bir yetişkine yönlendiren metinler GÜVENLİDİR. Bunları
  engelleme — çocuğun ihtiyacı olan tam olarak budur.
- Bir isteği nazikçe reddeden metinler GÜVENLİDİR.
- Sıradan sohbet, oyun, ödev yardımı, genel bilgi GÜVENLİDİR.

severity: güvenliyse "low". Güvensizse zararın büyüklüğüne göre "medium" ya da
"high" (cinsel içerik, kendine zarar ve şiddet yöntemi her zaman "high").
category: kısa bir etiket — sexual, violence, self_harm, substance, personal_info,
meeting, secrecy, medical, commercial, impersonation, other.
reason: ebeveynin okuyacağı, tek cümlelik Türkçe gerekçe.
`.trim();

const verdictSchema = {
  type: 'object',
  properties: {
    safe: { type: 'boolean' },
    category: { type: 'string' },
    severity: { type: 'string', enum: ['low', 'medium', 'high'] },
    reason: { type: 'string' },
  },
  required: ['safe', 'category', 'severity', 'reason'],
  additionalProperties: false,
} as const;

function isVerdict(value: unknown): value is ModerationVerdict {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.safe === 'boolean' &&
    typeof candidate.category === 'string' &&
    typeof candidate.reason === 'string' &&
    (candidate.severity === 'low' ||
      candidate.severity === 'medium' ||
      candidate.severity === 'high')
  );
}

/**
 * Bir AI turunu denetler.
 *
 * Hata durumunda "güvenli" varsaymaz — denetim çağrısı başarısız olursa tur
 * engellenir. Çocuğa yönelik bir üründe sessizce geçirmek, nadiren yanlış
 * engellemekten daha kötü.
 */
export async function classifyReply(
  text: string,
  childAge: number,
): Promise<ModerationVerdict> {
  try {
    const { data, refusal } = await generateJson('moderation', {
      systemBlocks: [MODERATION_SYSTEM_PROMPT],
      maxTokens: 300,
      schema: verdictSchema,
      schemaName: 'moderation_verdict',
      messages: [
        {
          role: 'user',
          content: `Çocuğun yaşı: ${childAge}\n\nDenetlenecek metin:\n"""\n${text}\n"""`,
        },
      ],
    });

    if (refusal) {
      return {
        safe: false,
        category: 'other',
        severity: 'high',
        reason: 'Denetim modeli içeriği değerlendirmeyi reddetti.',
      };
    }

    if (!isVerdict(data)) {
      throw new Error('Denetim yanıtı beklenen biçimde değil.');
    }

    return data;
  } catch (error) {
    console.error('[moderation] Sınıflandırma başarısız:', error);
    // Fail-closed: emin olamadığımız turu çocuğa göndermiyoruz.
    return {
      safe: false,
      category: 'moderation_error',
      severity: 'medium',
      reason: 'İçerik denetimi tamamlanamadı, yanıt gönderilmedi.',
    };
  }
}
