import Anthropic from 'npm:@anthropic-ai/sdk@0.115.0';

import type {
  GenerateJsonParams,
  GenerateJsonResult,
  LlmProvider,
  LlmTask,
} from './types.ts';

/**
 * Anthropic sağlayıcısı — üretim yolu.
 *
 * Yapılandırılmış çıktı (`output_config.format`) şemaya uyumu API seviyesinde
 * garantiliyor, ayrıca ilk sistem bloğu önbelleğe alınıyor.
 */

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (client) return client;

  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) {
    throw new Error(
      'ANTHROPIC_API_KEY tanımlı değil. Ayarlamak için: supabase secrets set ANTHROPIC_API_KEY=sk-ant-...',
    );
  }
  client = new Anthropic({ apiKey });
  return client;
}

const CHAT_MODEL = Deno.env.get('BROSIS_CHAT_MODEL') ?? 'claude-opus-5';
const MODERATION_MODEL = Deno.env.get('BROSIS_MODERATION_MODEL') ?? 'claude-haiku-4-5';

export const anthropicProvider: LlmProvider = {
  name: 'anthropic',

  modelFor(task: LlmTask): string {
    return task === 'chat' ? CHAT_MODEL : MODERATION_MODEL;
  },

  async generateJson(task, params): Promise<GenerateJsonResult> {
    const system = params.systemBlocks.map((text, index) => ({
      type: 'text' as const,
      text,
      // Yalnızca ilk blok sabit; önbellek kesme noktası oraya konur.
      ...(index === 0 ? { cache_control: { type: 'ephemeral' as const } } : {}),
    }));

    const response = await getClient().messages.create({
      model: this.modelFor(task),
      max_tokens: params.maxTokens,
      system,
      output_config: {
        // Sohbet gecikmeye duyarlı; moderasyon zaten kısa bir sınıflandırma.
        effort: 'low',
        format: { type: 'json_schema', schema: params.schema },
      },
      messages: params.messages,
    });

    if (response.stop_reason === 'refusal') {
      return { data: null, refusal: response.stop_details?.category ?? 'model_refusal' };
    }

    const textBlock = response.content.find((block) => block.type === 'text');
    if (!textBlock || textBlock.type !== 'text') {
      return { data: null, refusal: null };
    }

    return { data: JSON.parse(textBlock.text), refusal: null };
  },
};
