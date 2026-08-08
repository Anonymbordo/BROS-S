import React, { useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, elevation, radius, spacing, touchTarget, typography } from '@/theme';
import type { AgeGroup, Choice } from '@/types';

interface ChoiceButtonProps {
  choice: Choice;
  ageGroup: AgeGroup;
  disabled?: boolean;
  onPress: (choice: Choice) => void;
}

/**
 * Çocuğun tek etkileşim yolu.
 *
 * Emoji metinden görsel olarak baskın: okuyamayan çocuk anlamı oradan
 * çıkarıyor. Dokunma alanı bilinçli olarak büyük — küçük parmaklar ve
 * gelişmemiş ince motor beceri.
 */
export function ChoiceButton({ choice, ageGroup, disabled = false, onPress }: ChoiceButtonProps) {
  const press = useRef(new Animated.Value(0)).current;

  const labelStyle =
    ageGroup === 'age_6_9' ? typography.child_6_9.label : typography.child_10_13.label;

  function animateTo(value: number) {
    Animated.spring(press, {
      toValue: value,
      useNativeDriver: true,
      speed: 40,
      bounciness: 6,
    }).start();
  }

  const scale = press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.96] });

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={choice.label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPressIn={() => animateTo(1)}
        onPressOut={() => animateTo(0)}
        onPress={() => onPress(choice)}
        style={({ pressed }) => [
          styles.button,
          elevation.sm,
          pressed && !disabled && styles.pressed,
          disabled && styles.disabled,
        ]}
      >
        <View style={styles.emojiWell}>
          <Text style={styles.emoji}>{choice.emoji}</Text>
        </View>
        <Text style={[labelStyle, styles.label]} numberOfLines={2}>
          {choice.label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: touchTarget.child + 12,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.sm + 4,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.primaryBorder,
  },
  pressed: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  disabled: { opacity: 0.4 },

  // Emoji'yi yuvarlak bir kuyuya oturtmak onu simgeye dönüştürüyor; düz
  // emoji metin gibi okunup gözden kaçıyordu.
  emojiWell: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 30, lineHeight: 38 },
  label: { flex: 1, color: colors.text, paddingRight: spacing.sm },
});
