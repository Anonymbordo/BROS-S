import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/common/Screen';
import { useChildren } from '@/context/ChildContext';
import { t } from '@/i18n';
import * as parentService from '@/services/parentService';
import { colors, radius, spacing, typography } from '@/theme';
import type { AlertSeverity, SafetyAlert } from '@/types';

// Modül seviyesinde çağrılmıyor: dil değişince etiketler de değişsin diye
// her render'da yeniden hesaplanır.
function severityLabel(severity: AlertSeverity): string {
  switch (severity) {
    case 'low':
      return t('parent.severityLow');
    case 'medium':
      return t('parent.severityMedium');
    case 'high':
      return t('parent.severityHigh');
  }
}

const severityColor: Record<AlertSeverity, string> = {
  low: colors.textMuted,
  medium: colors.warning,
  high: colors.danger,
};

export function AlertsScreen() {
  const { children } = useChildren();
  const [alerts, setAlerts] = useState<SafetyAlert[]>([]);
  const [loading, setLoading] = useState(true);

  const childNameById = new Map(children.map((child) => [child.id, child.name]));

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setAlerts(await parentService.listAlerts(children.map((child) => child.id)));
    } catch (error) {
      console.warn('[parent] Uyarılar yüklenemedi:', error);
    } finally {
      setLoading(false);
    }
  }, [children]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleAcknowledge(alert: SafetyAlert) {
    try {
      await parentService.acknowledgeAlert(alert.id);
      setAlerts((current) =>
        current.map((item) =>
          item.id === alert.id ? { ...item, acknowledgedAt: new Date().toISOString() } : item,
        ),
      );
    } catch (error) {
      console.warn('[parent] Uyarı işaretlenemedi:', error);
    }
  }

  function renderAlert({ item }: { item: SafetyAlert }) {
    const acknowledged = item.acknowledgedAt !== null;

    return (
      <View style={[styles.card, acknowledged && styles.cardAcknowledged]}>
        <View style={styles.cardHeader}>
          <Text style={[styles.severity, { color: severityColor[item.severity] }]}>
            {severityLabel(item.severity)}
          </Text>
          <Text style={styles.meta}>
            {childNameById.get(item.childId) ?? '—'} · {item.category}
          </Text>
        </View>

        <Text style={styles.excerpt}>“{item.excerpt}”</Text>

        <View style={styles.cardFooter}>
          <Text style={styles.date}>{new Date(item.createdAt).toLocaleString('tr-TR')}</Text>
          {!acknowledged ? (
            <Pressable onPress={() => void handleAcknowledge(item)} accessibilityRole="button">
              <Text style={styles.ack}>{t('parent.alertAcknowledge')}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <Screen background={colors.parentBackground}>
      <FlatList
        data={alerts}
        keyExtractor={(item) => item.id}
        renderItem={renderAlert}
        refreshing={loading}
        onRefresh={() => void load()}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          loading ? null : <Text style={styles.empty}>{t('parent.noAlerts')}</Text>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md, paddingVertical: spacing.sm },
  card: {
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  cardAcknowledged: { opacity: 0.55 },
  cardHeader: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  severity: { fontSize: 13, fontWeight: '800', textTransform: 'uppercase' },
  meta: { ...typography.parent.label, color: colors.textMuted },
  excerpt: { ...typography.parent.body, color: colors.text, fontStyle: 'italic' },
  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  date: { fontSize: 12, color: colors.textMuted },
  ack: { ...typography.parent.label, color: colors.parentPrimary },
  empty: { ...typography.parent.body, color: colors.textMuted, textAlign: 'center', padding: spacing.xl },
});
