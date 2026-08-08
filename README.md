# Brosis

**6-13 yaş çocuklar için Türkçe konuşan, "büyük kardeş" dinamiğinde AI oyun arkadaşı.**

Çocuk yazmıyor, çoğu zaman okuyamıyor da. Karakter sesli konuşuyor, çocuk büyük
butonlara dokunarak ya da mikrofona konuşarak cevap veriyor. Her yanıt çocuğa
ulaşmadan önce iki katmanlı bir güvenlik denetiminden geçiyor ve ebeveyn ayrı
bir panelden neler olduğunu görebiliyor.

> **English summary** — Brosis is a Turkish-language AI companion for children
> aged 6-13, built with Expo (React Native) and Supabase. The child never types:
> the character speaks aloud and the child answers by tapping large choice
> buttons or talking into the microphone. Every model response passes a
> two-layer safety check before reaching the child, and parents get a separate
> dashboard with conversation summaries and safety alerts.

---

## Neden bu şekilde tasarlandı

Üç karar ürünün geri kalanını belirliyor.

**1. Çocuk okumuyor, dinliyor.**
Bu bir erişilebilirlik ayrıntısı değil, mimarinin temeli. Model serbest metin
üretmiyor; sesli okunacak bir cümle, dokunulacak 2-4 seçenek ve karakterin ruh
hali üretiyor — hepsi yapılandırılmış çıktıyla şema garantisi altında. İçerik de
buna göre kısıtlı: çocuğun aklında tutması gereken bilgi sayısı en fazla iki,
çünkü her şey bir kez duyuluyor.

**2. Model anahtarı istemciye girmiyor.**
Expo'nun `EXPO_PUBLIC_` değişkenleri derlenmiş uygulamaya düz metin gömülüyor ve
APK'yı açan herkes okuyabiliyor. Bu yüzden model çağrısı, sistem promptu ve
moderasyonun tamamı Supabase Edge Function'larda.

**3. Mesajları yalnızca sunucu yazıyor.**
`messages` tablosunda istemci için insert politikası yok. Uygulamayı değiştiren
biri bile moderasyon katmanını atlayıp doğrudan mesaj uyduramıyor.

---

## Mimari

```
Mobil uygulama (Expo)                 Supabase
─────────────────────                 ─────────────────────────────────
  Ebeveyn arayüzü   ──── auth ─────▶  Auth + Postgres (RLS)
  Çocuk arayüzü     ──── POST ─────▶  Edge Functions
                                        │
                                        ├─ chat        sohbet turu üretir
                                        │   ├─▶ LLM (Anthropic | Groq)
                                        │   ├─▶ kural tabanlı filtre
                                        │   └─▶ LLM moderasyon denetimi
                                        │
                                        ├─ speak       metni sese çevirir
                                        │   └─▶ TTS (ElevenLabs | Azure)
                                        │
                                        └─ transcribe  sesi metne çevirir
                                            └─▶ Groq Whisper
```

Her sağlayıcı bir ortam değişkeniyle değiştirilebiliyor; kodda sabit model
kimliği yok.

---

## Güvenlik katmanı

Her AI turu çocuğa gitmeden önce üç kontrolden geçiyor:

| Katman | Ne yapıyor | Neden |
|---|---|---|
| Gelen mesaj taraması | Çocuğun söylediğini kural listesine karşı tarar | Kendine zarar, istismar, zorbalık sinyallerini yakalayıp ebeveyne uyarı açar |
| Kural tabanlı yanıt filtresi | Üretilen turu terim listesine karşı tarar | Ucuz ve anlık; bariz durumları model çağrısı yapmadan yakalar |
| Model tabanlı denetim | İkinci bir model turu değerlendirir | Bağlama bağlı, kural listesinin göremeyeceği durumlar |

Denetim hem sesli okunacak cümleyi hem seçenek etiketlerini kapsıyor — zararlı
içerik bir seçeneğin içine de gizlenebilir.

**Fail-closed.** Denetim çağrısı hata verirse yanıt engellenir. Çocuğa yönelik
bir üründe emin olunmayan içeriği geçirmek, nadiren yanlış engellemekten daha
kötü bir hata.

Engellenen tur yerine sabit güvenli bir metin gider, mesaj `was_moderated`
işaretlenir ve `safety_alerts` tablosuna kayıt düşer.

---

## Oyun döngüsü

Model her turda şu yapıyı üretiyor:

| Alan | İşlevi |
|---|---|
| `say` | Sesli okunan cümle. Emoji ve markdown yasak, rakam yerine yazı — ses motoru için |
| `choices` | 2-4 seçenek; emoji + kısa etiket, isteğe bağlı mekan hedefi |
| `mood` | Karakterin yüz ifadesi (5 hal) |
| `rewardEarned` | Çocuk bir şey başardı mı |

**Mekanlar.** Ağaç Ev ve Bahçe baştan açık; Uzay Gemisi 3, Deniz Altı 6, Atölye
9 yıldızda açılıyor. Her mekan modele farklı bir anlatı bağlamı veriyor.

**Yıldızlar.** Ödülü model değil sunucu veriyor: model "başardı" sinyali
gönderiyor, sunucu son yıldızdan bu yana en az üç tur geçtiyse onaylıyor. Aksi
halde art arda dağıtılan ödül değersizleşiyor — çocuklar bunu yetişkinlerden
hızlı fark ediyor.

