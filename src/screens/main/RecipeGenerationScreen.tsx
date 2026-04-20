import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Animated as RNAnimated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Mascot from '../../components/mascot/Mascot';
import RecipeCard from '../../components/recipe/RecipeCard';
import Button from '../../components/common/Button';
import ProgressBar from '../../components/ui/ProgressBar';
import Badge from '../../components/ui/Badge';
import { Colors } from '../../styles/colors';
import { Typography } from '../../styles/typography';
import { Spacing, BorderRadius } from '../../styles/spacing';
import { GenerationMode } from '../../types/mode';
import { GeneratedRecipe } from '../../types/recipe';
import { generateRecipes } from '../../services/generation';
import { addFavorite, removeFavorite, isFavorited } from '../../services/favorites';
import { useAuth } from '../../context/AuthContext';
import { usePreferences } from '../../context/PreferencesContext';
import { useMascot } from '../../context/MascotContext';
import { useToast } from '../../context/ToastContext';

type Params = { ingredients: string[]; mode: GenerationMode };
type Props = {
  navigation: NativeStackNavigationProp<Record<string, object | undefined>>;
  route: RouteProp<{ RecipeGeneration: Params }, 'RecipeGeneration'>;
};

const MODE_BADGE_COLOR = { no_shopping: 'yellow', with_shopping: 'blue', surprise: 'purple' } as const;

const LOADING_STEPS_KEY = 'generation.loadingSteps';

