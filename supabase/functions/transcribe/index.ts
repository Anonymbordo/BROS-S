import { corsHeaders, errorResponse, json } from '../_shared/http.ts';
import { transcribe } from '../_shared/llm/transcribe.ts';
import { admin, clientFor } from '../_shared/supabaseAdmin.ts';

/**
 * POST /functions/v1/transcribe
 *
 * Çocuğun sesini metne çevirir. Sohbet turu üretmiyor — dönen metni istemci
 * `chat` fonksiyonuna normal bir seçim gibi gönderiyor, böylece moderasyon ve
 * oyun mantığı tek yerde kalıyor.
 *
 * Ses verisi hiçbir yere kaydedilmiyor: tanınan metin `chat` üzerinden
 * `messages` tablosuna düşüyor, ham kayıt bellekte kalıp isteğin sonunda
 * gidiyor. Çocuk sesini saklamak, saklamamaktan çok daha ağır bir sorumluluk.
 */

/** Yaklaşık 20 saniyelik konuşmaya karşılık gelen üst sınır. */
const MAX_AUDIO_BYTES = 4 * 1024 * 1024;

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return errorResponse('Yalnızca POST destekleniyor.', 405);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return errorResponse('Oturum bulunamadı.', 401);
  }

  const { data: userData, error: userError } = await clientFor(authHeader).auth.getUser();
  if (userError || !userData.user) {
    return errorResponse('Oturum geçersiz.', 401);
  }
  const parentId = userData.user.id;

  let body: { childId?: unknown; audioBase64?: unknown; mimeType?: unknown };
  try {
    body = await req.json();
  } catch {
    return errorResponse('Geçersiz istek gövdesi.', 400);
  }

  const childId = typeof body.childId === 'string' ? body.childId : null;
  const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64 : null;
  const mimeType = typeof body.mimeType === 'string' ? body.mimeType : 'audio/m4a';

  if (!childId) return errorResponse('childId gerekli.', 400);
  if (!audioBase64) return errorResponse('audioBase64 gerekli.', 400);

  // Sahiplik kontrolü: mikrofon uç noktası da çocuk profiline bağlı olmalı,
  // yoksa başka bir ebeveynin çocuğu adına istek atılabilir.
  const { data: child, error: childError } = await admin
    .from('children')
    .select('id, parent_id')
    .eq('id', childId)
    .single<{ id: string; parent_id: string }>();

  if (childError || !child) return errorResponse('Çocuk profili bulunamadı.', 404);
  if (child.parent_id !== parentId) return errorResponse('Bu profile erişiminiz yok.', 403);

  let audio: Uint8Array<ArrayBuffer>;
  try {
    const binary = atob(audioBase64);
    audio = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  } catch {
    return errorResponse('Ses verisi çözümlenemedi.', 400);
  }

  if (audio.byteLength > MAX_AUDIO_BYTES) {
    return errorResponse('Kayıt çok uzun. Daha kısa konuşmayı dene.', 413);
  }

  try {
    const text = await transcribe({
      audio,
      fileName: 'speech.m4a',
      mimeType,
    });

    return json({ text });
  } catch (error) {
    console.error('[transcribe] Başarısız:', error);
    return errorResponse('Seni duyamadım, tekrar söyler misin?', 502, error);
  }
});
