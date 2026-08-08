import { anthropicProvider } from './anthropicProvider.ts';
import { groqProvider } from './groqProvider.ts';
import type { GenerateJsonParams, GenerateJsonResult, LlmProvider, LlmTask } from './types.ts';

export type { GenerateJsonParams, GenerateJsonResult, LlmMessage, LlmTask } from './types.ts';

/**
 * Aktif sağlayıcı seçimi.
 *
 * Değiştirmek için:
 *   supabase secrets set BROSIS_LLM_PROVIDER=groq
 *   supabase secrets set GROQ_API_KEY=gsk_...
 *
 * Varsayılan Anthropic; Groq test amaçlı. İkisi arasındaki farklar ve neyin
 * riske girdiği README'de "Sağlayıcı değiştirme" başlığı altında.
 */

const providers: Record<string, LlmProvider> = {
  anthropic: anthropicProvider,
  groq: groqProvider,
};

const requested = (Deno.env.get('BROSIS_LLM_PROVIDER') ?? 'anthropic').toLowerCase();

export const provider: LlmProvider = providers[requested] ?? anthropicProvider;

if (!providers[requested]) {
  console.warn(
    `[llm] Bilinmeyen sağlayıcı "${requested}", anthropic'e düşülüyor. Geçerli değerler: ${Object.keys(providers).join(', ')}`,
  );
}

export function generateJson(
  task: LlmTask,
  params: GenerateJsonParams,
): Promise<GenerateJsonResult> {
  return provider.generateJson(task, params);
}

export function activeModel(task: LlmTask): string {
  return `${provider.name}:${provider.modelFor(task)}`;
}
