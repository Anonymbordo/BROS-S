import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from '@/context/AuthContext';
import { ChildProvider } from '@/context/ChildContext';
import { CompanionProvider } from '@/context/CompanionContext';
import { RootNavigator } from '@/navigation/RootNavigator';
import { colors } from '@/theme';
import { useAppFonts } from '@/theme/useAppFonts';

/**
 * Provider sırası önemli:
 *   Auth      → oturumu bilir
 *   Child     → oturumdan parentId alır, çocukları yükler
 *   Companion → aktif çocuğu ChildProvider'dan alır
 */
export default function App() {
  const fontsReady = useAppFonts();

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        {/* Yazı tipleri yüklenmeden çizersek metinler önce sistem fontuyla
            görünüp sonra zıplıyor; kısa bir bekleme daha temiz duruyor. */}
        {fontsReady ? (
          <AuthProvider>
            <ChildProvider>
              <CompanionProvider>
                <RootNavigator />
              </CompanionProvider>
            </ChildProvider>
          </AuthProvider>
        ) : (
          <View style={styles.splash}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        )}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
