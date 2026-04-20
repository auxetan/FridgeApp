import React, { useRef, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable, Animated, RefreshControl,
} from 'react-native';
import { radius, typography, shadows } from '../../theme';
import { useColors } from '../../theme/useColors';
import ChefFridge from '../../components/mascot/ChefFridge';
import SpeechBubble from '../../components/ui/SpeechBubble';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Chip from '../../components/ui/Chip';
import {
  CameraIcon, SparkleIcon, BoltIcon, FlameIcon, LeafIcon,
  ChevronRightIcon, ClockIcon, StarIcon,
} from '../../components/icons';
import { TabKey } from '../../components/ui/TabBar';
import { useApp, RecipeData, Ingredient } from '../../context/AppContext';
import { getDailyTip, DailyTip, getMealTime } from '../../utils/dailyTips';
import { streakLabel } from '../../utils/cookingStats';
import RecipeCover from '../../components/RecipeCover';
import { haptic } from '../../utils/haptics';

type Props = {
  onNavigate: (tab: TabKey) => void;
  onOpenAdd: (openCamera?: boolean) => void;
};

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Bonjour';
  if (h < 18) return 'Bon après-midi';
  return 'Bonsoir';
}

function getMascotMessage(count: number, expiring: number, streak: number) {
  // Celebrate streaks first — strongest signal of engagement.
  if (streak >= 3) {
    return `${streak} jours d'affilée 🔥\nBravo, on continue ?`;
  }
  if (count === 0) return 'Ton frigo est vide.\nAjoute des ingrédients !';
  if (expiring > 0) return `${expiring} ingrédient${expiring > 1 ? 's' : ''} à utiliser vite.\nOn cuisine ?`;

  // Meal-time-aware prompt.
  const meal = getMealTime();
  const mealPrompt = {
    breakfast: 'On prépare quoi pour le petit-déj ?',
    lunch: 'On cuisine quoi à midi ?',
    afternoon: 'Un goûter en tête ?',
    dinner: 'On cuisine quoi ce soir ?',
    late: 'Un petit en-cas avant dodo ?',
  }[meal];
  return `${count} ingrédient${count > 1 ? 's' : ''} dispo.\n${mealPrompt}`;
}

