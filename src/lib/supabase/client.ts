import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

import { env } from '@/config/env';
import type { Database } from './types';

/**
 * Oturum saklama: AsyncStorage kullanıyoruz. SecureStore daha güvenli olurdu
 * ama değer başına ~2KB sınırı var ve Supabase oturum JSON'u (access + refresh
 * token + user) bunu aşabiliyor. MVP sonrası doğru çözüm: oturumu AES ile
 * şifreleyip AsyncStorage'da tutmak, şifreleme anahtarını SecureStore'da
 * saklamak.
 */
export const supabase = createClient<Database>(env.supabaseUrl, env.supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    // React Native'de URL üzerinden oturum dönüşü yok; açık bırakmak
    // her açılışta gereksiz bir URL ayrıştırma denemesine yol açar.
    detectSessionInUrl: false,
  },
});
