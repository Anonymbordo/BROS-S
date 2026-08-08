import type { TextStyle, ViewStyle } from 'react-native';

/**
 * Tasarım belirteçleri.
 *
 * İki ayrı yüzey var ve bilinçli olarak farklı hissettiriyorlar:
 *
 *   Çocuk yüzeyi  — sıcak, kremli, yuvarlak; büyük punto ve büyük dokunma alanı.
 *   Ebeveyn yüzeyi — serin, sakin, bilgi yoğun; küçük punto, sıkı hiyerarşi.
 *
 * Ekranlarda çıplak renk kodu ya da sayı yazmıyoruz; hepsi buradan geliyor.
 */

// ---------------------------------------------------------------------------
// Renk
// ---------------------------------------------------------------------------

const palette = {
  // Sıcak ana eksen — mercan/kiremit. Çocuk tarafının kimliği.
  coral100: '#FFEDE4',
  coral200: '#FFD3C0',
  coral400: '#F2724C',
  coral600: '#D4522C',

  // İkincil — deniz yeşili. Onay, ilerleme, "devam" hissi.
  teal100: '#DFF1EE',
  teal400: '#2E9E8F',
  teal600: '#1F6C62',

  // Vurgu — güneş sarısı. Ödül ve dikkat çekme.
  sun100: '#FFF3D6',
  sun400: '#F5B841',

  // Nötrler — soğuk gri değil, hafif sıcak; kremle uyumlu.
  cream: '#FFF8F0',
  white: '#FFFFFF',
  sand100: '#F4EDE4',
  sand200: '#E7DCCF',
  ink900: '#2B2320',
  ink600: '#6F625A',
  ink400: '#9A8D84',

  // Ebeveyn tarafı — serin nötrler
  slate50: '#F5F7F8',
  slate200: '#DDE4E6',
  slate700: '#2E6C6A',

  // Durum
  danger: '#D0503F',
  warning: '#E0961F',
  success: '#2E9E8F',
} as const;

export const colors = {
  // Çocuk yüzeyi
  background: palette.cream,
  surface: palette.white,
  surfaceSunken: palette.sand100,
  border: palette.sand200,

  primary: palette.coral400,
  primaryDark: palette.coral600,
  primarySoft: palette.coral100,
  primaryBorder: palette.coral200,

  secondary: palette.teal400,
  secondarySoft: palette.teal100,

  accent: palette.sun400,
  accentSoft: palette.sun100,

  text: palette.ink900,
  textMuted: palette.ink600,
  textFaint: palette.ink400,
  textOnPrimary: palette.white,

  // Ebeveyn yüzeyi
  parentBackground: palette.slate50,
  parentPrimary: palette.slate700,
  parentBorder: palette.slate200,

  danger: palette.danger,
  warning: palette.warning,
  success: palette.success,
} as const;

/** Karakterin arkasındaki halenin ruh haline göre rengi. */
export const moodHalo = {
  happy: palette.sun100,
  curious: palette.teal100,
  excited: palette.coral100,
  calm: palette.teal100,
  thinking: palette.sand100,
} as const;

/** Çocuk ekranının arka plan geçişi — düz renkten daha derin duruyor. */
export const backgroundGradient = [palette.cream, palette.coral100] as const;

// ---------------------------------------------------------------------------
// Ölçü
// ---------------------------------------------------------------------------

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radius = {
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
  pill: 999,
} as const;

/**
 * Dokunma hedefi alt sınırları. Çocuk tarafında bilinçli olarak yüksek:
 * küçük parmaklar ve gelişmemiş ince motor beceri.
 */
export const touchTarget = {
  parent: 44,
  child: 64,
} as const;

// ---------------------------------------------------------------------------
// Derinlik
// ---------------------------------------------------------------------------

export const elevation: Record<'sm' | 'md' | 'lg', ViewStyle> = {
  sm: {
    shadowColor: palette.ink900,
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  md: {
    shadowColor: palette.ink900,
    shadowOpacity: 0.1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  lg: {
    shadowColor: palette.ink900,
    shadowOpacity: 0.14,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 9,
  },
};

// ---------------------------------------------------------------------------
// Yazı
// ---------------------------------------------------------------------------

/**
 * İki aile: Fredoka çocuk tarafındaki başlık ve etiketlerde (yuvarlak, oyuncaklı,
 * Türkçe karakterleri tam), Nunito her yerde gövde metninde (yüksek okunabilirlik).
 */
export const fontFamily = {
  displayRegular: 'Fredoka_400Regular',
  displayMedium: 'Fredoka_500Medium',
  displaySemiBold: 'Fredoka_600SemiBold',
  displayBold: 'Fredoka_700Bold',
  bodyRegular: 'Nunito_400Regular',
  bodySemiBold: 'Nunito_600SemiBold',
  bodyBold: 'Nunito_700Bold',
} as const;

type Type = TextStyle;

export const typography: {
  child_6_9: Record<'title' | 'body' | 'label', Type>;
  child_10_13: Record<'title' | 'body' | 'label', Type>;
  parent: Record<'title' | 'subtitle' | 'body' | 'label' | 'caption', Type>;
} = {
  // 6-9 yaş: her şey bir kademe büyük, satır aralığı geniş.
  child_6_9: {
    title: { fontFamily: fontFamily.displayBold, fontSize: 30, lineHeight: 38 },
    body: { fontFamily: fontFamily.bodySemiBold, fontSize: 22, lineHeight: 32 },
    label: { fontFamily: fontFamily.displaySemiBold, fontSize: 19, lineHeight: 26 },
  },
  child_10_13: {
    title: { fontFamily: fontFamily.displayBold, fontSize: 26, lineHeight: 33 },
    body: { fontFamily: fontFamily.bodyRegular, fontSize: 19, lineHeight: 28 },
    label: { fontFamily: fontFamily.displayMedium, fontSize: 17, lineHeight: 23 },
  },
  parent: {
    title: { fontFamily: fontFamily.bodyBold, fontSize: 24, lineHeight: 31 },
    subtitle: { fontFamily: fontFamily.bodySemiBold, fontSize: 17, lineHeight: 23 },
    body: { fontFamily: fontFamily.bodyRegular, fontSize: 15, lineHeight: 23 },
    label: { fontFamily: fontFamily.bodySemiBold, fontSize: 13, lineHeight: 18 },
    caption: { fontFamily: fontFamily.bodyRegular, fontSize: 12, lineHeight: 16 },
  },
};

export const theme = {
  colors,
  spacing,
  radius,
  elevation,
  typography,
  fontFamily,
  touchTarget,
  moodHalo,
  backgroundGradient,
} as const;
