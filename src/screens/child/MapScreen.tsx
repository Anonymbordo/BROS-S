import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StarCounter } from '@/components/game/StarCounter';
import { useChildren } from '@/context/ChildContext';
import { useCompanion } from '@/context/CompanionContext';
import { isUnlocked, placeOrder, placeVisuals, type PlaceVisual } from '@/game/places';
import { t } from '@/i18n';
import type { ChildStackScreenProps } from '@/navigation/types';
import {
  backgroundGradient,
  colors,
  elevation,
  fontFamily,
  radius,
  spacing,
  touchTarget,
  typography,
} from '@/theme';

/**
 * Dünya haritası.
 *
 * Karakter mekan değişikliğini seçenekle de önerebiliyor, ama çocuğun kendi
 * başına gezebilmesi oyunu "sohbet" olmaktan çıkarıp dünya hissi veriyor.
 * Kilitli mekanlar gizlenmiyor — görünür bir hedef olmadan yıldız toplamanın
 * anlamı kalmıyor.
 */
export function MapScreen({ navigation }: ChildStackScreenProps<'Map'>) {
  const { activeChild } = useChildren();
  const { progress, thinking, travelTo } = useCompanion();

  if (!activeChild) return null;

  const stars = progress?.stars ?? 0;
  const currentPlace = progress?.currentPlace ?? 'home';
  const isYounger = activeChild.ageGroup === 'age_6_9';
  const titleStyle = isYounger ? typography.child_6_9.title : typography.child_10_13.title;
  const labelStyle = isYounger ? typography.child_6_9.label : typography.child_10_13.label;

  async function handleTravel(place: PlaceVisual) {
    if (thinking) return;
    navigation.goBack();
    await travelTo(place.id);
  }

  return (
    <LinearGradient colors={[...backgroundGradient]} style={styles.gradient}>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <Text style={[titleStyle, styles.title]}>{t('game.mapTitle')}</Text>
          <StarCounter stars={stars} />
        </View>

        <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
          {placeOrder.map((id) => {
            const place = placeVisuals[id];
            const unlocked = isUnlocked(place, stars);
            const here = id === currentPlace;

            return (
              <Pressable
                key={id}
                accessibilityRole="button"
                accessibilityLabel={place.name}
                accessibilityState={{ disabled: !unlocked || here }}
                disabled={!unlocked || here || thinking}
                onPress={() => void handleTravel(place)}
                style={({ pressed }) => [
                  styles.card,
                  elevation.sm,
                  pressed && unlocked && !here && styles.cardPressed,
                  !unlocked && styles.cardLocked,
                  here && styles.cardHere,
                ]}
              >
                <LinearGradient
                  colors={unlocked ? [...place.gradient] : ['#EFEAE4', '#E2DAD1']}
                  style={styles.thumb}
                >
                  <Text style={styles.thumbEmoji}>{unlocked ? place.emoji : '🔒'}</Text>
                </LinearGradient>

                <View style={styles.cardBody}>
                  <Text style={[labelStyle, styles.placeName]}>{place.name}</Text>
                  <Text style={styles.tagline}>
                    {here
                      ? t('game.youAreHere')
                      : unlocked
                        ? place.tagline
                        : t('game.lockedHint', { count: place.starsRequired })}
                  </Text>
                </View>

                {here ? <Text style={styles.hereMark}>📍</Text> : null}
              </Pressable>
            );
          })}
        </ScrollView>

        <Pressable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          style={styles.closeButton}
        >
          <Text style={styles.closeLabel}>{t('game.close')}</Text>
        </Pressable>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  safe: { flex: 1 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  title: { color: colors.primaryDark, flexShrink: 1, paddingRight: spacing.md },

  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, gap: spacing.md },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.sm + 2,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  cardPressed: { transform: [{ scale: 0.985 }], borderColor: colors.primaryBorder },
  cardLocked: { opacity: 0.6 },
  cardHere: { borderColor: colors.secondary },

  thumb: {
    width: 76,
    height: 76,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbEmoji: { fontSize: 38, lineHeight: 46 },

  cardBody: { flex: 1, gap: 2 },
  placeName: { color: colors.text },
  tagline: { ...typography.parent.body, color: colors.textMuted },
  hereMark: { fontSize: 22, paddingRight: spacing.sm },

  closeButton: {
    alignSelf: 'center',
    minHeight: touchTarget.child,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.md,
  },
  closeLabel: { fontFamily: fontFamily.displaySemiBold, fontSize: 18, color: colors.textMuted },
});
