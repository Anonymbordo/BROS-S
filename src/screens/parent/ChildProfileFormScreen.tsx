import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Screen } from '@/components/common/Screen';
import { useChildren } from '@/context/ChildContext';
import { t } from '@/i18n';
import type { ParentScreenProps } from '@/navigation/types';
import { parseInterests } from '@/services/childService';
import { colors, radius, spacing, typography } from '@/theme';
import type { CompanionKind } from '@/types';

export function ChildProfileFormScreen({ navigation }: ParentScreenProps<'ChildProfileForm'>) {
  const { createChild } = useChildren();

  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [interests, setInterests] = useState('');
  const [companionKind, setCompanionKind] = useState<CompanionKind>('abi');
  const [errors, setErrors] = useState<{ name?: string; age?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  async function handleSubmit() {
    const parsedAge = Number.parseInt(age, 10);
    const nextErrors: typeof errors = {};

    if (name.trim().length === 0) nextErrors.name = t('child.nameRequired');
    if (!Number.isFinite(parsedAge) || parsedAge < 6 || parsedAge > 13) {
      nextErrors.age = t('child.ageOutOfRange');
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setBusy(true);
    try {
      await createChild({
        name: name.trim(),
        age: parsedAge,
        interests: parseInterests(interests),
        companionKind,
      });
      navigation.goBack();
    } catch (error) {
      console.warn('[parent] Çocuk profili oluşturulamadı:', error);
      setErrors({ form: t('common.errorGeneric') });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen scrollable background={colors.parentBackground}>
      <Text style={typography.parent.title}>{t('child.profileTitle')}</Text>

      <Input label={t('child.name')} value={name} onChangeText={setName} error={errors.name} />
      <Input
        label={t('child.age')}
        value={age}
        onChangeText={setAge}
        error={errors.age}
        keyboardType="number-pad"
        maxLength={2}
      />
      <Input
        label={t('child.interests')}
        value={interests}
        onChangeText={setInterests}
        hint={t('child.interestsHint')}
        multiline
      />

      <View style={styles.field}>
        <Text style={styles.label}>{t('child.companionKind')}</Text>
        <View style={styles.segmented}>
          {(['abi', 'abla'] as const).map((kind) => {
            const selected = companionKind === kind;
            return (
              <Pressable
                key={kind}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => setCompanionKind(kind)}
                style={[styles.segment, selected && styles.segmentSelected]}
              >
                <Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>
                  {kind === 'abi' ? t('child.companionAbi') : t('child.companionAbla')}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {errors.form ? <Text style={styles.error}>{errors.form}</Text> : null}

      <Button
        label={t('child.createProfile')}
        size="lg"
        loading={busy}
        onPress={handleSubmit}
        style={styles.submit}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  label: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  segmented: {
    flexDirection: 'row',
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  segment: { flex: 1, paddingVertical: spacing.md, alignItems: 'center' },
  segmentSelected: { backgroundColor: colors.primarySoft },
  segmentText: { fontSize: 16, fontWeight: '600', color: colors.textMuted },
  segmentTextSelected: { color: colors.primary },
  error: { color: colors.danger, fontSize: 14 },
  submit: { marginTop: spacing.md },
});
