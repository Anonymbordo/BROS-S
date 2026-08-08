import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/common/Button';
import { t } from '@/i18n';
import type { AuthScreenProps } from '@/navigation/types';
import { backgroundGradient, colors, fontFamily, spacing, typography } from '@/theme';

export function WelcomeScreen({ navigation }: AuthScreenProps<'Welcome'>) {
  return (
    <LinearGradient colors={[...backgroundGradient]} style={styles.gradient}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.hero}>
          {/* Karakter varlıkları geldiğinde buraya abi/abla ikilisi girecek. */}
          <Text style={styles.mark}>🧡</Text>
          <Text style={styles.logo}>Brosis</Text>
          <Text style={styles.title}>{t('auth.welcomeTitle')}</Text>
          <Text style={styles.subtitle}>{t('auth.welcomeSubtitle')}</Text>
        </View>

        <View style={styles.actions}>
          <Button label={t('auth.signUp')} size="lg" onPress={() => navigation.navigate('SignUp')} />
          <Button
            label={t('auth.signIn')}
            size="lg"
            variant="secondary"
            onPress={() => navigation.navigate('SignIn')}
          />
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  safe: { flex: 1, padding: spacing.lg, justifyContent: 'space-between' },

  hero: { flex: 1, justifyContent: 'center', gap: spacing.sm },
  mark: { fontSize: 56, marginBottom: spacing.sm },
  logo: { fontFamily: fontFamily.displayBold, fontSize: 46, color: colors.primaryDark },
  title: { ...typography.child_10_13.title, color: colors.text },
  subtitle: {
    ...typography.parent.body,
    fontSize: 17,
    lineHeight: 26,
    color: colors.textMuted,
    maxWidth: 320,
  },

  actions: { gap: spacing.sm, paddingBottom: spacing.md },
});
