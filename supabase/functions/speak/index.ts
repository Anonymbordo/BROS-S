import { corsHeaders, errorResponse, json } from '../_shared/http.ts';
import { synthesize, ttsConfigured, type CompanionKind } from '../_shared/llm/tts.ts';
import { clientFor } from '../_shared/supabaseAdmin.ts';

/**
 * POST /functions/v1/speak
 *
 * Karakterin cümlesini sese çevirir.
 *
 * Ayrı bir fonksiyon olmasının sebebi: sohbet turu üretilir üretilmez ekran
 * yazıyı gösterebilsin, ses arkadan gelsin. Tek fonksiyonda birleştirseydik
 * çocuk sesin sentezlenmesini de beklerdi.
 *
 * Anahtar tanımlı değilse 501 dönüyor; istemci bunu görüp sessizce cihazın
 * kendi ses motoruna düşüyor — yani Azure kurulmadan da uygulama çalışıyor.
 */

const MAX_TEXT_LENGTH = 1200;

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return errorResponse('Yalnızca POST destekleniyor.', 405);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return errorResponse('Oturum bulunamadı.', 401);

  const { data: userData, error: userError } = await clientFor(authHeader).auth.getUser();
  if (userError || !userData.user) return errorResponse('Oturum geçersiz.', 401);

  if (!ttsConfigured()) {
    return errorResponse('Ses servisi yapılandırılmamış.', 501);
  }

  let body: { text?: unknown; kind?: unknown; slow?: unknown };
  try {
    body = await req.json();
  } catch {
    return errorResponse('Geçersiz istek gövdesi.', 400);
  }

  const text = typeof body.text === 'string' ? body.text.trim() : '';
  const kind: CompanionKind = body.kind === 'abla' ? 'abla' : 'abi';
  const slow = body.slow === true;

  if (!text) return errorResponse('text gerekli.', 400);

  try {
    const audio = await synthesize({ text: text.slice(0, MAX_TEXT_LENGTH), kind, slow });
    return json(audio);
  } catch (error) {
    console.error('[speak] Sentez başarısız:', error);
    return errorResponse('Ses üretilemedi.', 502, error);
  }
});
