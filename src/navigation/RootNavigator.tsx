import { NavigationContainer } from '@react-navigation/native';
import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useAuth } from '@/context/AuthContext';
import { useChildren } from '@/context/ChildContext';
import { colors } from '@/theme';

import { AuthNavigator } from './AuthNavigator';
import { ChildNavigator } from './ChildNavigator';
import { ParentNavigator } from './ParentNavigator';

/**
 * Üç yığın arasında geçiş yapar; hangisinin görüneceği tek bir koşul zinciriyle
 * belli olur:
 *
 *   oturum yok        → AuthNavigator
 *   aktif çocuk var   → ChildNavigator  (çocuk modu)
 *   aksi halde        → ParentNavigator
 *
 * Ekranlar arası "giriş yaptıktan sonra şuraya git" tarzı elle gezinme yok;
 * durum değişince yığın kendiliğinden değişiyor.
 */
export function RootNavigator() {
  const { session, initializing } = useAuth();
  const { activeChild } = useChildren();

  if (initializing) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {!session ? <AuthNavigator /> : activeChild ? <ChildNavigator /> : <ParentNavigator />}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