export default function HomeScreen({ onNavigate, onOpenAdd }: Props) {
  const colors = useColors();
  const { user, ingredients, recipes, favorites, toggleFavorite, cookingStreak } = useApp();
  const [refreshing, setRefreshing] = useState(false);

  const expiring = React.useMemo(() => ingredients.filter((i) => i.expiresIn <= 2), [ingredients]);
  const topRecipes = React.useMemo(() => recipes.slice(0, 3), [recipes]);
  const firstName = user?.name.split(' ')[0] ?? '';

  const tip = React.useMemo<DailyTip>(
    () => getDailyTip({
      ingredientCount: ingredients.length,
      expiringCount: expiring.length,
      cookingStreak,
    }),
    [ingredients.length, expiring.length, cookingStreak],
  );

  const onTipPress = () => {
    switch (tip.action) {
      case 'recipes': return onNavigate('recipes');
      case 'fridge':  return onNavigate('fridge');
      case 'add':     return onOpenAdd();
      default:        return;
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    haptic('light');
    await new Promise((r) => setTimeout(r, 400));
    setRefreshing(false);
  }, []);

  const styles = React.useMemo(() => makeStyles(colors), [colors]);

  return (
    <ScrollView
      style={styles.wrap}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }
    >
      {/* Top bar */}
      <View style={styles.topBar}>
        <View style={{ flex: 1 }}>
          <Text style={styles.hello}>{getGreeting()}</Text>
          <Text style={styles.username}>{firstName}</Text>
        </View>
        {cookingStreak > 0 && (
          <View style={styles.streakPill}>
            <FlameIcon size={14} color={colors.primary} strokeWidth={2.8} />
            <Text style={styles.streakPillText}>{streakLabel(cookingStreak)}</Text>
          </View>
        )}
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{(firstName[0] ?? '?').toUpperCase()}</Text>
        </View>
      </View>

      {/* Hero */}
      <View style={styles.hero}>
        <View style={styles.heroBg} />
        <SpeechBubble text={getMascotMessage(ingredients.length, expiring.length, cookingStreak)} />
        <View style={{ marginTop: -10 }}>
          <ChefFridge size={240} />
        </View>
        <View style={styles.heroCta}>
          <Button
            label="Génère une recette"
            icon={<SparkleIcon size={20} color={colors.white} strokeWidth={2.6} />}
            iconRight={<ChevronRightIcon size={18} color={colors.white} strokeWidth={2.8} />}
            size="lg"
            onPress={() => onNavigate('recipes')}
          />
          <View style={{ height: 10 }} />
          <Button
            label="Scanne ton frigo"
            icon={<CameraIcon size={20} color={colors.ink} strokeWidth={2.6} />}
            variant="ghost"
            size="md"
            onPress={() => onOpenAdd(true)}
          />
        </View>
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <StatCard label="Ingrédients" value={String(ingredients.length)} tone="primary"
          icon={<LeafIcon size={18} color={colors.white} strokeWidth={2.6} />}
          onPress={() => onNavigate('fridge')} />
        <StatCard label="Bientôt" value={String(expiring.length)} tone="warning"
          icon={<ClockIcon size={18} color={colors.warningInk} strokeWidth={2.6} />}
          onPress={() => onNavigate('fridge')} />
        <StatCard label="Favoris" value={String(favorites.size)} tone="accent"
          icon={<StarIcon size={18} color={colors.white} strokeWidth={2.6} filled />}
          onPress={() => onNavigate('recipes')} />
      </View>

      {/* Recipes */}
      <View style={styles.sectionHead}>
        <View>
          <Text style={styles.sectionEyebrow}>Pour toi</Text>
          <Text style={styles.sectionTitle}>À cuisiner maintenant</Text>
        </View>
        <Pressable style={styles.linkRow} onPress={() => onNavigate('recipes')}>
          <Text style={styles.link}>Tout voir</Text>
          <ChevronRightIcon size={16} color={colors.primary} strokeWidth={3} />
        </Pressable>
      </View>

      {topRecipes.length === 0 ? (
        <Card style={{ marginHorizontal: 16 }} padding={20}>
          <Text style={{ ...typography.body, color: colors.slate, textAlign: 'center' }}>
            Ajoute des ingrédients pour voir des recettes suggérées.
          </Text>
          <View style={{ height: 12 }} />
          <Button label="Ajouter des ingrédients" variant="ghost" size="md" onPress={() => onOpenAdd()} />
        </Card>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.recipeScroll}>
          {topRecipes.map((r) => (
            <RecipeCard key={r.id} recipe={r} isFav={favorites.has(r.id)}
              onPress={() => onNavigate('recipes')} onFav={() => toggleFavorite(r.id)}
              colors={colors} />
          ))}
        </ScrollView>
      )}

      {/* Fridge preview */}
      <View style={styles.sectionHead}>
        <View>
          <Text style={styles.sectionEyebrow}>Inventaire</Text>
          <Text style={styles.sectionTitle}>Dans ton frigo</Text>
        </View>
        <Pressable style={styles.linkRow} onPress={() => onNavigate('fridge')}>
          <Text style={styles.link}>Gérer</Text>
          <ChevronRightIcon size={16} color={colors.primary} strokeWidth={3} />
        </Pressable>
      </View>

      {ingredients.length === 0 ? (
        <Pressable style={styles.emptyFridge} onPress={() => onOpenAdd()}>
          <Text style={styles.emptyFridgeText}>+ Ajouter mes premiers ingrédients</Text>
        </Pressable>
      ) : (
        <View style={styles.ingredientGrid}>
          {ingredients.slice(0, 6).map((ing) => (
            <IngredientTile key={ing.id} ing={ing} onPress={() => onNavigate('fridge')} colors={colors} />
          ))}
        </View>
      )}

      {/* Tip */}
      <Card tone="dark" style={{ marginTop: 24, marginHorizontal: 16 }} padding={22}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
          <View style={styles.tipBadge}>
            <BoltIcon size={18} color={colors.ink} strokeWidth={2.8} />
          </View>
          <Text style={styles.tipEyebrow}>ASTUCE DU JOUR</Text>
        </View>
        <Text style={styles.tipTitle}>{tip.title}</Text>
        {tip.cta && tip.action && tip.action !== 'none' && (
          <>
            <View style={{ height: 16 }} />
            <Button
              label={tip.cta}
              variant="primary"
              size="md"
              iconRight={<ChevronRightIcon size={18} color={colors.white} strokeWidth={3} />}
              fullWidth={false}
              onPress={onTipPress}
            />
          </>
        )}
      </Card>

      <View style={{ height: 140 }} />
    </ScrollView>
  );
}

