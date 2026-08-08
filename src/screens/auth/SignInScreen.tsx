import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Screen } from '@/components/common/Screen';
import { useAuth } from '@/context/AuthContext';
import { t } from '@/i18n';
import type { AuthScreenProps } from '@/navigation/types';
import { colors, spacing } from '@/theme';

export function SignInScreen({ navigation }: AuthScreenProps<'SignIn'>) {
  const { signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit() {
    setError(null);
    setBusy(true);
    try {
      await signIn(email.trim(), password);
      // Başarılıysa oturum değişir ve RootNavigator otomatik olarak
      // ebeveyn yığınına geçer — burada gezinme yapmaya gerek yok.
    } catch (err) {
      // Yanlış şifre dışındaki hatalar (geçersiz anahtar, ağ, doğrulanmamış
      // e-posta) da buraya düşüyor; hepsini "şifre hatalı" diye göstermek
      // sorunu gizliyordu.
      const message = err instanceof Error ? err.message : '';
      setError(
        /invalid login credentials/i.test(message) || message === ''
          ? t('auth.invalidCredentials')
          : message,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen scrollable>
      <Text style={styles.title}>{t('auth.signIn')}</Text>

      <Input
        label={t('auth.email')}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
      />
      <Input
        label={t('auth.password')}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.actions}>
        <Button label={t('auth.signIn')} size="lg" loading={busy} onPress={handleSubmit} />
        <Button
          label={t('auth.noAccount')}
          variant="ghost"
          onPress={() => navigation.replace('SignUp')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 28, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  error: { color: colors.danger, fontSize: 14 },
  actions: { gap: spacing.sm, marginTop: spacing.md },
});
