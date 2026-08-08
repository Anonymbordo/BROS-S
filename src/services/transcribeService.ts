import { supabase } from '@/lib/supabase/client';

interface TranscribeResponse {
  text: string;
}

/**
 * Ses kaydını metne çevirir.
 *
 * Ham ses hiçbir yere kaydedilmiyor — sunucu yalnızca tanınan metni geri
 * döndürüyor, kayıt isteğin sonunda gidiyor. Çocuk sesini saklamak,
 * saklamamaktan çok daha ağır bir sorumluluk.
 */
export async function transcribe(params: {
  childId: string;
  base64: string;
  mimeType: string;
}): Promise<string> {
  const { data, error } = await supabase.functions.invoke<TranscribeResponse>('transcribe', {
    body: {
      childId: params.childId,
      audioBase64: params.base64,
      mimeType: params.mimeType,
    },
  });

  if (error) throw new Error(await describeFunctionError(error));
  return (data?.text ?? '').trim();
}

/** `companionService` ile aynı gerekçe: sunucunun gerçek mesajını çıkarmak. */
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
