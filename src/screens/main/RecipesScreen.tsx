import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable, Modal, Animated, ActivityIndicator,
} from 'react-native';
import { radius, typography, shadows } from '../../theme';
import { useColors } from '../../theme/useColors';
import ScreenHeader from '../../components/ui/ScreenHeader';
import Chip from '../../components/ui/Chip';
import Button from '../../components/ui/Button';
import {
  SparkleIcon, FlameIcon, ClockIcon, HeartIcon, StarIcon,
  ChevronRightIcon, BoltIcon,
} from '../../components/icons';
import { TabKey } from '../../components/ui/TabBar';
import { useApp, RecipeData } from '../../context/AppContext';
import RecipeDetailScreen from './RecipeDetailScreen';
import RecipeCover from '../../components/RecipeCover';
import { useToast } from '../../components/ui/Toast';
import { haptic } from '../../utils/haptics';

type Props = {
  onNavigate: (tab: TabKey) => void;
  onOpenAdd: (openCamera?: boolean) => void;
};

const FILTERS = ['Tout', 'Rapide', 'Végé', 'Facile', 'Moyen', 'Favoris'];
type SortKey = 'match' | 'score' | 'time';

export default function RecipesScreen({ onNavigate, onOpenAdd }: Props) {
  const colors = useColors();
  const { recipes, aiRecipes, favorites, toggleFavorite, ingredients, generateAIRecipes, generatingRecipes } = useApp();
  const toast = useToast();
  const [activeFilter, setActiveFilter] = useState('Tout');
  const [sortBy, setSortBy] = useState<SortKey>('match');
  const [showAI, setShowAI] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeData | null>(null);

  const sortLabel = { match: 'Match %', score: 'Score', time: 'Temps' }[sortBy];

  const cycleSort = () => {
    const opts: SortKey[] = ['match', 'score', 'time'];
    setSortBy(opts[(opts.indexOf(sortBy) + 1) % opts.length]);
  };

  const allRecipes = showAI && aiRecipes.length > 0
    ? [...aiRecipes, ...recipes]
    : recipes;

  const filtered = allRecipes.filter((r) => {
    if (activeFilter === 'Favoris') return favorites.has(r.id);
    if (activeFilter === 'Rapide') return r.time <= 20;
    if (activeFilter === 'Végé') return r.tag === 'Healthy' || r.tag === 'Végé';
    if (activeFilter === 'Facile') return r.difficulty === 'Facile';
    if (activeFilter === 'Moyen') return r.difficulty === 'Moyen';
    return true;
  }).sort((a, b) => {
    if (sortBy === 'time') return a.time - b.time;
    if (sortBy === 'score') return b.score - a.score;
    return b.match - a.match;
  });

  const bestMatch = filtered.find((r) => r.match > 0);

  const handleGenerate = async () => {
    if (generatingRecipes) return;
    if (ingredients.length === 0) {
      toast.warning('Ajoute d\'abord des ingrédients');
      onOpenAdd();
      return;
    }
    haptic('medium');
    try {
      await generateAIRecipes();
      setShowAI(true);
      toast.success('3 nouvelles recettes générées');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erreur de génération');
    }
  };

  const handleToggleFav = (id: string) => {
    const wasFav = favorites.has(id);
    haptic(wasFav ? 'light' : 'success');
    toggleFavorite(id);
  };

  const styles = React.useMemo(() => makeStyles(colors), [colors]);

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={{ paddingBottom: 160 }} showsVerticalScrollIndicator={false}>
      <ScreenHeader
        eyebrow="POUR CE SOIR"
        title="Recettes"
        subtitle={ingredients.length > 0
          ? `Basées sur tes ${ingredients.length} ingrédients`
          : 'Ajoute des ingrédients pour un meilleur match'}
      />

      {/* Generate card */}
      <View style={[styles.generateCard, shadows.colored(colors.ink)]}>
        <View style={styles.generateBg1} />
        <View style={styles.generateBg2} />
        <View style={styles.generateIcon}>
          <SparkleIcon size={22} color={colors.ink} strokeWidth={2.8} />
        </View>
        <Text style={styles.generateTitle}>{'Découvre ton plat\nle plus surprenant'}</Text>
        <Text style={styles.generateSub}>Flavor pairing + IA + tes ingrédients</Text>
        <View style={{ height: 16 }} />
        {generatingRecipes ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <ActivityIndicator color={colors.white} />
            <Text style={{ color: 'rgba(255,255,255,0.8)', fontWeight: '700' }}>Génération en cours…</Text>
          </View>
        ) : (
          <Button
            label={aiRecipes.length > 0 ? 'Regénérer avec l\'IA' : 'Générer avec l\'IA'}
            size="md"
            icon={<SparkleIcon size={18} color={colors.ink} strokeWidth={2.8} />}
            variant="secondary"
            fullWidth={false}
            style={{ alignSelf: 'flex-start' }}
            onPress={handleGenerate}
          />
        )}
        {aiRecipes.length > 0 && !generatingRecipes && (
          <Pressable onPress={() => setShowAI(!showAI)} style={{ marginTop: 10 }}>
            <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13, fontWeight: '700' }}>
              {showAI ? '↑ Masquer les recettes IA' : `↓ Voir ${aiRecipes.length} recettes IA générées`}
            </Text>
          </Pressable>
        )}
      </View>

      {/* Filters */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        {FILTERS.map((f) => (
          <Chip key={f} label={f} selected={activeFilter === f}
            onPress={() => setActiveFilter(f)} style={{ marginRight: 8 }} />
        ))}
      </ScrollView>

      {/* Section header */}
      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>
          {filtered.length} recette{filtered.length !== 1 ? 's' : ''}
          {showAI && aiRecipes.length > 0 ? ' (dont IA)' : ''}
        </Text>
        <Pressable style={styles.linkRow} onPress={cycleSort}>
          <Text style={styles.link}>Tri : {sortLabel}</Text>
          <ChevronRightIcon size={14} color={colors.primary} strokeWidth={3} />
        </Pressable>
      </View>

      {filtered.length === 0 && (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Aucune recette</Text>
          <Text style={styles.emptySubtitle}>
            {activeFilter === 'Favoris' ? 'Tu n\'as pas encore de favoris.' : 'Essaie un autre filtre.'}
          </Text>
        </View>
      )}

      <View style={styles.list}>
        {filtered.map((r) => (
          <RecipeBigCard
            key={r.id}
            recipe={r}
            isFavorite={favorites.has(r.id)}
            onToggleFavorite={() => handleToggleFav(r.id)}
            isAI={r.id.startsWith('ai_')}
            colors={colors}
            onPress={() => setSelectedRecipe(r)}
          />
        ))}
      </View>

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
    </ScrollView>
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
        <View style={{ height: 160, position: 'relative', overflow: 'hidden' }}>
          <RecipeCover recipe={recipe} height={160} />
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
        <View style={{ padding: 20 }}>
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
          {match > 0 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.paper, gap: 14 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 11, fontWeight: '800', color: colors.slate, letterSpacing: 0.3, textTransform: 'uppercase', marginBottom: 6 }}>
                  Ingrédients disponibles
                </Text>
                <View style={{ height: 6, backgroundColor: colors.paper, borderRadius: 999, overflow: 'hidden' }}>
                  <View style={{ height: 6, borderRadius: 999, width: `${match}%`, backgroundColor: matchColor }} />
                </View>
              </View>
              <Text style={{ fontSize: 18, fontWeight: '900', letterSpacing: -0.5, color: matchColor }}>{match}%</Text>
            </View>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
};

