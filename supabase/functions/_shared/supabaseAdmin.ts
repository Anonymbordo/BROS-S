import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.112.0';

/**
 * İki ayrı istemci:
 *
 * - `admin`: service_role anahtarıyla, RLS'i baypas eder. Mesaj ve uyarı
 *   yazmak için kullanılır — istemcinin bu tablolara yazma izni yok, böylece
 *   moderasyon katmanı atlanamıyor.
 * - `clientFor(authHeader)`: çağıranın kendi JWT'siyle. Sadece "bu istek
 *   gerçekten bu kullanıcıdan mı geliyor" doğrulaması için.
 */

const supabaseUrl = Deno.env.get('SUPABASE_URL');
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const anonKey = Deno.env.get('SUPABASE_ANON_KEY');

if (!supabaseUrl || !serviceRoleKey || !anonKey) {
  throw new Error(
    'SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY / SUPABASE_ANON_KEY eksik. ' +
      'Bunlar Edge Function ortamında otomatik tanımlıdır; yerelde `supabase start` ile çalıştırın.',
  );
}

export const admin: SupabaseClient = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

export function clientFor(authHeader: string): SupabaseClient {
  return createClient(supabaseUrl!, anonKey!, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
