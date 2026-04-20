import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Animated as RNAnimated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../styles/colors';
import { Typography } from '../../styles/typography';
import { Spacing, BorderRadius } from '../../styles/spacing';
import { GeneratedRecipe } from '../../types/recipe';
import { GenerationMode } from '../../types/mode';
import Badge from '../ui/Badge';
import { useTranslation } from 'react-i18next';

interface Props {
  recipe: GeneratedRecipe;
  mode: GenerationMode;
  onPress: () => void;
  onFavorite?: () => void;
  isFavorited?: boolean;
  animStyle?: object;
}

const DIFFICULTY_COLORS = { easy: 'green', medium: 'yellow', hard: 'red' } as const;
const CUISINE_FLAGS: Record<string, string> = {
  french: '🇫🇷', italian: '🇮🇹', japanese: '🇯🇵', mexican: '🇲🇽',
  indian: '🇮🇳', thai: '🇹🇭', lebanese: '🇱🇧', american: '🇺🇸',
  fusion: '🌍', other: '🍽️',
};

export default function RecipeCard({ recipe, mode, onPress, onFavorite, isFavorited, animStyle }: Props) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as 'fr' | 'en';
  const title = lang === 'fr' ? recipe.title_fr : recipe.title_en;
  const description = lang === 'fr' ? recipe.description_fr : recipe.description_en;
  const missingCount = recipe.ingredients_detailed.filter(i => !i.is_available).length;

  return (
    <RNAnimated.View style={animStyle}>
      <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.88}>
        {/* Rank badge */}
        <View style={styles.rankBadge}>
          <Text style={styles.rankText}>#{recipe.rank}</Text>
        </View>

        {/* Favorite button */}
        {onFavorite && (
          <TouchableOpacity style={styles.favoriteBtn} onPress={onFavorite}>
            <Ionicons
              name={isFavorited ? 'heart' : 'heart-outline'}
              size={22}
              color={isFavorited ? Colors.red : Colors.textTertiary}
            />
          </TouchableOpacity>
        )}

        {/* Wild card badge */}
        {recipe.is_wild_card && (
          <View style={styles.wildCardBanner}>
            <Text style={styles.wildCardText}>✨ {t('generation.wildCard')}</Text>
          </View>
        )}

        <View style={styles.content}>
          {/* Title */}
          <Text style={styles.title} numberOfLines={2}>{title}</Text>

          {/* Description */}
          {description && (
            <Text style={styles.description} numberOfLines={2}>{description}</Text>
          )}

          {/* Meta row */}
          <View style={styles.metaRow}>
            {recipe.prep_time_minutes && (
              <View style={styles.metaItem}>
                <Ionicons name="time-outline" size={14} color={Colors.textSecondary} />
                <Text style={styles.metaText}>
                  {(recipe.prep_time_minutes ?? 0) + (recipe.cook_time_minutes ?? 0)} min
                </Text>
              </View>
            )}
            <View style={styles.metaItem}>
              <Ionicons name="restaurant-outline" size={14} color={Colors.textSecondary} />
              <Text style={styles.metaText}>{t(`recipe.${recipe.difficulty}`)}</Text>
            </View>
            {recipe.servings && (
              <View style={styles.metaItem}>
                <Ionicons name="people-outline" size={14} color={Colors.textSecondary} />
                <Text style={styles.metaText}>{recipe.servings}</Text>
              </View>
            )}
            {recipe.cuisine_type && (
              <Text style={styles.flag}>{CUISINE_FLAGS[recipe.cuisine_type] ?? '🍽️'}</Text>
            )}
          </View>

          {/* Bottom row */}
          <View style={styles.bottomRow}>
            <View style={styles.badges}>
              <Badge
                label={t(`recipe.${recipe.difficulty}`)}
                color={DIFFICULTY_COLORS[recipe.difficulty] ?? 'gray'}
              />
              {(mode === 'with_shopping' || mode === 'surprise') && missingCount > 0 && (
                <Badge
                  label={`🛒 ${t('generation.itemsToBuy', { count: missingCount })}`}
                  color="blue"
                />
              )}
              {recipe.is_wild_card && recipe.flavor_pairing_note && (
                <Badge label={t('generation.flavorPairing')} color="purple" />
              )}
            </View>
            <View style={styles.viewBtn}>
              <Text style={styles.viewBtnText}>{t('generation.viewRecipe')}</Text>
              <Ionicons name="chevron-forward" size={14} color={Colors.primary} />
            </View>
          </View>

          {/* Flavor pairing note for wild card */}
          {recipe.is_wild_card && recipe.flavor_pairing_note && (
            <View style={styles.flavorNote}>
              <Text style={styles.flavorNoteText}>✨ {recipe.flavor_pairing_note}</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    </RNAnimated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xl,
    marginHorizontal: Spacing.base,
    marginVertical: Spacing.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
    overflow: 'hidden',
  },
  rankBadge: {
    position: 'absolute',
    top: Spacing.md,
    left: Spacing.md,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  rankText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  favoriteBtn: {
    position: 'absolute',
    top: Spacing.md,
    right: Spacing.md,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  wildCardBanner: {
    backgroundColor: Colors.purpleLight,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.xs,
    alignItems: 'center',
  },
  wildCardText: {
    ...Typography.captionMedium,
    color: Colors.purple,
  },
  content: {
    padding: Spacing.base,
    paddingTop: Spacing.xl,
  },
  title: {
    ...Typography.h4,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  description: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
    lineHeight: 18,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  flag: { fontSize: 14 },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    flex: 1,
  },
  viewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewBtnText: {
    ...Typography.captionMedium,
    color: Colors.primary,
  },
  flavorNote: {
    marginTop: Spacing.md,
    padding: Spacing.md,
    backgroundColor: Colors.purpleLight,
    borderRadius: BorderRadius.md,
    borderLeftWidth: 3,
    borderLeftColor: Colors.purple,
  },
  flavorNoteText: {
    ...Typography.caption,
    color: Colors.purple,
    fontStyle: 'italic',
    lineHeight: 18,
  },
});
