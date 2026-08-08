import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/common/Screen';
import { t } from '@/i18n';
import type { ParentScreenProps } from '@/navigation/types';
import * as parentService from '@/services/parentService';
import { colors, radius, spacing, typography } from '@/theme';
import type { ConversationSummary } from '@/types';

/**
 * Konuşma özetleri.
 *
 * Özetleri henüz üreten bir iş yok — `conversation_summaries` tablosuna yazacak
 * zamanlanmış fonksiyon MVP'nin 4. adımında eklenecek. Ekran şu an tabloyu
 * okuyor ve boş durumu gösteriyor.
 */
export function SummariesScreen({ route }: ParentScreenProps<'Summaries'>) {
  const { childId, childName } = route.params;

  const [summaries, setSummaries] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setSummaries(await parentService.listSummaries(childId));
    } catch (error) {
      console.warn('[parent] Özetler yüklenemedi:', error);
    } finally {
      setLoading(false);
    }
  }, [childId]);

  useEffect(() => {
    void load();
  }, [load]);

  function renderSummary({ item }: { item: ConversationSummary }) {
    return (
      <View style={styles.card}>
        <Text style={styles.period}>
          {new Date(item.periodStart).toLocaleDateString('tr-TR')} –{' '}
          {new Date(item.periodEnd).toLocaleDateString('tr-TR')}
        </Text>
        <Text style={styles.summary}>{item.summary}</Text>
        <Text style={styles.count}>{t('parent.messageCount', { count: item.messageCount })}</Text>
      </View>
    );
  }

  return (
    <Screen background={colors.parentBackground}>
      <Text style={typography.parent.title}>{childName}</Text>

      <FlatList
        data={summaries}
        keyExtractor={(item) => item.id}
        renderItem={renderSummary}
        refreshing={loading}
        onRefresh={() => void load()}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          loading ? null : <Text style={styles.empty}>{t('parent.noSummaries')}</Text>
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
    gap: spacing.xs,
  },
  period: { ...typography.parent.label, color: colors.parentPrimary },
  summary: { ...typography.parent.body, color: colors.text },
  count: { fontSize: 12, color: colors.textMuted },
  empty: { ...typography.parent.body, color: colors.textMuted, textAlign: 'center', padding: spacing.xl },
});
