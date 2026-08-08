import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text } from 'react-native';

import { colors, elevation, fontFamily, radius, spacing } from '@/theme';

interface StarCounterProps {
  stars: number;
  /** Yeni yıldız kazanıldığında kısa bir sıçrama — kazanç fark edilsin diye. */
  celebrate?: boolean;
}

export function StarCounter({ stars, celebrate = false }: StarCounterProps) {
  const bounce = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!celebrate) return;
    bounce.setValue(0);
    Animated.sequence([
      Animated.timing(bounce, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.back(2.5)),
        useNativeDriver: true,
      }),
      Animated.timing(bounce, {
        toValue: 0,
        duration: 320,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
  }, [celebrate, stars, bounce]);

  const scale = bounce.interpolate({ inputRange: [0, 1], outputRange: [1, 1.28] });

  return (
    <Animated.View
      style={[styles.pill, elevation.sm, { transform: [{ scale }] }]}
      accessibilityLabel={`${stars} yıldız`}
    >
      <Text style={styles.star}>⭐</Text>
      <Text style={styles.count}>{stars}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  star: { fontSize: 18, lineHeight: 22 },
  count: { fontFamily: fontFamily.displayBold, fontSize: 18, color: colors.text },
});
