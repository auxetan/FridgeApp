import React, { useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable, Animated, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { radius, typography, shadows } from '../../theme';
import { useColors } from '../../theme/useColors';
import Chip from '../../components/ui/Chip';
import {
  CloseIcon, ClockIcon, FlameIcon, StarIcon, HeartIcon,
} from '../../components/icons';
import { useApp, RecipeData } from '../../context/AppContext';
import RecipeDetailScreen from './RecipeDetailScreen';
import RecipeCover from '../../components/RecipeCover';

type Props = {
  onClose: () => void;
};

export default function FavoritesScreen({ onClose }: Props) {
  const colors = useColors();
  const { favorites, toggleFavorite, getFavoriteRecipes } = useApp();
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeData | null>(null);

  const favRecipes = getFavoriteRecipes();
  const styles = React.useMemo(() => makeStyles(colors), [colors]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={onClose} style={styles.iconBtn}>
          <CloseIcon size={22} color={colors.ink} strokeWidth={2.6} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerEyebrow}>MES FAVORIS</Text>
          <Text style={styles.headerTitle}>
            {favRecipes.length} recette{favRecipes.length !== 1 ? 's' : ''}
          </Text>
        </View>
        <View style={[styles.heartPill, { backgroundColor: colors.dangerLight }]}>
          <HeartIcon size={16} color={colors.danger} strokeWidth={2.6} filled />
          <Text style={[styles.heartCount, { color: colors.danger }]}>{favorites.size}</Text>
        </View>
      </View>

      {favRecipes.length === 0 ? (
        <View style={styles.empty}>
          <View style={[styles.emptyIcon, { backgroundColor: colors.primaryLight }]}>
            <HeartIcon size={36} color={colors.primary} strokeWidth={2.4} />
          </View>
          <Text style={styles.emptyTitle}>Aucun favori pour le moment</Text>
          <Text style={styles.emptySub}>
            Appuie sur le cœur d'une recette pour la garder ici pour toujours.
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        >
          {favRecipes.map((r) => (
            <RecipeBigCard
              key={r.id}
              recipe={r}
              isFavorite={favorites.has(r.id)}
              onToggleFavorite={() => toggleFavorite(r.id)}
              isAI={r.id.startsWith('ai_')}
              colors={colors}
              onPress={() => setSelectedRecipe(r)}
            />
          ))}
        </ScrollView>
      )}

      <Modal
        visible={selectedRecipe !== null}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSelectedRecipe(null)}
      >
        {selectedRecipe && (
          <RecipeDetailScreen
            recipe={selectedRecipe}
            onClose={() => setSelectedRecipe(null)}
          />
        )}
      </Modal>
    </SafeAreaView>
  );
}

const RecipeBigCard: React.FC<{
  recipe: RecipeData;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onPress: () => void;
  isAI: boolean;
  colors: ReturnType<typeof useColors>;
}> = ({ recipe, isFavorite, onToggleFavorite, onPress, isAI, colors }) => {
  const { title, subtitle, time, score, difficulty, tag, tagTone, match } = recipe;
  const scale = useRef(new Animated.Value(1)).current;
  const press = (to: number) =>
    Animated.spring(scale, { toValue: to, useNativeDriver: true, speed: 30, bounciness: 6 }).start();

  const matchColor = match >= 70 ? colors.accent : match >= 40 ? colors.warning : colors.mist;

  return (
    <Animated.View style={[{ backgroundColor: colors.white, borderRadius: radius.xxl, overflow: 'hidden' }, shadows.md, { transform: [{ scale }] }]}>
      <Pressable onPressIn={() => press(0.98)} onPressOut={() => press(1)} onPress={onPress}>
        <View style={{ height: 140, position: 'relative', overflow: 'hidden' }}>
          <RecipeCover recipe={recipe} height={140} />
          <View style={{ position: 'absolute', top: 14, left: 14, flexDirection: 'row', gap: 6 }}>
            <Chip label={tag} tone={tagTone} selected />
            {isAI && <Chip label="IA" tone="primary" selected />}
          </View>
          <View style={{ position: 'absolute', top: 14, right: 14 }}>
            <Pressable
              onPress={(e) => { e.stopPropagation?.(); onToggleFavorite(); }}
              style={({ pressed }) => [
                { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...shadows.sm },
                pressed && { opacity: 0.7 },
              ]}
            >
              <HeartIcon size={20} color={isFavorite ? colors.danger : colors.ink}
                strokeWidth={2.4} filled={isFavorite} />
            </Pressable>
          </View>
          {match > 0 && (
            <View style={{ position: 'absolute', bottom: 14, right: 14, backgroundColor: matchColor, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill }}>
              <Text style={{ fontSize: 11, fontWeight: '900', color: colors.white }}>{match}%</Text>
            </View>
          )}
        </View>
        <View style={{ padding: 18 }}>
          <Text style={{ ...typography.h3, color: colors.ink }}>{title}</Text>
          <Text style={{ ...typography.body, color: colors.slate, marginTop: 4 }}>{subtitle}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <ClockIcon size={14} color={colors.slate} strokeWidth={2.6} />
              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.slate }}>{time} min</Text>
            </View>
            <View style={{ width: 3, height: 3, borderRadius: 2, backgroundColor: colors.cloud, marginHorizontal: 10 }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <FlameIcon size={14} color={colors.primary} strokeWidth={2.6} />
              <Text style={{ fontSize: 12, fontWeight: '800', color: colors.primary }}>{score}/100</Text>
            </View>
            <View style={{ width: 3, height: 3, borderRadius: 2, backgroundColor: colors.cloud, marginHorizontal: 10 }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <StarIcon size={14} color={colors.warning} strokeWidth={2.6} filled />
              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.slate }}>{difficulty}</Text>
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
};

const makeStyles = (colors: ReturnType<typeof useColors>) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.snow },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 12, gap: 12,
  },
  iconBtn: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center',
  },
  headerEyebrow: {
    ...typography.tiny, color: colors.slate, textTransform: 'uppercase',
  },
  headerTitle: { ...typography.h2, color: colors.ink, marginTop: 2 },
  heartPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999,
  },
  heartCount: { fontSize: 13, fontWeight: '900' },
  list: { padding: 20, gap: 16, paddingBottom: 40 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
  emptyIcon: {
    width: 88, height: 88, borderRadius: 28,
    alignItems: 'center', justifyContent: 'center',
  },
  emptyTitle: { ...typography.h2, color: colors.ink, textAlign: 'center', marginTop: 8 },
  emptySub: { ...typography.body, color: colors.slate, textAlign: 'center' },
});
