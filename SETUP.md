# Kurulum — adım adım

Toplam süre: ~20 dakika. Her adımın sonunda "nasıl anlarım çalıştı" notu var;
oraya bakmadan bir sonrakine geçme.

Tüm komutlar proje klasöründe çalıştırılır:

```bash
cd C:\Users\ddemu\Desktop\brosis
```

---

## Adım 1 — Supabase projesi aç

1. https://supabase.com adresine git, **Start your project** → GitHub ya da
   e-posta ile kayıt ol (ücretsiz plan yeter).
2. **New project** de. Doldur:
   - **Name:** `brosis`
   - **Database Password:** güçlü bir şifre üret ve **bir yere kaydet**
     (bir daha gösterilmiyor, `db push` sırasında sorulacak)
   - **Region:** `Central EU (Frankfurt)` — Türkiye'ye en yakını
3. **Create new project** → kurulum 1-2 dakika sürer.

**Project ref'i not al.** Tarayıcıdaki adres şuna benzer:

```
https://supabase.com/dashboard/project/abcdefghijklmnop
                                        ^^^^^^^^^^^^^^^^ project ref bu
```

---

## Adım 2 — Şemayı yükle

CLI zaten projeye kurulu. Sırayla:

```bash
npx supabase login
```

Tarayıcı açılır, onay verirsin.

```bash
npx supabase link --project-ref <PROJE_REF>
```

Adım 1'deki database şifresini ister.

```bash
npx supabase db push
```

**Çalıştı mı?** Supabase panelinde **Table Editor**'a gir. Şu beş tabloyu
görmelisin: `parents`, `children`, `messages`, `safety_alerts`,
`conversation_summaries`.

> CLI ile uğraşmak istemezsen alternatif: panelde **SQL Editor** → **New query**
> → `supabase/migrations/20260806000000_init.sql` dosyasının tamamını yapıştır →
> **Run**. Aynı sonuç.

---

## Adım 3 — `.env` dosyasını doldur

`.env` dosyası zaten oluşturuldu, içi şu an sahte değerlerle dolu.

Supabase panelinde: **Project Settings** (sol altta dişli) → **API**. İki değer
lazım:

| Panelde ne yazıyor | `.env` içinde hangi satır |
|---|---|
| **Project URL** | `EXPO_PUBLIC_SUPABASE_URL` |
| **Project API keys → `anon` `public`** | `EXPO_PUBLIC_SUPABASE_ANON_KEY` |

`.env` dosyasını aç, bu iki satırı gerçek değerlerle değiştir. Sonuç şuna benzer:

```
EXPO_PUBLIC_SUPABASE_URL=https://abcdefghijklmnop.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6...
```

> ⚠️ `service_role` anahtarını **buraya koyma**. O anahtar RLS'i baypas eder ve
> `.env` içindeki her şey uygulamaya gömülür. Sadece `anon` anahtarı girecek.

---

## Adım 4 — Anthropic API anahtarı al

1. https://console.anthropic.com → kayıt ol / giriş yap.
2. **Settings → Billing** → kredi kartı ekle ve biraz kredi yükle.
   Ücretsiz katman yok; anahtar kredisiz çalışmaz.
3. **API Keys** → **Create Key** → adını `brosis` koy → oluştur.
4. Anahtarı kopyala (`sk-ant-` ile başlar). **Bir daha gösterilmiyor.**

Bu anahtarı hiçbir dosyaya yazma — bir sonraki adımda doğrudan Supabase'e
secret olarak yüklüyoruz.

---

## Adım 5 — Secret'ı yükle ve fonksiyonu yayına al

```bash
npx supabase secrets set ANTHROPIC_API_KEY=sk-ant-buraya-yapistir
```

```bash
npx supabase functions deploy chat
```

İlk deploy 1-2 dakika sürebilir (Deno bağımlılıklarını çekiyor).

**Çalıştı mı?** Panelde **Edge Functions** bölümünde `chat` fonksiyonunu
görmelisin, durumu **Active**.

---

## Adım 6 — Uygulamayı çalıştır

```bash
npm start
```

Terminalde bir QR kod çıkar.

- **Telefonda:** App Store / Play Store'dan **Expo Go** uygulamasını indir,
  QR'ı okut. (Telefon ve bilgisayar aynı Wi-Fi'da olmalı.)
- **Android emülatörde:** terminalde `a` tuşuna bas.

---

## Adım 7 — Uçtan uca dene

1. **Hesap oluştur** — gerçek bir e-posta gir.
   > Supabase varsayılan olarak e-posta doğrulaması ister. Doğrulama linki
   > gelmezse ya da beklemek istemezsen: panelde **Authentication → Sign In /
   > Providers → Email** → **Confirm email** kapalı konuma al.
2. **Çocuk ekle** — isim, yaş (6-13), ilgi alanları, abi/abla seç.
3. Karttaki **Sohbeti aç**'a bas.
4. Bir şey yaz, mesela: `selam, bugün okulda sıkıldım`.

Yanıt 3-8 saniyede gelmeli (moderasyon iki model çağrısı yapıyor, o yüzden
anlık değil).

---

## Bir şey çalışmazsa

| Belirti | Sebebi genelde |
|---|---|
| Açılışta "Eksik ortam değişkeni" hatası | `.env` doldurulmamış ya da `npm start` `.env` değişikliğinden önce başlatılmış — sunucuyu durdurup tekrar başlat |
| Kayıt olurken hata | Supabase'de e-posta doğrulaması açık, gelen kutusuna bak (Adım 7'deki nota bak) |
| Sohbette "Mesaj gönderilemedi" | Fonksiyon loglarına bak: panelde **Edge Functions → chat → Logs**. En sık sebep `ANTHROPIC_API_KEY` yüklenmemiş ya da hesapta kredi yok |
| Yanıt hep aynı "Bunu konuşmayalım istersen..." metni | Moderasyon yanıtı engelliyor. Loglarda `[moderation]` satırlarına bak — genelde denetim modeli çağrısı hata alıyor |
| Ebeveyn panelinde çocuk görünmüyor | Listeyi aşağı çekerek yenile; RLS politikası oturumdaki kullanıcıya bağlı, yanlış hesapla girmiş olabilirsin |

Log okumak için en hızlı yol:

```bash
npx supabase functions logs chat
```

---

## Sırada ne var

Buraya kadar geldiysen boru hattı çalışıyor demektir. Sonraki iş sistem
promptunu kalibre etmek — `supabase/functions/_shared/prompt/systemPrompt.ts`
dosyasını düzenleyip her seferinde:

```bash
npx supabase functions deploy chat
```

ile yayına alacağız.
