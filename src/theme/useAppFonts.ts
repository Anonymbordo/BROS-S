import {
  Fredoka_400Regular,
  Fredoka_500Medium,
  Fredoka_600SemiBold,
  Fredoka_700Bold,
} from '@expo-google-fonts/fredoka';
import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  useFonts,
} from '@expo-google-fonts/nunito';

/**
 * Yazı tiplerini yükler.
 *
 * Yüklenmeden arayüz çizilirse metinler önce sistem fontuyla görünüp sonra
 * zıplıyor; bu yüzden App.tsx yüklenene kadar splash gösteriyor.
 *
 * Not: Her iki aile de Türkçe karakterleri (ğ ş ı İ ç ö ü) tam kapsıyor —
 * font seçerken kontrol edilmesi gereken ilk şey buydu.
 */
export function useAppFonts(): boolean {
  const [loaded, error] = useFonts({
    Fredoka_400Regular,
    Fredoka_500Medium,
    Fredoka_600SemiBold,
    Fredoka_700Bold,
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
  });

  if (error) {
    // Font inmezse uygulamayı kilitlemek yerine sistem fontuyla devam et.
    console.warn('[fonts] Yazı tipi yüklenemedi, sistem fontuna düşülüyor:', error);
    return true;
  }

  return loaded;
}