const StatCard: React.FC<{
  label: string; value: string;
  tone: 'primary' | 'accent' | 'warning';
  icon: React.ReactNode; onPress: () => void;
}> = ({ label, value, tone, icon, onPress }) => {
  const colors = useColors();
  const palette = {
    primary: { bg: colors.primary, fg: colors.white, sub: 'rgba(255,255,255,0.85)' },
    accent: { bg: colors.accent, fg: colors.white, sub: 'rgba(255,255,255,0.85)' },
    warning: { bg: colors.warning, fg: colors.warningInk, sub: colors.warningInk },
  }[tone];
  return (
    <Pressable onPress={onPress}
      style={({ pressed }) => [{ flex: 1, padding: 16, borderRadius: radius.xl, alignItems: 'flex-start', backgroundColor: palette.bg }, pressed && { opacity: 0.85 }]}>
      <View style={{ marginBottom: 10, backgroundColor: 'rgba(255,255,255,0.22)', padding: 8, borderRadius: 12 }}>{icon}</View>
      <Text style={{ fontSize: 28, fontWeight: '900', letterSpacing: -1, color: palette.fg }}>{value}</Text>
      <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: -0.1, marginTop: 2, color: palette.sub }}>{label}</Text>
    </Pressable>
  );
};

const RecipeCard: React.FC<{
  recipe: RecipeData; isFav: boolean;
  onPress: () => void; onFav: () => void;
  colors: ReturnType<typeof useColors>;
}> = ({ recipe, isFav, onPress, colors }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const press = (to: number) =>
    Animated.spring(scale, { toValue: to, useNativeDriver: true, speed: 30, bounciness: 8 }).start();

  const matchColor = recipe.match >= 70 ? colors.accent : recipe.match >= 40 ? colors.warning : colors.mist;

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable onPressIn={() => press(0.97)} onPressOut={() => press(1)} onPress={onPress}
        style={[{ width: 200, backgroundColor: colors.white, borderRadius: radius.xl, marginRight: 14, overflow: 'hidden' }, shadows.md]}>
        <View style={{ height: 96, position: 'relative', overflow: 'hidden' }}>
          <RecipeCover recipe={recipe} height={96} />
          <View style={{ position: 'absolute', top: 10, right: 10 }}>
            <Chip label={recipe.tag} tone={recipe.tagTone} selected />
          </View>
        </View>
        <View style={{ padding: 14 }}>
        <Text style={{ ...typography.title, color: colors.ink, minHeight: 44 }} numberOfLines={2}>{recipe.title}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
          <ClockIcon size={14} color={colors.slate} strokeWidth={2.6} />
          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.slate, marginLeft: 4 }}>{recipe.time} min</Text>
          <View style={{ width: 3, height: 3, borderRadius: 2, backgroundColor: colors.cloud, marginHorizontal: 6 }} />
          <FlameIcon size={14} color={colors.primary} strokeWidth={2.6} />
          <Text style={{ fontSize: 12, fontWeight: '800', color: colors.primary, marginLeft: 4 }}>{recipe.score}</Text>
          <View style={{ width: 3, height: 3, borderRadius: 2, backgroundColor: colors.cloud, marginHorizontal: 6 }} />
          <Text style={{ fontSize: 12, fontWeight: '800', color: matchColor }}>{recipe.match}%</Text>
        </View>
        </View>
      </Pressable>
    </Animated.View>
  );
};

