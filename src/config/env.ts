/**
 * Uygulama tarafındaki ortam değişkenleri.
 *
 * Expo yalnızca `EXPO_PUBLIC_` önekli değişkenleri paketin içine gömer ve bunu
 * `process.env.X` şeklinde NOKTA notasyonuyla statik olarak yapar — köşeli
 * parantez (`process.env['X']`) çalışmaz, o yüzden aşağıda tek tek yazılıdır.
 *
 * Bu değerler derlenmiş uygulamada düz metin olarak görünür. Gizli anahtarlar
 * (Anthropic API key gibi) buraya değil, Supabase Edge Function secret'larına
 * konur — bkz. supabase/functions/chat/index.ts
 */

function required(value: string | undefined, name: string): string {
  if (!value) {
    throw new Error(
      `Eksik ortam değişkeni: ${name}. .env.example dosyasını .env olarak kopyalayıp doldurun.`,
    );
  }
  return value;
}

export const env = {
  supabaseUrl: required(process.env.EXPO_PUBLIC_SUPABASE_URL, 'EXPO_PUBLIC_SUPABASE_URL'),
  supabaseAnonKey: required(
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    'EXPO_PUBLIC_SUPABASE_ANON_KEY',
  ),
} as const;