export default function RecipeGenerationScreen({ navigation, route }: Props) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as 'fr' | 'en';
  const { user } = useAuth();
  const { preferences } = usePreferences();
  const { setState } = useMascot();
  const { showToast } = useToast();

  const { ingredients = [], mode = 'no_shopping' } = route.params ?? {};

  const [phase, setPhase] = useState<'loading' | 'results' | 'error'>('loading');
  const [recipes, setRecipes] = useState<GeneratedRecipe[]>([]);
  const [shoppingItems, setShoppingItems] = useState<unknown[]>([]);
  const [generationId, setGenerationId] = useState<string>();
  const [favoritedIds, setFavoritedIds] = useState<Set<string>>(new Set());
  const [loadingStep, setLoadingStep] = useState(0);
  const [fakeProgress, setFakeProgress] = useState(0);

  // Card entrance animations
  const cardAnims = useRef([0, 1, 2].map(() => new RNAnimated.Value(0))).current;

  const loadingSteps: string[] = t(LOADING_STEPS_KEY, { returnObjects: true }) as string[];

  useEffect(() => {
    setState('loading', t(`generation.loading.${mode}`));
    runGeneration();

    // Fake progress + step cycling
    const progressInterval = setInterval(() => {
      setFakeProgress(p => Math.min(p + 0.08, 0.92));
    }, 400);
    const stepInterval = setInterval(() => {
      setLoadingStep(s => (s + 1) % loadingSteps.length);
    }, 2000);

    return () => {
      clearInterval(progressInterval);
      clearInterval(stepInterval);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runGeneration = async () => {
    setPhase('loading');
    setFakeProgress(0);
    setLoadingStep(0);
    try {
      const result = await generateRecipes(
        ingredients, mode, preferences, lang, user?.id
      );
      setRecipes(result.recipes);
      setShoppingItems(result.shoppingItems ?? []);
      setGenerationId(result.generationId);
      setFakeProgress(1);

      setState('happy', t('generation.ready'), 2500);
      setPhase('results');

      // Animate cards in
      result.recipes.forEach((_, idx) => {
        RNAnimated.timing(cardAnims[idx], {
          toValue: 1,
          duration: 400,
          delay: idx * 200,
          useNativeDriver: true,
        }).start();
      });
    } catch (err) {
      setState('sad', t('errors.generationFailed'), 2000);
      showToast(t('errors.generationFailed'), 'error');
      setPhase('error');
    }
  };

  const handleFavorite = async (recipe: GeneratedRecipe) => {
    if (!recipe.id || !user?.id) return;
    const key = recipe.id;
    try {
      if (favoritedIds.has(key)) {
        await removeFavorite(user.id, key);
        setFavoritedIds(prev => { const s = new Set(prev); s.delete(key); return s; });
        showToast(t('favorites.removed'), 'info');
      } else {
        await addFavorite(user.id, key);
        setFavoritedIds(prev => new Set(prev).add(key));
        setState('celebration', t('mascot.favoriteAdded'), 2000);
        showToast(t('favorites.added'), 'success');
      }
    } catch {
      showToast(t('errors.generic'), 'error');
    }
  };

  const hasShoppingList = (mode === 'with_shopping' || mode === 'surprise') && shoppingItems.length > 0;

  if (phase === 'loading') {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.loadingContent}>
          <Mascot size="large" showBubble />
          <Text style={styles.loadingStep}>{loadingSteps[loadingStep]}</Text>
          <ProgressBar
            progress={fakeProgress}
            color={Colors.primary}
            height={6}
            style={styles.progressBar}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (phase === 'error') {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.errorContent}>
          <Mascot size="medium" overrideState="sad" />
          <Text style={styles.errorText}>{t('errors.generationFailed')}</Text>
          <Button title={t('errors.retry')} onPress={runGeneration} fullWidth />
          <Button
            title={t('common.back')}
            onPress={() => navigation.goBack()}
            variant="ghost"
            fullWidth
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Mascot size="small" showBubble />
          <Text style={styles.title}>{t('generation.title')}</Text>
          <Badge
            label={t(`generation.badge.${mode}`)}
            color={MODE_BADGE_COLOR[mode]}
          />
        </View>

        {/* Recipe cards */}
        {recipes.map((recipe, idx) => (
          <RecipeCard
            key={recipe.id ?? idx}
            recipe={recipe}
            mode={mode}
            onPress={() => (navigation as any).navigate('RecipeDetail', { recipe, mode })}
            onFavorite={() => handleFavorite(recipe)}
            isFavorited={recipe.id ? favoritedIds.has(recipe.id) : false}
            animStyle={{
              opacity: cardAnims[idx],
              transform: [{
                translateY: cardAnims[idx].interpolate({
                  inputRange: [0, 1],
                  outputRange: [30, 0],
                }),
              }],
            }}
          />
        ))}

        {/* Shopping list button */}
        {hasShoppingList && (
          <TouchableOpacity
            style={styles.shoppingBtn}
            onPress={() => (navigation as any).navigate('ShoppingList', {
              items: shoppingItems, generationId,
            })}
            activeOpacity={0.88}
          >
            <Text style={styles.shoppingBtnText}>
              🛒 {t('generation.viewShoppingList')}
            </Text>
          </TouchableOpacity>
        )}

        {/* Regenerate */}
        <Button
          title={t('generation.regenerate')}
          onPress={runGeneration}
          variant="outline"
          fullWidth
          style={styles.regenBtn}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  loadingContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
    gap: Spacing.xl,
  },
  loadingStep: {
    ...Typography.bodyMedium,
    color: Colors.textSecondary,
    textAlign: 'center',
    minHeight: 24,
  },
  progressBar: { width: '80%' },
  errorContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
    gap: Spacing.lg,
  },
  errorText: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  scroll: {
    paddingVertical: Spacing.lg,
    paddingBottom: Spacing['4xl'],
    gap: Spacing.sm,
  },
  header: {
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  title: { ...Typography.h2, color: Colors.textPrimary },
  shoppingBtn: {
    marginHorizontal: Spacing.base,
    marginTop: Spacing.sm,
    backgroundColor: Colors.green,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.base,
    alignItems: 'center',
    shadowColor: Colors.green,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  shoppingBtnText: {
    ...Typography.h4,
    color: Colors.white,
    fontSize: 16,
  },
  regenBtn: {
    marginHorizontal: Spacing.base,
    marginTop: Spacing.md,
  },
});