const IngredientTile: React.FC<{
  ing: Ingredient; onPress: () => void; colors: ReturnType<typeof useColors>;
}> = ({ ing, onPress, colors }) => {
  const isExpiring = ing.expiresIn <= 2;
  return (
    <Pressable onPress={onPress}
      style={({ pressed }) => [
        { width: '48.5%', flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, padding: 12, borderRadius: radius.lg, gap: 10 },
        shadows.sm,
        pressed && { opacity: 0.8 },
      ]}>
      <View style={{ width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper }}>
        <Text style={{ fontSize: 22 }}>🥗</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ ...typography.bodyBold, color: colors.ink }} numberOfLines={1}>{ing.name}</Text>
        <Text style={{ fontSize: 12, fontWeight: '600', color: colors.slate }}>{ing.qty}</Text>
      </View>
      {isExpiring && (
        <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: colors.white, fontWeight: '900', fontSize: 13 }}>!</Text>
        </View>
      )}
    </Pressable>
  );
};

const makeStyles = (colors: ReturnType<typeof useColors>) => StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.snow },
  content: { paddingTop: 12 },
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8,
  },
  hello: { ...typography.caption, color: colors.slate },
  username: { ...typography.h2, color: colors.ink },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.white, fontSize: 16, fontWeight: '900' },
  streakPill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: colors.primaryLight, paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: radius.pill, marginRight: 10,
  },
  streakPillText: { fontSize: 12, fontWeight: '900', color: colors.primary },
  hero: {
    marginHorizontal: 16, marginTop: 8, marginBottom: 8,
    borderRadius: radius.xxl, paddingTop: 20, paddingBottom: 20,
    paddingHorizontal: 20, alignItems: 'center',
    backgroundColor: colors.primaryLight, overflow: 'hidden',
  },
  heroBg: {
    position: 'absolute', width: 340, height: 340, borderRadius: 200,
    backgroundColor: 'rgba(255,91,62,0.08)', top: -120, right: -120,
  },
  heroCta: { width: '100%', marginTop: 8 },
  statsRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 10, marginTop: 16 },
  sectionHead: {
    flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between',
    paddingHorizontal: 20, marginTop: 28, marginBottom: 12,
  },
  sectionEyebrow: { ...typography.tiny, color: colors.primary, textTransform: 'uppercase', marginBottom: 2 },
  sectionTitle: { ...typography.h2, color: colors.ink },
  linkRow: { flexDirection: 'row', alignItems: 'center' },
  link: { ...typography.caption, color: colors.primary, marginRight: 2, fontWeight: '800' },
  recipeScroll: { paddingHorizontal: 16, paddingBottom: 4, gap: 14 },
  ingredientGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, gap: 10 },
  emptyFridge: {
    marginHorizontal: 16, padding: 20, borderRadius: radius.xl,
    borderWidth: 2, borderColor: colors.primaryLight, borderStyle: 'dashed', alignItems: 'center',
  },
  emptyFridgeText: { ...typography.bodyBold, color: colors.primary },
  tipBadge: { width: 34, height: 34, borderRadius: 12, backgroundColor: colors.warning, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  tipEyebrow: { ...typography.tiny, color: colors.warning, textTransform: 'uppercase' },
  tipTitle: { ...typography.h3, color: colors.white },
});
