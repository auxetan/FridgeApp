import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { radius, typography, shadows, colors as baseColors } from '../../theme';
import { useColors } from '../../theme/useColors';
import Button from '../../components/ui/Button';
import Chip from '../../components/ui/Chip';
import {
  CloseIcon,
  ClockIcon,
  FlameIcon,
  StarIcon,
  HeartIcon,
  CheckIcon,
  BasketIcon,
  SparkleIcon,
  PlusIcon,
  ChevronLeftIcon,
} from '../../components/icons';
import { useApp, RecipeData, RecipeDetailData, RecipeDetailIngredient } from '../../context/AppContext';
import { chatCompletion } from '../../services/openai';
import { fetchCachedDetail, putCachedDetail } from '../../services/recipeCache';
import RecipeCover from '../../components/RecipeCover';
import { useToast } from '../../components/ui/Toast';
import { haptic } from '../../utils/haptics';

type Props = {
  recipe: RecipeData;
  onClose: () => void;
};

// Normalize raw LLM ingredient rows into our shape.
function normalizeIngredient(raw: unknown): RecipeDetailIngredient | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const name = typeof r.name === 'string' ? r.name : '';
  if (!name.trim()) return null;
  const qtyRaw = r.qty ?? r.quantity ?? 1;
  const qty = typeof qtyRaw === 'number' ? qtyRaw : parseFloat(String(qtyRaw)) || 1;
  const unit = typeof r.unit === 'string' ? r.unit : '';
  return { name: name.trim(), qty, unit };
}

