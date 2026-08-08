import React from 'react';
import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, spacing } from '@/theme';

interface ScreenProps {
  children: React.ReactNode;
  /** Uzun formlarda içeriği kaydırılabilir yapar. */
  scrollable?: boolean;
  background?: string;
  contentStyle?: ViewStyle;
}

export function Screen({ children, scrollable, background, contentStyle }: ScreenProps) {
  const Container = scrollable ? ScrollView : View;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: background ?? colors.background }]}>
      <Container
        style={styles.flex}
        contentContainerStyle={scrollable ? [styles.content, contentStyle] : undefined}
        {...(scrollable ? { keyboardShouldPersistTaps: 'handled' as const } : {})}
      >
        {scrollable ? children : <View style={[styles.content, contentStyle]}>{children}</View>}
      </Container>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  content: { flexGrow: 1, padding: spacing.lg, gap: spacing.md },
});