**Yaşa göre içerik.** 6-9 yaş aynı anda tek bir zihinsel işlem yürütebiliyor;
çok adımlı mantık ve kelime oyunu bilmeceleri bu yaşta çalışmıyor. 10-13 yaşta
ise sesteş bilmeceler ve ahlaki ikilemler tam yerinde. Bu ayrım sistem promptuna
yazılı.

---

## Teknoloji

| Katman | Seçim |
|---|---|
| Uygulama | Expo SDK 54, React Native 0.81, TypeScript |
| Navigasyon | React Navigation 7 |
| Durum yönetimi | Context API |
| Arka uç | Supabase (Auth, Postgres + RLS, Edge Functions / Deno) |
| Sohbet modeli | Anthropic Claude (varsayılan) veya Groq |
| Ses tanıma | Groq Whisper |
| Metinden konuşma | ElevenLabs (varsayılan) veya Azure Speech; ikisi de yoksa cihaz sesi |

---

## Kurulum

Ayrıntılı, adım adım anlatım: **[SETUP.md](SETUP.md)**

```bash
npm install
npx supabase link --project-ref <PROJE_REF>
npx supabase db push
cp .env.example .env          # Supabase URL + anon anahtarını doldur
npx supabase functions deploy chat
npx supabase functions deploy speak
npx supabase functions deploy transcribe
npm start
```

Sunucu tarafı anahtarları `.env` dosyasında durmuyor, Supabase secret olarak
yükleniyor:

```bash
npx supabase secrets set ANTHROPIC_API_KEY=...
npx supabase secrets set ELEVENLABS_API_KEY=...
npx supabase secrets set GROQ_API_KEY=...
```

Tam liste ve varsayılanlar için [.env.example](.env.example).

---

## Sağlayıcı değiştirme

```bash
npx supabase secrets set BROSIS_LLM_PROVIDER=groq      # anthropic | groq
npx supabase secrets set BROSIS_TTS_PROVIDER=azure     # elevenlabs | azure
```

Dikkat edilecekler:

- **Groq'ta şema garantisi** yalnızca `openai/gpt-oss-*` ailesinde var. Başka
  bir modele geçilirse çıktı biçimi bozulabilir; kod o durumda şemayı sistem
  promptuna metin olarak ekleyip JSON'u toparlamayı deniyor.
- **Groq'ta reddetme sinyali yok.** Anthropic `stop_reason: refusal` ile
  "üretmeyi reddediyorum" diyebiliyor ve bunu ebeveyn uyarısına çeviriyoruz.
  Groq'ta güvenlik tamamen kendi moderasyon katmanımıza kalıyor.
- **Prompt önbelleği** yalnızca Anthropic'te var; Groq'ta sabit sistem promptu
  her turda yeniden işleniyor.

---

## Proje yapısı

```
src/
  components/
    common/          Button, Input, Screen
    game/            CompanionCharacter, ChoiceButton, MicButton, StarCounter
  config/env.ts      EXPO_PUBLIC_ değişkenlerinin tek giriş noktası
  context/           AuthContext, ChildContext, CompanionContext
  game/              places.ts (mekan görselleri), characterArt.ts
  i18n/              t() + locales/tr.ts
  lib/
    audio/           mikrofon kaydı
    speech/          sesli okuma (bulut + cihaz yedeği)
    supabase/        istemci + Database tipleri
  navigation/        Root / Auth / Parent / Child yığınları
  screens/
    auth/            Welcome, SignIn, SignUp
    parent/          Dashboard, ChildProfileForm, Alerts, Summaries
    child/           Companion, Map
  services/          veri erişim katmanı
  theme/             tasarım belirteçleri + font yükleme
  types/             paylaşılan tipler

assets/characters/   karakter görselleri (bkz. oradaki README ve DESIGN.md)

supabase/
  migrations/        tablolar, enum'lar, RLS politikaları
  functions/
    _shared/
      prompt/        systemPrompt.ts — karakter, güvenlik kuralları, çıktı biçimi
                     ageProfiles.ts  — yaş grubuna göre ton
      game/          places.ts       — mekanların anlatı bağlamı
      moderation/    rules.ts, classifier.ts
      llm/           sağlayıcı katmanı (sohbet, ses tanıma, TTS)
    chat/            sohbet turu
    speak/           metinden konuşma
    transcribe/      sesten metne
```

---

## Bilinen eksikler

- **Ebeveyn moduna geçişte PIN yok** — çocuk sohbet ekranından panele geçebiliyor.
  App Store'un Kids Category kuralları için muhtemelen zorunlu.
- **Konuşma özetleri üretilmiyor** — tablo ve ekran hazır, yazan zamanlanmış iş yok.
- **Push bildirim yok** — uyarılar yalnızca uygulama açıldığında görünüyor.
- **Karakter görselleri yok** — emoji yedeğiyle çalışıyor.
- **Oturum saklama** AsyncStorage'da; SecureStore'un 2KB değer sınırı Supabase
  oturum JSON'u için yetersiz kalıyor.
- **Ücretsiz katman sınırları** geliştirmeyi zorluyor: Groq 8000 TPM, ElevenLabs
  ayda 10 bin karakter. Gerçek test için ücretli bir katman gerekiyor.

---

## Komutlar

| Komut | Ne yapar |
|-------|----------|
| `npm start` | Expo geliştirme sunucusu |
| `npm run typecheck` | Uygulama tarafı tip kontrolü |
| `npm run db:push` | Şemayı Supabase'e uygular |
| `npm run fn:deploy` | `chat` fonksiyonunu yayına alır |

---

## Lisans

[MIT](LICENSE)
