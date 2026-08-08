/**
 * Metinden konuşma.
 *
 * İki sağlayıcı, tek arayüz. `BROSIS_TTS_PROVIDER` ile seçiliyor:
 *
 *   elevenlabs  — VARSAYILAN. Daha doğal ses ve kendi karakter sesini
 *                 oluşturabilme imkânı. Karşılığında daha pahalı, ücretsiz
 *                 katmanı dar.
 *   azure       — alternatif: ayda 500 bin karakter ücretsiz, milyon karakter
 *                 başına ~16 dolar. Kod duruyor, tek secret ile dönülebilir.
 *
 * Not: Viseme (ağız şekli) verisi hiçbirinden REST üzerinden gelmiyor. Azure
 * onu yalnızca Speech SDK'nın WebSocket bağlantısında yayınlıyor. Fonem
 * hassasiyetinde dudak senkronu bu yüzden yok; ağız, ses çalarken doğal bir
 * ritimde oynuyor. Ekranda ~160 pt karakterde aradaki fark görünmüyor.
 */

export type CompanionKind = 'abi' | 'abla';

export interface Synthesized {
  audioBase64: string;
  mimeType: string;
  /** Hangi sağlayıcı ürettiyse — loglama ve A/B karşılaştırması için. */
  provider: string;
}

const provider = (Deno.env.get('BROSIS_TTS_PROVIDER') ?? 'elevenlabs').toLowerCase();

export function ttsConfigured(): boolean {
  if (provider === 'azure') {
    return Boolean(Deno.env.get('AZURE_SPEECH_KEY') && Deno.env.get('AZURE_SPEECH_REGION'));
  }
  return Boolean(Deno.env.get('ELEVENLABS_API_KEY'));
}

export async function synthesize(params: {
  text: string;
  kind: CompanionKind;
  /** Küçük çocuklar için biraz yavaş okumak anlaşılırlığı belirgin artırıyor. */
  slow: boolean;
}): Promise<Synthesized> {
  return provider === 'azure' ? synthesizeAzure(params) : synthesizeEleven(params);
}

// ---------------------------------------------------------------------------
// Azure
// ---------------------------------------------------------------------------

const AZURE_VOICES: Record<CompanionKind, string> = {
  abi: Deno.env.get('BROSIS_TTS_VOICE_ABI') ?? 'tr-TR-AhmetNeural',
  abla: Deno.env.get('BROSIS_TTS_VOICE_ABLA') ?? 'tr-TR-EmelNeural',
};

/** SSML'e gömülecek metni kaçır — tek bir `&` bütün isteği bozuyor. */
function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function synthesizeAzure(params: {
  text: string;
  kind: CompanionKind;
  slow: boolean;
}): Promise<Synthesized> {
  const key = Deno.env.get('AZURE_SPEECH_KEY');
  const region = Deno.env.get('AZURE_SPEECH_REGION');

  if (!key || !region) {
    throw new Error(
      'AZURE_SPEECH_KEY ve AZURE_SPEECH_REGION tanımlı değil. ' +
        'Örnek: supabase secrets set AZURE_SPEECH_KEY=... AZURE_SPEECH_REGION=westeurope',
    );
  }

  const rate = params.slow ? '-12%' : '-4%';

  // `friendly` stili çocuğa yönelik konuşmada belirgin fark yaratıyor; ses
  // desteklemiyorsa Azure sessizce varsayılan stile düşüyor.
  const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="tr-TR">
  <voice name="${AZURE_VOICES[params.kind]}">
    <mstts:express-as style="friendly">
      <prosody rate="${rate}">${escapeXml(params.text)}</prosody>
    </mstts:express-as>
  </voice>
</speak>`;

  const response = await fetch(
    `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`,
    {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': key,
        'Content-Type': 'application/ssml+xml',
        // Mobilde bant genişliği ve gecikme için mp3; konuşmada kalite farkı
        // duyulmuyor.
        'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
        'User-Agent': 'brosis',
      },
      body: ssml,
    },
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Azure TTS başarısız (${response.status}): ${detail.slice(0, 300)}`);
  }

  return {
    audioBase64: toBase64(new Uint8Array(await response.arrayBuffer())),
    mimeType: 'audio/mpeg',
    provider: 'azure',
  };
}

// ---------------------------------------------------------------------------
// ElevenLabs
// ---------------------------------------------------------------------------

/**
 * Varsayılan `eleven_multilingual_v2`: Türkçeyi destekleyen, her planda
 * erişilebilen kararlı model. Bilinçli olarak amiral gemisini varsayılan
 * yapmadım — `eleven_v3` daha iyi duygusal aralık veriyor ama plana göre
 * erişilemeyebiliyor ve erişilemediğinde uygulama sessizce cihaz sesine
 * düşüyor, yani sorun görünmez oluyor.
 *
 * Planının desteklediğini gördüğünde tek secret ile yükselt:
 *   eleven_v3         — diyalog için en iyisi, duygusal aralığı geniş
 *   eleven_flash_v2_5 — ~75 ms gecikme, yarı fiyat, kalite bir tık düşük
 */
const ELEVEN_MODEL = Deno.env.get('BROSIS_ELEVEN_MODEL') ?? 'eleven_multilingual_v2';

async function synthesizeEleven(params: {
  text: string;
  kind: CompanionKind;
  slow: boolean;
}): Promise<Synthesized> {
  const key = Deno.env.get('ELEVENLABS_API_KEY');
  if (!key) {
    throw new Error(
      'ELEVENLABS_API_KEY tanımlı değil: supabase secrets set ELEVENLABS_API_KEY=...',
    );
  }

  // Ses kimliklerini varsayılan vermiyoruz: stok ses kimlikleri değişebiliyor
  // ve yanlış bir kimlikle sessizce başka bir sesle konuşmak, hata vermekten
  // daha kötü. Sesi ElevenLabs kütüphanesinden sen seçiyorsun.
  const voiceId = Deno.env.get(
    params.kind === 'abi' ? 'BROSIS_ELEVEN_VOICE_ABI' : 'BROSIS_ELEVEN_VOICE_ABLA',
  );
  if (!voiceId) {
    throw new Error(
      `${params.kind} için ses kimliği tanımlı değil. ElevenLabs kütüphanesinden bir ses seçip ` +
        'kimliğini yükleyin: supabase secrets set BROSIS_ELEVEN_VOICE_ABI=...',
    );
  }

  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`,
    {
      method: 'POST',
      headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: params.text,
        model_id: ELEVEN_MODEL,
        voice_settings: {
          // Çocuk için tutarlılık, dramatik çeşitlilikten önemli: her turda
          // aynı karakteri duyması gerekiyor.
          stability: params.slow ? 0.6 : 0.5,
          similarity_boost: 0.75,
          style: 0.35,
        },
      }),
    },
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`ElevenLabs TTS başarısız (${response.status}): ${detail.slice(0, 300)}`);
  }

  return {
    audioBase64: toBase64(new Uint8Array(await response.arrayBuffer())),
    mimeType: 'audio/mpeg',
    provider: 'elevenlabs',
  };
}

// ---------------------------------------------------------------------------

/** btoa büyük dizilerde yığın taşırıyor; parça parça çeviriyoruz. */
function toBase64(bytes: Uint8Array): string {
  let binary = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}