const makeStyles = (colors: ReturnType<typeof useColors>) => StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.snow },
  generateCard: {
    marginHorizontal: 20, marginTop: 4, backgroundColor: colors.ink,
    borderRadius: radius.xxl, padding: 22, overflow: 'hidden',
  },
  generateBg1: {
    position: 'absolute', width: 200, height: 200, borderRadius: 200,
    backgroundColor: colors.primary, opacity: 0.25, top: -80, right: -50,
  },
  generateBg2: {
    position: 'absolute', width: 140, height: 140, borderRadius: 140,
    backgroundColor: colors.accent, opacity: 0.18, bottom: -60, left: -40,
  },
  generateIcon: {
    width: 42, height: 42, borderRadius: 14, backgroundColor: colors.warning,
    alignItems: 'center', justifyContent: 'center', marginBottom: 14,
  },
  generateTitle: { ...typography.h1, color: colors.white, fontSize: 26, lineHeight: 30 },
  generateSub: { ...typography.caption, color: 'rgba(255,255,255,0.7)', marginTop: 8 },
  filters: { paddingHorizontal: 20, paddingVertical: 20 },
  sectionRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, marginBottom: 12,
  },
  sectionTitle: { ...typography.h3, color: colors.ink },
  linkRow: { flexDirection: 'row', alignItems: 'center' },
  link: { ...typography.caption, color: colors.primary, marginRight: 2, fontWeight: '800' },
  emptyState: { alignItems: 'center', padding: 40 },
  emptyTitle: { ...typography.h2, color: colors.ink, marginBottom: 8 },
  emptySubtitle: { ...typography.body, color: colors.slate, textAlign: 'center' },
  list: { paddingHorizontal: 20, gap: 16 },
});
