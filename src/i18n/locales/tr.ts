/**
 * Türkçe metinler. Yeni bir dil eklenecekse bu dosya kopyalanıp çevrilir ve
 * src/i18n/index.ts içindeki `translations` nesnesine eklenir; anahtar yapısı
 * aynı kalmalı (TypeScript `Translations` tipi bunu zorlar).
 */
export const tr = {
  common: {
    appName: 'Brosis',
    continue: 'Devam',
    save: 'Kaydet',
    cancel: 'Vazgeç',
    back: 'Geri',
    loading: 'Yükleniyor…',
    errorGeneric: 'Bir şeyler ters gitti. Lütfen tekrar dene.',
    retry: 'Tekrar dene',
  },

  auth: {
    welcomeTitle: 'Brosis’e hoş geldin',
    welcomeSubtitle: 'Çocuğunuz için güvenli bir sohbet arkadaşı.',
    signIn: 'Giriş yap',
    signUp: 'Hesap oluştur',
    email: 'E-posta',
    password: 'Şifre',
    fullName: 'Ad soyad',
    noAccount: 'Hesabın yok mu? Kayıt ol',
    hasAccount: 'Zaten hesabın var mı? Giriş yap',
    signOut: 'Çıkış yap',
    invalidCredentials: 'E-posta veya şifre hatalı.',
    passwordTooShort: 'Şifre en az 8 karakter olmalı.',
    emailInvalid: 'Geçerli bir e-posta gir.',
    confirmEmailSent:
      'Hesap oluşturuldu. {{email}} adresine bir doğrulama bağlantısı gönderdik — bağlantıya tıkladıktan sonra giriş yapabilirsin.',
  },

  child: {
    profileTitle: 'Çocuk profili',
    name: 'Adı',
    age: 'Yaşı',
    interests: 'İlgi alanları',
    interestsHint: 'Virgülle ayır: futbol, resim, uzay…',
    companionKind: 'Sohbet arkadaşı',
    companionAbi: 'Abi',
    companionAbla: 'Abla',
    createProfile: 'Profili oluştur',
    selectChild: 'Kiminle sohbet edeceğiz?',
    ageOutOfRange: 'Yaş 6 ile 13 arasında olmalı.',
    nameRequired: 'Bir isim gir.',
  },

  game: {
    listenAgain: 'Tekrar dinle',
    thinking: 'Düşünüyor…',
    preparing: 'Hazırlanıyor…',
    retry: 'Tekrar dene',
    parentArea: 'Ebeveyn',
    noVoiceWarning:
      'Bu cihazda Türkçe ses bulunamadı. Karakter konuşamayacak; yazıyı okuman gerekecek.',

    mapTitle: 'Nereye gidelim?',
    mapButton: 'Harita',
    starEarned: 'Yıldız kazandın!',
    stars: '{{count}} yıldız',
    lockedHint: '{{count}} yıldızda açılır',
    travel: 'Buraya git',
    youAreHere: 'Buradasın',
    close: 'Kapat',

    holdToTalk: 'Konuşmak için basılı tut',
    listening: 'Seni dinliyorum…',
    transcribing: 'Anlamaya çalışıyorum…',
    micDenied: 'Mikrofonu kullanamıyorum. Ayarlardan izin vermen gerek.',
    didntCatch: 'Seni duyamadım. Bir daha söyler misin?',
  },

  parent: {
    dashboardTitle: 'Ebeveyn paneli',
    children: 'Çocuklar',
    addChild: 'Çocuk ekle',
    summaries: 'Konuşma özetleri',
    noSummaries: 'Henüz özet yok. Sohbet başladıkça burada görünecek.',
    alerts: 'Uyarılar',
    noAlerts: 'Uyarı yok. Her şey yolunda görünüyor.',
    alertAcknowledge: 'Gördüm',
    severityLow: 'Düşük',
    severityMedium: 'Orta',
    severityHigh: 'Yüksek',
    settings: 'Ayarlar',
    lastActive: 'Son etkinlik: {{date}}',
    messageCount: '{{count}} mesaj',
  },
} as const;

export type Translations = typeof tr;
