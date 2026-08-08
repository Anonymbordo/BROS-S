# lib/claude

Bu klasörde bilerek kod yok — Claude ile ilgili her şey sunucuda.

```
supabase/functions/_shared/prompt/systemPrompt.ts   ← karakter + güvenlik + çıktı biçimi
supabase/functions/_shared/prompt/ageProfiles.ts    ← yaş grubuna göre ton
supabase/functions/_shared/moderation/rules.ts      ← kural tabanlı filtre
supabase/functions/_shared/moderation/classifier.ts ← model tabanlı filtre
supabase/functions/chat/index.ts                    ← akışı birleştiren endpoint
```

İstemci tarafındaki tek dokunuş `src/services/companionService.ts` — o da sadece
Edge Function'a istek atıyor.

Sebebi iki tane:

1. **Anthropic API anahtarı istemciye girmemeli.** Expo'nun `EXPO_PUBLIC_`
   değişkenleri derlenmiş uygulamaya düz metin gömülür ve APK'yı açan herkes
   okuyabilir. Anahtar yalnızca Edge Function'da durur.

2. **Moderasyon atlanamamalı.** Prompt ve filtreler sunucuda olduğu için
   uygulamayı değiştiren biri bile güvenlik katmanını devre dışı bırakamaz.
   `messages` tablosuna yazma yetkisi de istemcide yok (bkz. `supabase/migrations/`
   içindeki RLS politikaları) — mesajları sadece Edge Function yazabilir.

Promptu düzenlemek için `systemPrompt.ts` dosyasını açın; değişiklik
`npx supabase functions deploy chat` ile yayına alınır.
