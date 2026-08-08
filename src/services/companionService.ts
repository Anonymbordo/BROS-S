import { supabase } from '@/lib/supabase/client';
import type { ChatRequest, ChatResponse } from '@/types';

/**
 * Karakterin bir sonraki turunu ister.
 *
 * `choiceLabel` verilmezse açılış turu üretilir (çocuk uygulamayı yeni açtı).
 * `goTo` verilirse mekan değişikliği talep edilir — sunucu yıldız kilidini
 * ayrıca doğruluyor, yani istemciye güvenilmiyor.
 *
 * Model çağrısı, sistem promptu ve moderasyon sunucuda — bkz.
 * supabase/functions/chat/index.ts
 */
export async function requestTurn(params: {
  childId: string;
  choiceLabel?: string;
  goTo?: string;
}): Promise<ChatResponse> {
  const body: ChatRequest = { childId: params.childId };
  if (params.choiceLabel) body.message = params.choiceLabel;
  if (params.goTo) body.goTo = params.goTo;

  const { data, error } = await supabase.functions.invoke<ChatResponse>('chat', { body });

  if (error) throw new Error(await describeFunctionError(error));
  if (!data?.turn) throw new Error('Sunucudan beklenen yanıt gelmedi.');

  return data;
}

/**
 * supabase-js hata nesnesi yalnızca "Edge Function returned a non-2xx status
 * code" diyor; asıl sebep yanıt gövdesinde duruyor. Onu çıkarmazsak her sorun
 * aynı anlamsız mesaja dönüşüyor ve teşhis edilemiyor.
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
