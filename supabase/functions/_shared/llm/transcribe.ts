/**
 * Ses tanıma (Whisper).
 *
 * Sohbet sağlayıcısından bağımsız olarak her zaman Groq kullanıyor: Anthropic
 * ses tanıma sunmuyor, dolayısıyla burada seçim yok. `BROSIS_LLM_PROVIDER`
 * anthropic olsa bile mikrofon için GROQ_API_KEY gerekiyor.
 */

const GROQ_TRANSCRIBE_ENDPOINT = 'https://api.groq.com/openai/v1/audio/transcriptions';

const MODEL = Deno.env.get('BROSIS_TRANSCRIBE_MODEL') ?? 'whisper-large-v3-turbo';

interface TranscriptionResponse {
  text?: string;
  error?: { message?: string };
}

export function transcriptionConfigured(): boolean {
  return Boolean(Deno.env.get('GROQ_API_KEY'));
}

export async function transcribe(params: {
  // Uint8Array<ArrayBuffer> olarak daraltılıyor: geniş `Uint8Array` tipi
  // SharedArrayBuffer ihtimalini de taşıyor ve Blob onu kabul etmiyor.
  audio: Uint8Array<ArrayBuffer>;
  fileName: string;
  mimeType: string;
}): Promise<string> {
  const apiKey = Deno.env.get('GROQ_API_KEY');
  if (!apiKey) {
    throw new Error(
      'GROQ_API_KEY tanımlı değil. Ses tanıma için gerekli: supabase secrets set GROQ_API_KEY=gsk_...',
    );
  }

  const form = new FormData();
  form.append('file', new Blob([params.audio], { type: params.mimeType }), params.fileName);
  form.append('model', MODEL);
  // Dili sabitlemek doğruluğu belirgin artırıyor; çocuk konuşmasında otomatik
  // dil tespiti sık yanılıyor ve İngilizceye kayabiliyor.
  form.append('language', 'tr');
  form.append('response_format', 'json');
  // Whisper sessizlikte ya da anlamsız seste halüsinasyon üretebiliyor;
  // bağlam vermek bunu azaltıyor.
  form.append('prompt', 'Bir çocuğun sohbet arkadaşına söylediği kısa cümle.');

  const response = await fetch(GROQ_TRANSCRIBE_ENDPOINT, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Ses tanıma başarısız (${response.status}): ${detail.slice(0, 300)}`);
  }

  const payload = (await response.json()) as TranscriptionResponse;
  if (payload.error) {
    throw new Error(`Ses tanıma hatası: ${payload.error.message ?? 'bilinmiyor'}`);
  }

  return (payload.text ?? '').trim();
}
