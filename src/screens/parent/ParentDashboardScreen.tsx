import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/common/Button';
import { Screen } from '@/components/common/Screen';
import { useAuth } from '@/context/AuthContext';
import { useChildren } from '@/context/ChildContext';
import { t } from '@/i18n';
import type { ParentScreenProps } from '@/navigation/types';
import * as parentService from '@/services/parentService';
import { colors, elevation, radius, spacing, typography } from '@/theme';
import type { ChildProfile } from '@/types';

export function ParentDashboardScreen({ navigation }: ParentScreenProps<'Dashboard'>) {
  const { parent, signOut } = useAuth();
  const { children, loading, refresh, enterChildMode } = useChildren();
  const [unackedCount, setUnackedCount] = useState(0);

  const loadAlertCount = useCallback(async () => {
    if (children.length === 0) {
      setUnackedCount(0);
      return;
    }
    try {
      const alerts = await parentService.listAlerts(children.map((child) => child.id));
      setUnackedCount(alerts.filter((alert) => alert.acknowledgedAt === null).length);
    } catch (error) {
      console.warn('[parent] Uyarılar sayılamadı:', error);
    }
  }, [children]);

  useEffect(() => {
    void loadAlertCount();
  }, [loadAlertCount]);

  function renderChild({ item }: { item: ChildProfile }) {
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.childName}>{item.name}</Text>
          <Text style={styles.childMeta}>{item.age} yaş</Text>
        </View>

        {item.interests.length > 0 ? (
          <Text style={styles.interests}>{item.interests.join(' · ')}</Text>
        ) : null}

        <View style={styles.cardActions}>
          <Button
            label="Sohbeti aç"
            variant="secondary"
            onPress={() => enterChildMode(item)}
            style={styles.cardButton}
          />
          <Button
            label={t('parent.summaries')}
            variant="ghost"
            onPress={() =>
              navigation.navigate('Summaries', { childId: item.id, childName: item.name })
            }
            style={styles.cardButton}
          />
        </View>
      </View>
    );
  }

  return (
    <Screen background={colors.parentBackground}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={typography.parent.title}>{t('parent.dashboardTitle')}</Text>
          {parent ? <Text style={styles.email}>{parent.email}</Text> : null}
        </View>
        <Pressable onPress={() => void signOut()} accessibilityRole="button">
          <Text style={styles.signOut}>{t('auth.signOut')}</Text>
        </Pressable>
      </View>

      <Pressable
        onPress={() => navigation.navigate('Alerts')}
        accessibilityRole="button"
        style={[styles.alertBanner, unackedCount > 0 && styles.alertBannerActive]}
      >
        <Text style={styles.alertText}>
          {unackedCount > 0 ? `${unackedCount} yeni uyarı` : t('parent.noAlerts')}
        </Text>
        <Text style={styles.alertChevron}>›</Text>
      </Pressable>

      <FlatList
        data={children}
        keyExtractor={(item) => item.id}
        renderItem={renderChild}
        refreshing={loading}
        onRefresh={() => void refresh()}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          loading ? null : <Text style={styles.empty}>Henüz çocuk profili yok.</Text>
        }
      />

      <Button
        label={t('parent.addChild')}
        size="lg"
        onPress={() => navigation.navigate('ChildProfileForm')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  headerText: { gap: 2 },
  email: { ...typography.parent.caption, color: colors.textFaint },
  signOut: { ...typography.parent.label, color: colors.parentPrimary },

  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.parentBorder,
    ...elevation.sm,
  },
  alertBannerActive: { borderColor: colors.warning, backgroundColor: colors.accentSoft },
  alertText: { ...typography.parent.subtitle, color: colors.text },
  alertChevron: { fontSize: 22, color: colors.textFaint },

  list: { gap: spacing.md, paddingVertical: spacing.sm },
  card: {
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.parentBorder,
    gap: spacing.sm,
    ...elevation.sm,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  childName: { ...typography.parent.subtitle, fontSize: 19, color: colors.text },
  childMeta: { ...typography.parent.caption, color: colors.textFaint },
  interests: { ...typography.parent.body, color: colors.textMuted },
  cardActions: { flexDirection: 'row', gap: spacing.sm },
  cardButton: { flex: 1, paddingHorizontal: spacing.sm },

  empty: {
    ...typography.parent.body,
    color: colors.textFaint,
    textAlign: 'center',
    padding: spacing.lg,
  },
});
