import React, { useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import Animated, {
  useSharedValue, useAnimatedStyle, withSpring, withDelay,
} from 'react-native-reanimated';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import Header from '../../components/common/Header';
import Mascot from '../../components/mascot/Mascot';
import IngredientChip from '../../components/ingredients/IngredientChip';
import { Colors } from '../../styles/colors';
import { Typography } from '../../styles/typography';
import { Spacing, BorderRadius } from '../../styles/spacing';
import { GenerationMode } from '../../types/mode';
import { useMascot } from '../../context/MascotContext';

type Props = {
  navigation: NativeStackNavigationProp<Record<string, object | undefined>>;
  route: RouteProp<{ ModeSelection: { ingredients: string[] } }, 'ModeSelection'>;
};

const MODES: Array<{
  key: GenerationMode;
  icon: string;
  bgColor: string;
  borderColor: string;
  accentColor: string;
  sparkle?: boolean;
}> = [
  {
    key: 'no_shopping',
    icon: '🏠',
    bgColor: '#FEF3C7',
    borderColor: '#F59E0B',
    accentColor: '#92400E',
  },
  {
    key: 'with_shopping',
    icon: '🛒',
    bgColor: '#DBEAFE',
    borderColor: Colors.primary,
    accentColor: Colors.primaryDark,
  },
  {
    key: 'surprise',
    icon: '🎲',
    bgColor: '#F3E8FF',
    borderColor: '#A855F7',
    accentColor: '#6B21A8',
    sparkle: true,
  },
];

function SparklingBorder({ children }: { children: React.ReactNode }) {
  const glowOpacity = useSharedValue(0.5);

  useEffect(() => {
    // Pulsing sparkle animation
    glowOpacity.value = withDelay(0,
      withSpring(1, { damping: 2, stiffness: 60 })
    );
  }, [glowOpacity]);

  const glowStyle = useAnimatedStyle(() => ({
    shadowOpacity: glowOpacity.value * 0.4,
  }));

  return (
    <Animated.View style={[styles.sparkleWrapper, glowStyle]}>
      {children}
    </Animated.View>
  );
}

export default function ModeSelectionScreen({ navigation, route }: Props) {
  const { t } = useTranslation();
  const { setState } = useMascot();
  const ingredients: string[] = route.params?.ingredients ?? [];

  useEffect(() => {
    setState('curious', t('mode.question'));
  }, [setState, t]);

  const handleSelectMode = (mode: GenerationMode) => {
    const bubbles: Record<GenerationMode, string> = {
      no_shopping: t('generation.loading.no_shopping'),
      with_shopping: t('generation.loading.with_shopping'),
      surprise: t('mascot.surpriseMode'),
    };
    setState(mode === 'surprise' ? 'celebration' : 'happy', bubbles[mode], 2000);
    (navigation as any).navigate('RecipeGeneration', { ingredients, mode });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Header title={t('mode.title')} onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Mascot */}
        <View style={styles.mascotRow}>
          <Mascot size="small" showBubble />
        </View>

        {/* Ingredients summary */}
        <View style={styles.ingredientsSummary}>
          <Text style={styles.ingredientsLabel}>
            {t('ingredients.selected', { count: ingredients.length })}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
            {ingredients.slice(0, 8).map((ing, i) => (
              <IngredientChip key={i} name={ing} />
            ))}
            {ingredients.length > 8 && (
              <View style={styles.moreChip}>
                <Text style={styles.moreChipText}>+{ingredients.length - 8}</Text>
              </View>
            )}
          </ScrollView>
        </View>

        {/* Mode cards */}
        <View style={styles.modeCards}>
          {MODES.map((mode, idx) => {
            const Card = (
              <TouchableOpacity
                key={mode.key}
                style={[
                  styles.modeCard,
                  { backgroundColor: mode.bgColor, borderColor: mode.borderColor },
                  mode.sparkle && styles.modeCardSparkle,
                ]}
                onPress={() => handleSelectMode(mode.key)}
                activeOpacity={0.85}
              >
                <View style={styles.modeHeader}>
                  <Text style={styles.modeIcon}>{mode.icon}</Text>
                  <Text style={[styles.modeTitle, { color: mode.accentColor }]}>
                    {t(`mode.${mode.key}`)}
                  </Text>
                  {mode.sparkle && <Text style={styles.sparkleEmoji}>✨</Text>}
                </View>
                <Text style={[styles.modeDesc, { color: mode.accentColor + 'CC' }]}>
                  {t(`mode.${mode.key}Desc`)}
                </Text>
                <View style={[styles.modePerfectBadge, { backgroundColor: mode.borderColor + '22' }]}>
                  <Text style={[styles.modePerfect, { color: mode.accentColor }]}>
                    {t(`mode.${mode.key}Perfect`)}
                  </Text>
                </View>
              </TouchableOpacity>
            );

            return mode.sparkle ? (
              <SparklingBorder key={mode.key}>{Card}</SparklingBorder>
            ) : Card;
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: {
    padding: Spacing.base,
    gap: Spacing.lg,
    paddingBottom: Spacing['4xl'],
  },
  mascotRow: { alignItems: 'center' },
  ingredientsSummary: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xl,
    padding: Spacing.base,
    gap: Spacing.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  ingredientsLabel: { ...Typography.captionMedium, color: Colors.textSecondary },
  chipsRow: { flexDirection: 'row', gap: Spacing.sm, flexWrap: 'nowrap' },
  moreChip: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    justifyContent: 'center',
  },
  moreChipText: { ...Typography.captionMedium, color: Colors.primary },
  modeCards: { gap: Spacing.md },
  modeCard: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    borderWidth: 2,
    gap: Spacing.sm,
  },
  modeCardSparkle: {
    shadowColor: '#A855F7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 5,
  },
  sparkleWrapper: {
    borderRadius: BorderRadius.xl,
    shadowColor: '#A855F7',
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 16,
    elevation: 6,
  },
  modeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  modeIcon: { fontSize: 28 },
  modeTitle: { ...Typography.h3, flex: 1 },
  sparkleEmoji: { fontSize: 18 },
  modeDesc: { ...Typography.body, lineHeight: 22 },
  modePerfectBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    marginTop: Spacing.xs,
  },
  modePerfect: { ...Typography.captionMedium },
});