export default function RecipeDetailScreen({ recipe, onClose }: Props) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const {
    ingredients, favorites, toggleFavorite, addToShoppingList, shoppingList,
    getCachedRecipeDetail, cacheRecipeDetail,
    user, markRecipeCooked, hasCookedRecipe,
  } = useApp();
  const toast = useToast();

  // Compute missing ingredients from the recipe.matchIngredients the user doesn't have.
  const missing = useMemo(() => {
    const userNames = ingredients.map((i) => i.name.toLowerCase());
    return recipe.matchIngredients.filter(
      (m) => !userNames.some((u) => u.includes(m.toLowerCase()) || m.toLowerCase().includes(u))
    );
  }, [ingredients, recipe.matchIngredients]);

  const gateNeeded = missing.length > 0;
  const [unlocked, setUnlocked] = useState(!gateNeeded);

  // Seed detail from the persistent cache so returning to a recipe while
  // cooking (even after closing the app) doesn't refetch from the LLM.
  const cachedInitial = getCachedRecipeDetail(recipe.id);
  const [detail, setDetail] = useState<RecipeDetailData | null>(cachedInitial);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [servings, setServings] = useState(cachedInitial?.servings ?? user?.householdSize ?? 4);
  const [doneSteps, setDoneSteps] = useState<Set<number>>(new Set());
  const [justCooked, setJustCooked] = useState(false);
  const hasCooked = hasCookedRecipe(recipe.id) || justCooked;

  const isFav = favorites.has(recipe.id);

  const handleMarkCooked = async () => {
    haptic('success');
    await markRecipeCooked(recipe.id);
    setJustCooked(true);
    toast.success(`Bravo ! "${recipe.title}" cuisiné ✨`);
  };

  // Fetch once unlocked. Deps are kept minimal (unlocked + recipe.id) so the
  // effect doesn't re-run on our own setLoadingDetail calls — that caused the
  // prior "infinite spinner" bug.
  useEffect(() => {
    if (!unlocked || detail) return;
    let cancelled = false;
    setLoadingDetail(true);
    setDetailError(null);
    (async () => {
      try {
        // Shared cache hit: skip the LLM entirely if any user already generated
        // this exact recipe (title + match_ingredients).
        const shared = await fetchCachedDetail(recipe.title, recipe.matchIngredients);
        if (shared) {
          if (cancelled) return;
          setDetail(shared);
          setServings(shared.servings);
          cacheRecipeDetail(recipe, shared).catch(() => {});
          return;
        }

        const raw = await chatCompletion([
          {
            role: 'system',
            content:
              "Tu es un chef français professionnel. Tu rédiges des recettes précises, complètes et éprouvées, utilisables par un amateur. Réponds UNIQUEMENT en JSON valide, sans markdown.",
          },
          {
            role: 'user',
            content:
              `Recette : "${recipe.title}". Sous-titre : "${recipe.subtitle}". ` +
              `Ingrédients principaux attendus : ${recipe.matchIngredients.join(', ')}.\n\n` +
              `RÈGLES STRICTES :\n` +
              `1. Liste TOUS les ingrédients nécessaires, y compris les assaisonnements (sel, poivre, huile d'olive, beurre, eau, etc.). N'en oublie AUCUN.\n` +
              `2. Chaque ingrédient a une quantité numérique et une unité précise : "g", "kg", "ml", "cl", "L", "pièce", "c. à soupe", "c. à café", "pincée", "gousse", "feuille".\n` +
              `3. Les étapes sont détaillées et numérotées : précise les durées (en minutes), les températures (four en °C, feu doux/moyen/vif), les actions ("émincer", "faire suer", "déglacer"), et les indices visuels ("jusqu'à coloration dorée", "jusqu'à ce que le liquide ait réduit de moitié").\n` +
              `4. Entre 7 et 12 étapes. Impératif à la 2ᵉ personne du pluriel ("Épluchez", "Faites revenir").\n` +
              `5. N'oublie aucune étape préliminaire importante (préchauffer le four, saler l'eau, chauffer la matière grasse).\n` +
              `6. Par défaut, la recette est pour 4 personnes.\n\n` +
              `Format JSON EXACT :\n` +
              `{\n` +
              `  "servings": 4,\n` +
              `  "ingredients": [\n` +
              `    {"name": "oignon", "qty": 2, "unit": "pièce"},\n` +
              `    {"name": "huile d'olive", "qty": 2, "unit": "c. à soupe"},\n` +
              `    {"name": "sel", "qty": 1, "unit": "pincée"}\n` +
              `  ],\n` +
              `  "steps": [\n` +
              `    "Épluchez et émincez finement les oignons.",\n` +
              `    "Faites chauffer l'huile d'olive dans une sauteuse à feu moyen pendant 1 minute."\n` +
              `  ],\n` +
              `  "tip": "Astuce du chef en une phrase (optionnel)"\n` +
              `}`,
          },
        ]);
        if (cancelled) return;
        const parsed = JSON.parse(raw);
        const normIngs = Array.isArray(parsed.ingredients)
          ? (parsed.ingredients.map(normalizeIngredient).filter(Boolean) as RecipeDetailIngredient[])
          : [];
        const steps = Array.isArray(parsed.steps)
          ? parsed.steps.map((s: unknown) => String(s)).filter((s: string) => s.trim().length > 0)
          : [];
        const s = typeof parsed.servings === 'number' && parsed.servings > 0 ? parsed.servings : 4;
        if (normIngs.length === 0 || steps.length === 0) {
          throw new Error('Réponse vide');
        }
        const fresh: RecipeDetailData = {
          servings: s,
          ingredients: normIngs,
          steps,
          tip: typeof parsed.tip === 'string' ? parsed.tip : undefined,
        };
        setDetail(fresh);
        setServings(s);
        // Local cache (7-day TTL for regular recipes, forever for favorites).
        cacheRecipeDetail(recipe, fresh).catch(() => {});
        // Shared server cache — next user asking for the same recipe gets it
        // for free. Best-effort, silently ignored if not authenticated.
        putCachedDetail(recipe.title, recipe.subtitle, recipe.matchIngredients, fresh).catch(() => {});
      } catch (e) {
        if (!cancelled) {
          const msg = e instanceof Error ? e.message : '';
          setDetailError(
            msg.includes('API key')
              ? 'Clé OpenAI manquante. Vérifie EXPO_PUBLIC_OPENAI_API_KEY.'
              : msg.includes('expiré')
              ? 'La requête a expiré. Réessaie.'
              : "Impossible de charger la recette. Réessaie."
          );
        }
      } finally {
        // Always clear the spinner, even on cancellation — otherwise a
        // re-render during the in-flight request leaves it stuck forever.
        setLoadingDetail(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [unlocked, recipe.id, detail]);

  const toggleStep = (idx: number) =>
    setDoneSteps((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });

  const handleAddMissingAndContinue = async () => {
    await addToShoppingList(missing.map((name) => ({ name, fromRecipe: recipe.id })));
    Alert.alert(
      'Ajouté à ta liste de courses',
      `${missing.length} ingrédient${missing.length > 1 ? 's' : ''} ajouté${missing.length > 1 ? 's' : ''} à ta liste.`,
    );
    setUnlocked(true);
  };

  const alreadyInShopping = (name: string) =>
    shoppingList.some((s) => s.name.toLowerCase() === name.toLowerCase());

  // ── GATE view: missing ingredients ──
  if (!unlocked) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <Pressable onPress={onClose} style={styles.iconBtn}>
            <CloseIcon size={22} color={c.ink} strokeWidth={2.6} />
          </Pressable>
          <Text style={styles.headerTitle} numberOfLines={1}>{recipe.title}</Text>
          <View style={{ width: 44 }} />
        </View>

        <ScrollView contentContainerStyle={styles.gateScroll}>
          <View style={[styles.gateHero, { backgroundColor: c.primaryLight }]}>
            <View style={[styles.gateIcon, { backgroundColor: c.primary }]}>
              <BasketIcon size={28} color="#FFFFFF" strokeWidth={2.6} />
            </View>
            <Text style={styles.gateTitle}>Il te manque {missing.length} ingrédient{missing.length > 1 ? 's' : ''}</Text>
            <Text style={styles.gateSub}>
              Pour préparer « {recipe.title} », ajoute ces produits à ta liste de courses puis lance-toi.
            </Text>
          </View>

          <View style={styles.missingList}>
            {missing.map((name, i) => {
              const already = alreadyInShopping(name);
              return (
                <View key={i} style={styles.missingRow}>
                  <View style={[styles.missingDot, { backgroundColor: c.warning }]} />
                  <Text style={styles.missingName}>{name}</Text>
                  {already ? (
                    <View style={[styles.pill, { backgroundColor: c.accentLight }]}>
                      <CheckIcon size={12} color={c.accent} strokeWidth={3} />
                      <Text style={[styles.pillText, { color: c.accent }]}>Sur la liste</Text>
                    </View>
                  ) : (
                    <View style={[styles.pill, { backgroundColor: c.paper }]}>
                      <PlusIcon size={12} color={c.slate} strokeWidth={2.8} />
                      <Text style={[styles.pillText, { color: c.slate }]}>À ajouter</Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>

          <View style={{ paddingHorizontal: 20, gap: 10, marginTop: 20 }}>
            <Button
              label="Ajouter à ma liste et continuer"
              size="lg"
              icon={<BasketIcon size={20} color="#FFFFFF" strokeWidth={2.8} />}
              onPress={handleAddMissingAndContinue}
            />
            <Pressable onPress={() => setUnlocked(true)} style={styles.skipRow}>
              <Text style={styles.skipText}>J'ai déjà tout — voir la recette</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ── DETAIL view ──
  const baseServings = detail?.servings ?? 2;
  const mult = detail ? servings / baseServings : 1;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={gateNeeded ? () => setUnlocked(false) : onClose} style={styles.iconBtn}>
          {gateNeeded ? (
            <ChevronLeftIcon size={22} color={c.ink} strokeWidth={2.6} />
          ) : (
            <CloseIcon size={22} color={c.ink} strokeWidth={2.6} />
          )}
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>{recipe.title}</Text>
        <Pressable onPress={() => toggleFavorite(recipe.id)} style={styles.iconBtn}>
          <HeartIcon size={22} color={isFav ? c.danger : c.ink} strokeWidth={2.4} filled={isFav} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={styles.hero}>
          <RecipeCover recipe={recipe} height={180} />
          <View style={{ position: 'absolute', top: 14, left: 14, flexDirection: 'row', gap: 6 }}>
            <Chip label={recipe.tag} tone={recipe.tagTone} selected />
            {recipe.id.startsWith('ai_') && <Chip label="IA" tone="primary" selected />}
          </View>
        </View>

        {/* Meta */}
        <View style={styles.metaWrap}>
          <Text style={styles.title}>{recipe.title}</Text>
          <Text style={styles.subtitle}>{recipe.subtitle}</Text>

          <View style={styles.metaRow}>
            <View style={[styles.metaChip, { backgroundColor: c.primaryLight }]}>
              <ClockIcon size={14} color={c.primary} strokeWidth={2.6} />
              <Text style={[styles.metaText, { color: c.primary }]}>{recipe.time} min</Text>
            </View>
            <View style={[styles.metaChip, { backgroundColor: c.primaryLight }]}>
              <FlameIcon size={14} color={c.primary} strokeWidth={2.6} />
              <Text style={[styles.metaText, { color: c.primary }]}>{recipe.score}/100</Text>
            </View>
            <View style={[styles.metaChip, { backgroundColor: c.primaryLight }]}>
              <StarIcon size={14} color={c.primary} strokeWidth={2.6} filled />
              <Text style={[styles.metaText, { color: c.primary }]}>{recipe.difficulty}</Text>
            </View>
          </View>
        </View>

        {/* Loading / error */}
        {loadingDetail && (
          <View style={styles.loadingBlock}>
            <ActivityIndicator color={c.primary} />
            <Text style={styles.loadingText}>L'IA prépare la recette…</Text>
          </View>
        )}

        {detailError && !loadingDetail && (
          <View style={styles.errorBlock}>
            <Text style={styles.errorTitle}>Oups</Text>
            <Text style={styles.errorText}>{detailError}</Text>
            <Button
              label="Réessayer"
              size="md"
              fullWidth={false}
              onPress={() => {
                setDetail(null);
                setDetailError(null);
              }}
              style={{ marginTop: 10 }}
            />
          </View>
        )}

        {detail && !loadingDetail && (
          <>
            {/* Servings selector */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Ingrédients</Text>
                <View style={[styles.servings, { backgroundColor: c.primaryLight }]}>
                  <Pressable
                    onPress={() => setServings((s) => Math.max(1, s - 1))}
                    style={styles.servingsBtn}
                    hitSlop={8}
                  >
                    <Text style={[styles.servingsSign, { color: c.primary }]}>−</Text>
                  </Pressable>
                  <Text style={[styles.servingsCount, { color: c.primary }]}>
                    {servings} pers.
                  </Text>
                  <Pressable
                    onPress={() => setServings((s) => Math.min(20, s + 1))}
                    style={styles.servingsBtn}
                    hitSlop={8}
                  >
                    <Text style={[styles.servingsSign, { color: c.primary }]}>+</Text>
                  </Pressable>
                </View>
              </View>

              <View style={styles.ingList}>
                {detail.ingredients.map((ing, i) => {
                  const scaledQty = ing.qty * mult;
                  const qtyLabel = Number.isInteger(scaledQty)
                    ? String(scaledQty)
                    : scaledQty.toFixed(1);
                  return (
                    <View key={i} style={styles.ingRow}>
                      <View style={[styles.ingDot, { backgroundColor: c.primary }]} />
                      <Text style={styles.ingName}>{ing.name}</Text>
                      <Text style={styles.ingQty}>
                        {qtyLabel} {ing.unit}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* Steps */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Étapes</Text>
              <View style={{ gap: 10 }}>
                {detail.steps.map((step, i) => {
                  const done = doneSteps.has(i);
                  return (
                    <Pressable
                      key={i}
                      onPress={() => toggleStep(i)}
                      style={[styles.step, done && { opacity: 0.55 }]}
                    >
                      <View
                        style={[
                          styles.stepNum,
                          { backgroundColor: done ? c.accent : c.primaryLight },
                        ]}
                      >
                        {done ? (
                          <CheckIcon size={14} color="#FFFFFF" strokeWidth={3} />
                        ) : (
                          <Text style={[styles.stepNumText, { color: c.primary }]}>{i + 1}</Text>
                        )}
                      </View>
                      <Text
                        style={[
                          styles.stepText,
                          done && { textDecorationLine: 'line-through', color: c.slate },
                        ]}
                      >
                        {step.replace(/^(étape|step)\s*\d+\s*[:.\-]?\s*/i, '')}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Tip */}
            {detail.tip && (
              <View style={[styles.tipCard, { backgroundColor: c.warningLight }]}>
                <View style={[styles.tipIcon, { backgroundColor: c.warning }]}>
                  <SparkleIcon size={14} color="#FFFFFF" strokeWidth={2.8} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.tipTitle}>Astuce du chef</Text>
                  <Text style={styles.tipText}>{detail.tip}</Text>
                </View>
              </View>
            )}

            {/* Mark as cooked */}
            <View style={styles.cookedWrap}>
              {hasCooked ? (
                <View style={[styles.cookedBadge, { backgroundColor: c.accentLight }]}>
                  <View style={[styles.cookedIcon, { backgroundColor: c.accent }]}>
                    <CheckIcon size={16} color="#FFFFFF" strokeWidth={3} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.cookedTitle, { color: c.accentDark }]}>
                      Recette cuisinée
                    </Text>
                    <Text style={[styles.cookedSub, { color: c.slate }]}>
                      Ajoutée à ton historique
                    </Text>
                  </View>
                  <Pressable onPress={handleMarkCooked} hitSlop={8}>
                    <Text style={[styles.cookedAgain, { color: c.accentDark }]}>Refait</Text>
                  </Pressable>
                </View>
              ) : (
                <Button
                  label="J'ai cuisiné cette recette"
                  size="lg"
                  icon={<CheckIcon size={20} color="#FFFFFF" strokeWidth={3} />}
                  onPress={handleMarkCooked}
                />
              )}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (c: typeof baseColors) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.snow },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 10,
      gap: 12,
    },
    iconBtn: {
      width: 44,
      height: 44,
      borderRadius: 14,
      backgroundColor: c.paper,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTitle: { ...typography.h3, color: c.ink, flex: 1, textAlign: 'center' },

    // Gate
    gateScroll: { paddingBottom: 40 },
    gateHero: {
      margin: 20,
      borderRadius: radius.xxl,
      padding: 24,
      alignItems: 'center',
    },
    gateIcon: {
      width: 64,
      height: 64,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
    },
    gateTitle: { ...typography.h2, color: c.ink, textAlign: 'center' },
    gateSub: { ...typography.body, color: c.slate, textAlign: 'center', marginTop: 8 },
    missingList: {
      marginHorizontal: 20,
      backgroundColor: c.white,
      borderRadius: radius.xl,
      padding: 6,
      ...shadows.sm,
    },
    missingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    missingDot: { width: 8, height: 8, borderRadius: 4 },
    missingName: { ...typography.body, color: c.ink, flex: 1, textTransform: 'capitalize' },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
    },
    pillText: { fontSize: 11, fontWeight: '800' },
    skipRow: { alignItems: 'center', paddingVertical: 12 },
    skipText: { ...typography.bodyBold, color: c.slate },

    // Detail
    hero: {
      margin: 20,
      height: 180,
      borderRadius: radius.xxl,
      overflow: 'hidden',
      position: 'relative',
    },
    metaWrap: { paddingHorizontal: 20 },
    title: { ...typography.h1, color: c.ink },
    subtitle: { ...typography.body, color: c.slate, marginTop: 6, lineHeight: 22 },
    metaRow: { flexDirection: 'row', gap: 8, marginTop: 16, flexWrap: 'wrap' },
    metaChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 999,
    },
    metaText: { fontSize: 12, fontWeight: '800' },

    loadingBlock: { alignItems: 'center', paddingVertical: 32, gap: 10 },
    loadingText: { ...typography.bodyBold, color: c.slate },
    errorBlock: { alignItems: 'center', paddingVertical: 24, paddingHorizontal: 24 },
    errorTitle: { ...typography.h3, color: c.ink },
    errorText: { ...typography.body, color: c.slate, textAlign: 'center', marginTop: 4 },

    section: { paddingHorizontal: 20, marginTop: 24 },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    sectionTitle: { ...typography.h2, color: c.ink },

    servings: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
    },
    servingsBtn: { paddingHorizontal: 4, paddingVertical: 2 },
    servingsSign: { fontSize: 20, fontWeight: '900', lineHeight: 22 },
    servingsCount: { fontSize: 13, fontWeight: '900', minWidth: 56, textAlign: 'center' },

    ingList: {
      backgroundColor: c.white,
      borderRadius: radius.xl,
      padding: 6,
      ...shadows.sm,
    },
    ingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    ingDot: { width: 6, height: 6, borderRadius: 3 },
    ingName: { ...typography.body, color: c.ink, flex: 1, textTransform: 'capitalize' },
    ingQty: { ...typography.bodyBold, color: c.slate, fontSize: 14 },

    step: {
      flexDirection: 'row',
      gap: 12,
      padding: 14,
      backgroundColor: c.white,
      borderRadius: radius.xl,
      alignItems: 'flex-start',
      ...shadows.sm,
    },
    stepNum: {
      width: 28,
      height: 28,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    stepNumText: { fontSize: 13, fontWeight: '900' },
    stepText: { ...typography.body, color: c.ink, flex: 1, lineHeight: 22 },

    tipCard: {
      flexDirection: 'row',
      gap: 12,
      marginHorizontal: 20,
      marginTop: 20,
      padding: 14,
      borderRadius: radius.xl,
    },
    tipIcon: {
      width: 28,
      height: 28,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },
    tipTitle: { ...typography.bodyBold, color: c.ink, marginBottom: 2 },
    tipText: { ...typography.body, color: c.ink, fontSize: 14, lineHeight: 20 },

    cookedWrap: { marginHorizontal: 20, marginTop: 24 },
    cookedBadge: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      padding: 14, borderRadius: radius.xl,
    },
    cookedIcon: {
      width: 36, height: 36, borderRadius: 12,
      alignItems: 'center', justifyContent: 'center',
    },
    cookedTitle: { ...typography.bodyBold, fontSize: 15 },
    cookedSub: { fontSize: 12, fontWeight: '600', marginTop: 2 },
    cookedAgain: { fontSize: 13, fontWeight: '800', textDecorationLine: 'underline' },
  });
