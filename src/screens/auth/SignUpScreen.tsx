import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Screen } from '@/components/common/Screen';
import { useAuth } from '@/context/AuthContext';
import { t } from '@/i18n';
import type { AuthScreenProps } from '@/navigation/types';
import { colors, spacing } from '@/theme';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function SignUpScreen({ navigation }: AuthScreenProps<'SignUp'>) {
  const { signUp } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit() {
    const nextErrors: typeof errors = {};
    if (!EMAIL_PATTERN.test(email.trim())) nextErrors.email = t('auth.emailInvalid');
    if (password.length < 8) nextErrors.password = t('auth.passwordTooShort');

    setErrors(nextErrors);
    setNotice(null);
    if (Object.keys(nextErrors).length > 0) return;

    setBusy(true);
    try {
      const result = await signUp({ email: email.trim(), password, fullName: fullName.trim() });

      // Oturum açıldıysa RootNavigator kendiliğinden ebeveyn paneline geçer.
      // Açılmadıysa e-posta doğrulaması bekleniyor demektir — bunu söylemezsek
      // ekran hiçbir şey olmamış gibi duruyor.
      if (result.needsEmailConfirmation) {
        setNotice(t('auth.confirmEmailSent', { email: email.trim() }));
      }
    } catch (error) {
      // Supabase'in kendi mesajını göster; "bir şeyler ters gitti" demek
      // hata ayıklamayı imkânsızlaştırıyor.
      const message = error instanceof Error ? error.message : t('common.errorGeneric');
      setErrors({ form: message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen scrollable>
      <Text style={styles.title}>{t('auth.signUp')}</Text>

      <Input
        label={t('auth.fullName')}
        value={fullName}
        onChangeText={setFullName}
        autoComplete="name"
      />
      <Input
        label={t('auth.email')}
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
      />
      <Input
        label={t('auth.password')}
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        secureTextEntry
        autoComplete="new-password"
      />

      {errors.form ? <Text style={styles.error}>{errors.form}</Text> : null}
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

      <View style={styles.actions}>
        <Button label={t('auth.signUp')} size="lg" loading={busy} onPress={handleSubmit} />
        <Button
          label={t('auth.hasAccount')}
          variant="ghost"
          onPress={() => navigation.replace('SignIn')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 28, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  error: { color: colors.danger, fontSize: 14 },
  notice: { color: colors.success, fontSize: 14, lineHeight: 20 },
  actions: { gap: spacing.sm, marginTop: spacing.md },
});
