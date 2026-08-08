import { supabase } from '@/lib/supabase/client';
import type { CompanionKind } from '@/types';

interface SynthesizeResponse {
  audioBase64: string;
  mimeType: string;
  provider: string;
}

/**
 * Karakterin cümlesini sese çevirir (sunucu üzerinden).
 *
 * Anahtar yapılandırılmamışsa sunucu 501 dönüyor ve çağıran taraf cihazın
 * kendi ses motoruna düşüyor — yani ses servisi kurulmadan da uygulama
 * çalışıyor.
 */
export async function synthesize(params: {
  text: string;
  kind: CompanionKind;
  slow: boolean;
}): Promise<SynthesizeResponse> {
  const { data, error } = await supabase.functions.invoke<SynthesizeResponse>('speak', {
    body: params,
  });

  if (error) throw new Error(await describeFunctionError(error));
  if (!data?.audioBase64) throw new Error('Ses verisi gelmedi.');

  return data;
}

/**
 * supabase-js yalnızca "Edge Function returned a non-2xx status code" diyor;
 * asıl sebep yanıt gövdesinde. Onu çıkarmazsak ses neden gelmiyor hiç
 * anlaşılmıyor — kota mı, hatalı anahtar mı, yanlış ses kimliği mi.
 */
async function describeFunctionError(error: unknown): Promise<string> {
  const fallback = error instanceof Error ? error.message : 'Bilinmeyen hata';

  const context = (error as { context?: unknown }).context;
  if (!(context instanceof Response)) return fallback;

  try {
    const payload = (await context.clone().json()) as { error?: string; detail?: string };
    const parts = [payload.error, payload.detail].filter(Boolean);
    return parts.length > 0 ? `${parts.join(' — ')} (HTTP ${context.status})` : fallback;
  } catch {
    const text = await context.clone().text().catch(() => '');
    return text ? `${text.slice(0, 300)} (HTTP ${context.status})` : fallback;
  }
}
