import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ChoiceButton } from '@/components/game/ChoiceButton';
import { CompanionCharacter } from '@/components/game/CompanionCharacter';
import { MicButton } from '@/components/game/MicButton';
import { StarCounter } from '@/components/game/StarCounter';
import { useChildren } from '@/context/ChildContext';
import { useCompanion } from '@/context/CompanionContext';
import { visualFor } from '@/game/places';
import { t } from '@/i18n';
import { initSpeech } from '@/lib/speech';
import type { ChildStackScreenProps } from '@/navigation/types';
import { colors, elevation, fontFamily, radius, spacing, typography } from '@/theme';

/**
 * Çocuğun ana ekranı.
 *
 * Klavye ve metin girişi yok: karakter konuşur, çocuk büyük butonlardan birine
 * dokunur. Konuşulan cümle ayrıca yazıyla da gösteriliyor — okumayı yeni söken
 * çocuklar için destek, cihazda Türkçe ses yoksa da tek çıkış yolu.
 *
 * Arka plan bulunulan mekana göre değişiyor; dünyanın her köşesi farklı
 * hissetmeli, yoksa mekan değiştirmek anlamsız kalıyor.
 */
export function CompanionScreen({ navigation }: ChildStackScreenProps<'Companion'>) {
  const { activeChild, exitChildMode } = useChildren();
  const { turn, progress, loading, thinking, speaking, celebrating, choose, sendText, replay } =
    useCompanion();

  const { height: screenHeight } = useWindowDimensions();
  const [voiceMissing, setVoiceMissing] = useState(false);

  useEffect(() => {
    let active = true;
    void initSpeech().then((status) => {
      if (active) setVoiceMissing(!status.available);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!activeChild) return null;

  const place = visualFor(progress?.currentPlace ?? 'home');
  const isYounger = activeChild.ageGroup === 'age_6_9';
  const titleStyle = isYounger ? typography.child_6_9.title : typography.child_10_13.title;
  const bodyStyle = isYounger ? typography.child_6_9.body : typography.child_10_13.body;

  return (
    <LinearGradient colors={[...place.gradient]} style={styles.gradient}>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={[titleStyle, styles.headerTitle]} numberOfLines={1}>
              {place.emoji} {place.name}
            </Text>
          </View>

          <View style={styles.headerRight}>
            <StarCounter stars={progress?.stars ?? 0} celebrate={celebrating} />
            <Pressable
              onPress={() => navigation.navigate('Map')}
              accessibilityRole="button"
              accessibilityLabel={t('game.mapButton')}
              style={styles.iconButton}
              hitSlop={8}
            >
              <Text style={styles.iconGlyph}>🗺️</Text>
            </Pressable>
            {/* Ebeveyn moduna dönüş. MVP sonrası buraya PIN ekranı girecek —
                şu an çocuk da panele geçebiliyor. */}
            <Pressable
              onPress={exitChildMode}
              accessibilityRole="button"
              accessibilityLabel={t('game.parentArea')}
              style={styles.iconButton}
              hitSlop={8}
            >
              <Text style={styles.iconGlyph}>👤</Text>
            </Pressable>
          </View>
        </View>

        {voiceMissing ? <Text style={styles.voiceWarning}>{t('game.noVoiceWarning')}</Text> : null}

        <View style={styles.stage}>
          {/* Karakter uzun metinlerde küçülüyor: aksi halde balon büyüyünce
              seçenekler ve mikrofon ekranın dışına taşıyordu. */}
          <CompanionCharacter
            kind={activeChild.companionKind}
            mood={turn?.mood ?? 'happy'}
            speaking={speaking}
            thinking={thinking || loading}
            size={screenHeight < 700 ? 130 : 160}
          />

          {celebrating ? (
            <View style={[styles.celebration, elevation.md]}>
              <Text style={styles.celebrationText}>⭐ {t('game.starEarned')}</Text>
            </View>
          ) : null}

          <View style={[styles.bubble, elevation.sm, { maxHeight: screenHeight * 0.32 }]}>
            {/* Balonun karaktere bakan ucu — konuşmanın ondan geldiğini gösterir. */}
            <View style={styles.bubbleTail} />

            {/* Hata olsa bile karakterin son sözü ekranda kalır — balonu
                hatayla değiştirmek çocuğun okuduğu şeyi siliyordu. Hata
                seçeneklerin olduğu alana düşüyor. */}
            {loading ? (
              <View style={styles.bubbleCentered}>
                <ActivityIndicator color={colors.primary} />
                <Text style={styles.statusText}>{t('game.preparing')}</Text>
              </View>
            ) : turn ? (
              <>
                {/* Metin uzunsa balon büyümek yerine kendi içinde kayıyor. */}
                <ScrollView
                  style={styles.bubbleScroll}
                  contentContainerStyle={styles.bubbleScrollContent}
                  showsVerticalScrollIndicator={false}
                >
                  <Text style={[bodyStyle, styles.sayText]}>{turn.say}</Text>
                </ScrollView>
                <Pressable
                  onPress={replay}
                  accessibilityRole="button"
                  accessibilityLabel={t('game.listenAgain')}
                  style={styles.replayButton}
                  hitSlop={8}
                >
                  <Text style={styles.replayLabel}>🔊 {t('game.listenAgain')}</Text>
                </Pressable>
              </>
            ) : (
              <View style={styles.bubbleCentered}>
                <ActivityIndicator color={colors.primary} />
              </View>
            )}
          </View>
        </View>

        <ScrollView
          style={styles.choiceArea}
          contentContainerStyle={styles.choiceContent}
          showsVerticalScrollIndicator={false}
        >
          {thinking ? (
            <Text style={styles.statusText}>{t('game.thinking')}</Text>
          ) : (
            turn?.choices.map((choice, index) => (
              <ChoiceButton
                // Etiketler tekrar edebildiği için sıra numarası da anahtara giriyor.
                key={`${index}-${choice.label}`}
                choice={choice}
                ageGroup={activeChild.ageGroup}
                disabled={thinking || loading}
                onPress={(selected) => void choose(selected)}
              />
            ))
          )}
        </ScrollView>

        {/* Mikrofon seçeneklerin yerine değil, yanlarına konuyor: çocuk ya
            dokunur ya konuşur. Okuma bilmeyen için ikisi de geçerli yol. */}
        <View style={styles.micArea}>
          <MicButton
            childId={activeChild.id}
            disabled={thinking || loading}
            onTranscript={(text) => void sendText(text)}
          />
        </View>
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
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
    gap: spacing.sm,
  },
  headerLeft: { flex: 1 },
  headerTitle: { color: colors.primaryDark },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconGlyph: { fontSize: 19, lineHeight: 24 },

  voiceWarning: {
    ...typography.parent.caption,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.accentSoft,
    color: colors.textMuted,
  },

  // Sahne kendi içeriği kadar yer kaplar; kalan alan seçeneklere gider ve
  // mikrofon her zaman ekranda kalır.
  stage: { alignItems: 'center', paddingHorizontal: spacing.lg, flexShrink: 0 },

  celebration: {
    position: 'absolute',
    top: 8,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  celebrationText: { fontFamily: fontFamily.displayBold, fontSize: 18, color: colors.text },

  bubble: {
    width: '100%',
    minHeight: 120,
    marginTop: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    gap: spacing.sm,
  },
  bubbleTail: {
    position: 'absolute',
    top: -9,
    left: '50%',
    marginLeft: -10,
    width: 20,
    height: 20,
    backgroundColor: colors.surface,
    transform: [{ rotate: '45deg' }],
    borderRadius: 4,
  },
  bubbleScroll: { flexGrow: 0, flexShrink: 1 },
  bubbleScrollContent: { paddingBottom: spacing.xs },
  bubbleCentered: { alignItems: 'center', justifyContent: 'center', gap: spacing.md, flex: 1 },
  sayText: { color: colors.text },
  statusText: { ...typography.parent.body, color: colors.textMuted, textAlign: 'center' },

  replayButton: { alignSelf: 'flex-start', paddingVertical: spacing.xs },
  replayLabel: { ...typography.parent.label, color: colors.secondary },

  choiceArea: { flex: 1, marginTop: spacing.lg },
  choiceContent: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.md,
  },

  micArea: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
});
