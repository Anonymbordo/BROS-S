import type {
  GenerateJsonParams,
  GenerateJsonResult,
  LlmProvider,
  LlmTask,
} from './types.ts';

/**
 * Groq sağlayıcısı — test yolu.
 *
 * Groq OpenAI uyumlu bir uç nokta sunuyor, o yüzden SDK yerine doğrudan fetch
 * kullanıyoruz; Deno tarafında bir bağımlılık daha eklemeye değmez.
 *
 * ⚠️ Şema garantisi her modelde yok. Groq'ta katı mod (`strict: true`) yalnızca
 * gpt-oss ailesinde çalışıyor; diğer modeller "geçerli JSON üret" moduyla
 * yetiniyor ve şemaya uymama ihtimali kalıyor. Aşağıdaki liste bu yüzden var.
 */

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';

/** Katı şema kısıtlamasını (constrained decoding) destekleyen modeller. */
const STRICT_SCHEMA_MODELS = new Set([
  'openai/gpt-oss-120b',
  'openai/gpt-oss-20b',
]);

const CHAT_MODEL = Deno.env.get('BROSIS_GROQ_CHAT_MODEL') ?? 'openai/gpt-oss-120b';
const MODERATION_MODEL = Deno.env.get('BROSIS_GROQ_MODERATION_MODEL') ?? 'openai/gpt-oss-20b';

function getApiKey(): string {
  const apiKey = Deno.env.get('GROQ_API_KEY');
  if (!apiKey) {
    throw new Error(
      'GROQ_API_KEY tanımlı değil. Ayarlamak için: supabase secrets set GROQ_API_KEY=gsk_...',
    );
  }
  return apiKey;
}

/**
 * gpt-oss ailesi akıl yürüten modeller: ürettikleri düşünme tokenları da
 * `max_completion_tokens` bütçesinden düşüyor. Sohbet için ayırdığımız 400-600
 * token bütçesi tamamen düşünmeye gidip geriye JSON kalmıyordu; bu yüzden bu
 * modellerde bütçeyi genişletip düşünme derinliğini düşürüyoruz.
 */
function isReasoningModel(model: string): boolean {
  return model.startsWith('openai/gpt-oss');
}

interface GroqResponse {
  choices?: Array<{
    message?: { content?: string | null };
    finish_reason?: string;
  }>;
  usage?: { completion_tokens?: number };
  error?: { message?: string };
}

export const groqProvider: LlmProvider = {
  name: 'groq',

  modelFor(task: LlmTask): string {
    return task === 'chat' ? CHAT_MODEL : MODERATION_MODEL;
  },

  async generateJson(task, params): Promise<GenerateJsonResult> {
    const model = this.modelFor(task);
    const strict = STRICT_SCHEMA_MODELS.has(model);

    // Anthropic ayrı sistem blokları alabiliyor; OpenAI uyumlu API tek bir
    // sistem mesajı istiyor.
    let system = params.systemBlocks.join('\n\n');

    // Katı mod yoksa şemayı modele metin olarak da anlatmak zorundayız —
    // yoksa "geçerli JSON" üretir ama alanlar tutmaz.
    if (!strict) {
      system += `\n\n# ÇIKTI ŞEMASI\n\nYanıtını YALNIZCA aşağıdaki JSON şemasına uyan tek bir JSON nesnesi olarak ver. Şema dışında hiçbir alan ekleme, hiçbir açıklama yazma.\n\n${JSON.stringify(params.schema, null, 2)}`;
    }

    const reasoning = isReasoningModel(model);
    // Düşünme tokenları bütçeden yediği için pay bırakmak gerekiyor, ama bu
    // pay Groq'un dakikalık token limitine de sayılıyor: 5 kat verince tek
    // istek ücretsiz katmanın tamamını yiyordu. `reasoning_effort: low` ile
    // 2.5 kat yeterli oluyor.
    const tokenBudget = reasoning ? Math.max(Math.round(params.maxTokens * 2.5), 1400) : params.maxTokens;

    const response = await fetch(GROQ_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${getApiKey()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        max_completion_tokens: tokenBudget,
        messages: [{ role: 'system', content: system }, ...params.messages],
        response_format: strict
          ? {
              type: 'json_schema',
              json_schema: { name: params.schemaName, strict: true, schema: params.schema },
            }
          : { type: 'json_object' },
        ...(reasoning
          ? {
              // Sohbet turu derin akıl yürütme istemiyor; düşük tutmak hem
              // gecikmeyi hem token tüketimini belirgin düşürüyor.
              reasoning_effort: 'low',
              // Düşünme metnini yanıtta istemiyoruz, sadece JSON lazım.
              include_reasoning: false,
            }
          : {}),
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`Groq isteği başarısız (${response.status}): ${detail.slice(0, 300)}`);
    }

    const payload = (await response.json()) as GroqResponse;
    if (payload.error) {
      throw new Error(`Groq hatası: ${payload.error.message ?? 'bilinmiyor'}`);
    }

    const choice = payload.choices?.[0];
    const content = choice?.message?.content;

    if (!content) {
      // En sık sebep: bütçe düşünmeye gitti, içeriğe sıra gelmedi. Sessizce
      // null dönmek bunu teşhis edilemez hale getiriyordu.
      throw new Error(
        `Groq boş içerik döndürdü (model: ${model}, finish_reason: ${
          choice?.finish_reason ?? 'bilinmiyor'
        }, üretilen token: ${payload.usage?.completion_tokens ?? '?'}, bütçe: ${tokenBudget}).`,
      );
    }

    try {
      return { data: JSON.parse(content), refusal: null };
    } catch {
      // Katı mod kapalıyken model bazen JSON'un etrafına metin sarabiliyor.
      const start = content.indexOf('{');
      const end = content.lastIndexOf('}');
      if (start !== -1 && end > start) {
        try {
          return { data: JSON.parse(content.slice(start, end + 1)), refusal: null };
        } catch {
          // aşağıdaki null'a düşer
        }
      }
      console.error('[groq] Yanıt JSON olarak ayrıştırılamadı:', content.slice(0, 300));
      return { data: null, refusal: null };
    }
  },
};
