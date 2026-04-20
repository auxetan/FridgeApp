import React, { useRef, useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  useWindowDimensions,
  ScrollView,
  Pressable,
  Animated,
  NativeSyntheticEvent,
  NativeScrollEvent,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { typography, colors as baseColors } from '../../theme';
import { useColors } from '../../theme/useColors';
import ChefFridge, { MascotMood } from '../../components/mascot/ChefFridge';
import Button from '../../components/ui/Button';
import { useApp, TasteId, CookingTimePref } from '../../context/AppContext';
import { searchFoods } from '../../config/commonFoods';
import { haptic } from '../../utils/haptics';
import {
  CameraIcon,
  SparkleIcon,
  LeafIcon,
  ChevronRightIcon,
  CheckIcon,
  BoltIcon,
  HeartIcon,
  ClockIcon,
  BellIcon,
  BasketIcon,
  ChefHatIcon,
  PotIcon,
  HourglassIcon,
  NoEntryIcon,
} from '../../components/icons';

type IconCmp = React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

type Feature = { Icon: IconCmp; label: string };

type MarketingSlide = {
  id: string;
  kind: 'marketing';
  eyebrow: string;
  title: string;
  subtitle: string;
  Icon: IconCmp;
  bg: string;
  mood: MascotMood;
  features: Feature[];
};

type TasteSlide = {
  id: string;
  kind: 'tastes';
  eyebrow: string;
  title: string;
  subtitle: string;
  mood: MascotMood;
};

type DislikesSlide = {
  id: string;
  kind: 'dislikes';
  eyebrow: string;
  title: string;
  subtitle: string;
  mood: MascotMood;
};

type TimeSlide = {
  id: string;
  kind: 'time';
  eyebrow: string;
  title: string;
  subtitle: string;
  mood: MascotMood;
};

type Slide = MarketingSlide | TasteSlide | DislikesSlide | TimeSlide;

// Positive food preferences. Emojis keep the slide playful and scannable.
type TasteOption = { id: TasteId; emoji: string; label: string };

const TASTES: TasteOption[] = [
  { id: 'healthy',       emoji: '🥗', label: 'Healthy' },
  { id: 'meat',          emoji: '🍖', label: 'Viande' },
  { id: 'gourmand',      emoji: '🍔', label: 'Gourmand' },
  { id: 'quick',         emoji: '⚡',  label: 'Rapide' },
  { id: 'world',         emoji: '🌍', label: 'Cuisine du monde' },
  { id: 'sweet',         emoji: '🍰', label: 'Sucré' },
  { id: 'veggie',        emoji: '🌱', label: 'Veggie' },
  { id: 'budget',        emoji: '💰', label: 'Économique' },
  { id: 'fish',          emoji: '🐟', label: 'Poisson' },
  { id: 'elaborate',     emoji: '👨‍🍳', label: 'Élaboré' },
  { id: 'familyComfort', emoji: '🍲', label: 'Familial' },
  { id: 'spicy',         emoji: '🌶️', label: 'Épicé' },
];

// Common dislikes — sourced from reality (the foods people actually reject).
// Custom additions happen in the Profile screen via TextInput.
const DISLIKES: { emoji: string; label: string }[] = [
  { emoji: '🌿', label: 'Coriandre' },
  { emoji: '🍄', label: 'Champignons' },
  { emoji: '🫒', label: 'Olives' },
  { emoji: '🐟', label: 'Anchois' },
  { emoji: '🧅', label: 'Oignons crus' },
  { emoji: '🫑', label: 'Poivron' },
  { emoji: '🍆', label: 'Aubergine' },
  { emoji: '🧀', label: 'Fromage bleu' },
  { emoji: '🥒', label: 'Concombre' },
  { emoji: '🍅', label: 'Tomate crue' },
  { emoji: '🌶️', label: 'Très épicé' },
  { emoji: '🫘', label: 'Haricots' },
];

// Cooking time options. One single selection — sharp filter on AI suggestions.
type TimeOption = {
  id: CookingTimePref;
  label: string;
  hint: string;
  Icon: IconCmp;
  accent: string;
};

const TIME_OPTIONS: TimeOption[] = [
  { id: 'express', label: 'Express',     hint: 'Moins de 15 min',   Icon: BoltIcon,      accent: baseColors.warning },
  { id: 'quick',   label: 'Rapide',      hint: '15 à 30 min',        Icon: ClockIcon,     accent: baseColors.primary },
  { id: 'medium',  label: 'Posé',        hint: '30 à 60 min',        Icon: PotIcon,       accent: baseColors.accent },
  { id: 'long',    label: 'Prends le temps', hint: '1 h et +',       Icon: HourglassIcon, accent: baseColors.ink },
];

const SLIDES: Slide[] = [
  {
    id: '0',
    kind: 'tastes',
    eyebrow: 'POUR COMMENCER',
    title: 'Tu aimes quoi ?',
    subtitle: 'Tape tes envies, on adaptera les recettes. Modifiable dans ton profil.',
    mood: 'happy',
  },
  {
    id: 'dislikes',
    kind: 'dislikes',
    eyebrow: 'PAS TOUCHE',
    title: 'Ce que tu zappes ?',
    subtitle: 'Ces ingrédients ne tomberont jamais dans tes recettes.',
    mood: 'idle',
  },
  {
    id: 'time',
    kind: 'time',
    eyebrow: 'TON RYTHME',
    title: 'Ton temps\nen cuisine ?',
    subtitle: 'Tu peux en cocher plusieurs. Au quotidien, le week end, peu importe.',
    mood: 'excited',
  },
  {
    id: '1',
    kind: 'marketing',
    eyebrow: 'BIENVENUE',
    title: 'Ton frigo,\nton chef.',
    subtitle: 'Des recettes personnalisées à partir de ce que tu as déjà chez toi. Fini la panne d\'inspiration.',
    Icon: SparkleIcon,
    bg: baseColors.primary,
    mood: 'happy',
    features: [
      { Icon: BoltIcon, label: 'Suggestions instantanées' },
      { Icon: ChefHatIcon, label: 'Adaptées à tes goûts' },
      { Icon: HeartIcon, label: 'Tes favoris en un tap' },
    ],
  },
  {
    id: '2',
    kind: 'marketing',
    eyebrow: 'SCAN',
    title: 'Scanne.\nCuisine.',
    subtitle: 'Photographie ton frigo, l\'IA reconnaît tes ingrédients et te propose des idées en quelques secondes.',
    Icon: CameraIcon,
    bg: baseColors.accent,
    mood: 'excited',
    features: [
      { Icon: CameraIcon, label: 'Détection par photo' },
      { Icon: CheckIcon, label: 'Corrige avant d\'ajouter' },
      { Icon: ClockIcon, label: 'Gain de temps quotidien' },
    ],
  },
  {
    id: '3',
    kind: 'marketing',
    eyebrow: 'ZÉRO GASPILLAGE',
    title: 'Rien ne\nse perd.',
    subtitle: 'Suis tes dates de péremption, reçois des alertes et cuisine malin avec ce qui est sur le point d\'expirer.',
    Icon: LeafIcon,
    bg: baseColors.ink,
    mood: 'idle',
    features: [
      { Icon: BellIcon, label: 'Alertes expiration' },
      { Icon: LeafIcon, label: 'Recettes anti-gaspi' },
      { Icon: BasketIcon, label: 'Liste de courses auto' },
    ],
  },
];

type Props = {
  onFinish: () => void;
};

export default function OnboardingScreen({ onFinish }: Props) {
  const { width } = useWindowDimensions();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const { setOnboardingTastes, setOnboardingDislikes, setOnboardingCookTime } = useApp();

  const [index, setIndex] = useState(0);
  const [selectedTastes, setSelectedTastes] = useState<Set<TasteId>>(new Set());
  const [selectedDislikes, setSelectedDislikes] = useState<Set<string>>(new Set());
  const [selectedTimes, setSelectedTimes] = useState<Set<CookingTimePref>>(new Set());
  const [dislikeQuery, setDislikeQuery] = useState('');
  const scrollRef = useRef<ScrollView | null>(null);
  const scrollX = useRef(new Animated.Value(0)).current;

  // Live-track index during manual scroll (not just on momentum end)
  useEffect(() => {
    if (width <= 0) return;
    const id = scrollX.addListener(({ value }) => {
      const i = Math.round(value / width);
      setIndex((prev) => (i !== prev && i >= 0 && i < SLIDES.length ? i : prev));
    });
    return () => scrollX.removeListener(id);
  }, [width, scrollX]);

  const goTo = (i: number) => {
    const clamped = Math.max(0, Math.min(SLIDES.length - 1, i));
    scrollRef.current?.scrollTo({ x: clamped * width, animated: true });
  };

  const onMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / width);
    if (i !== index) setIndex(i);
  };

  const toggleTaste = (id: TasteId) => {
    haptic('selection');
    setSelectedTastes((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleDislike = (label: string) => {
    haptic('selection');
    setSelectedDislikes((prev) => {
      const next = new Set(prev);
      // Case-insensitive dedup so "Coriandre" and "coriandre" don't both land.
      const existing = [...next].find((x) => x.toLowerCase() === label.toLowerCase());
      if (existing) next.delete(existing);
      else next.add(label);
      return next;
    });
  };

  const addDislikeFromSearch = (label: string) => {
    const trimmed = label.trim();
    if (!trimmed) return;
    haptic('success');
    setSelectedDislikes((prev) => {
      if ([...prev].some((x) => x.toLowerCase() === trimmed.toLowerCase())) return prev;
      const next = new Set(prev);
      next.add(trimmed);
      return next;
    });
    setDislikeQuery('');
  };

  const pickTime = (id: CookingTimePref) => {
    haptic('selection');
    setSelectedTimes((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Persist all onboarding answers pre-auth so signup/login/skipAuth seed them.
  const finish = async () => {
    try {
      await Promise.all([
        setOnboardingTastes(Array.from(selectedTastes)),
        setOnboardingDislikes(Array.from(selectedDislikes)),
        setOnboardingCookTime(Array.from(selectedTimes)),
      ]);
    } catch (e) {
      console.warn('[Onboarding] persist prefs failed', e);
    }
    onFinish();
  };

  const next = () => {
    if (index < SLIDES.length - 1) goTo(index + 1);
    else finish();
  };

  const skip = () => {
    // Skip still saves whatever they picked (could be 0).
    finish();
  };

  const isLast = index === SLIDES.length - 1;
  const currentSlide = SLIDES[index];

  // CTA copy: the top-right "Passer" already covers skipping, so the
  // button itself never says "Passer" — only forward-motion copy.
  const ctaLabel = isLast ? "C'est parti !" : 'Suivant';

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      {/* Skip — top right. Hide on the last slide (button becomes CTA). */}
      {!isLast && (
        <Pressable
          onPress={skip}
          style={styles.skipTop}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Passer l'introduction"
        >
          <Text style={styles.skipText}>Passer</Text>
        </Pressable>
      )}

      {/* Mascot */}
      <View style={styles.mascotWrap}>
        <View style={styles.mascotBg} />
        <ChefFridge size={150} mood={currentSlide.mood} />
      </View>

      {/* Slides */}
      <Animated.ScrollView
        ref={(r) => {
          scrollRef.current = r as unknown as ScrollView | null;
        }}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={16}
        onMomentumScrollEnd={onMomentumEnd}
        decelerationRate="fast"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {SLIDES.map((slide, i) => {
          const inputRange = [(i - 1) * width, i * width, (i + 1) * width];
          const opacity = scrollX.interpolate({
            inputRange,
            outputRange: [0.3, 1, 0.3],
            extrapolate: 'clamp',
          });
          const translateY = scrollX.interpolate({
            inputRange,
            outputRange: [20, 0, 20],
            extrapolate: 'clamp',
          });

          return (
            <View key={slide.id} style={[styles.slide, { width }]}>
              <Animated.ScrollView
                style={{ opacity, transform: [{ translateY }] }}
                contentContainerStyle={styles.slideContent}
                showsVerticalScrollIndicator={false}
                bounces={false}
                keyboardShouldPersistTaps="handled"
              >
                {slide.kind === 'marketing' && (
                  <>
                    <View style={[styles.iconBadge, { backgroundColor: slide.bg }]}>
                      <slide.Icon size={28} color="#FFFFFF" strokeWidth={2.6} />
                    </View>
                    <Text style={styles.eyebrow}>{slide.eyebrow}</Text>
                    <Text style={styles.title}>{slide.title}</Text>
                    <Text style={styles.subtitle}>{slide.subtitle}</Text>

                    <View style={styles.features}>
                      {slide.features.map((f, fi) => (
                        <View key={fi} style={styles.feature}>
                          <View style={[styles.featureIcon, { backgroundColor: c.primaryLight }]}>
                            <f.Icon size={16} color={slide.bg} strokeWidth={2.6} />
                          </View>
                          <Text style={styles.featureLabel}>{f.label}</Text>
                        </View>
                      ))}
                    </View>
                  </>
                )}

                {slide.kind === 'tastes' && (
                  <>
                    <Text style={styles.eyebrow}>{slide.eyebrow}</Text>
                    <Text style={styles.title}>{slide.title}</Text>
                    <Text style={styles.subtitle}>{slide.subtitle}</Text>

                    <View style={styles.tasteGrid}>
                      {TASTES.map((t) => {
                        const active = selectedTastes.has(t.id);
                        return (
                          <Pressable
                            key={t.id}
                            onPress={() => toggleTaste(t.id)}
                            hitSlop={4}
                            accessibilityRole="checkbox"
                            accessibilityState={{ checked: active }}
                            accessibilityLabel={t.label}
                            style={[
                              styles.tasteChip,
                              active && styles.tasteChipActive,
                            ]}
                          >
                            <Text style={styles.tasteEmoji}>{t.emoji}</Text>
                            <Text
                              style={[
                                styles.tasteLabel,
                                active && styles.tasteLabelActive,
                              ]}
                              numberOfLines={1}
                            >
                              {t.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>

                    <Text style={styles.tasteHint}>
                      {selectedTastes.size === 0
                        ? 'Optionnel. Tu peux tout modifier depuis ton profil.'
                        : `${selectedTastes.size} sélection${selectedTastes.size > 1 ? 's' : ''}, c'est noté !`}
                    </Text>
                  </>
                )}

                {slide.kind === 'dislikes' && (
                  <>
                    <View style={[styles.iconBadge, styles.dislikeBadge, { backgroundColor: c.dangerLight }]}>
                      <NoEntryIcon size={28} color={c.danger} strokeWidth={2.6} />
                    </View>
                    <Text style={styles.eyebrow}>{slide.eyebrow}</Text>
                    <Text style={styles.title}>{slide.title}</Text>
                    <Text style={styles.subtitle}>{slide.subtitle}</Text>

                    {/* Currently-selected dislikes (removable chips). Only shown when non-empty. */}
                    {selectedDislikes.size > 0 && (
                      <View style={styles.selectedDislikesRow}>
                        {[...selectedDislikes].map((label) => (
                          <Pressable
                            key={label}
                            onPress={() => toggleDislike(label)}
                            style={[styles.selectedDislikeChip, { backgroundColor: c.dangerLight }]}
                          >
                            <Text style={[styles.selectedDislikeLabel, { color: c.danger }]} numberOfLines={1}>
                              {label}
                            </Text>
                            <Text style={[styles.selectedDislikeX, { color: c.danger }]}>×</Text>
                          </Pressable>
                        ))}
                      </View>
                    )}

                    <Text style={[styles.sectionLabel, { color: c.slate }]}>Fréquents</Text>
                    <View style={styles.tasteGrid}>
                      {DISLIKES.map((d) => {
                        const active = [...selectedDislikes].some(
                          (x) => x.toLowerCase() === d.label.toLowerCase()
                        );
                        return (
                          <Pressable
                            key={d.label}
                            onPress={() => toggleDislike(d.label)}
                            hitSlop={4}
                            accessibilityRole="checkbox"
                            accessibilityState={{ checked: active }}
                            accessibilityLabel={d.label}
                            style={[
                              styles.tasteChip,
                              active && styles.dislikeChipActive,
                            ]}
                          >
                            <Text style={[styles.tasteEmoji, active && styles.dislikeEmojiActive]}>
                              {d.emoji}
                            </Text>
                            <Text
                              style={[
                                styles.tasteLabel,
                                active && styles.dislikeLabelActive,
                              ]}
                              numberOfLines={1}
                            >
                              {d.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>

                    {/* Search zone — niche ingredients beyond the curated 12. */}
                    <Text style={[styles.sectionLabel, { color: c.slate, marginTop: 18 }]}>
                      Cherche un ingrédient
                    </Text>
                    <View style={styles.searchRow}>
                      <TextInput
                        value={dislikeQuery}
                        onChangeText={setDislikeQuery}
                        onSubmitEditing={() => {
                          const q = dislikeQuery.trim();
                          if (q) addDislikeFromSearch(q);
                        }}
                        placeholder="ex: câpres, fenouil, anchois…"
                        placeholderTextColor={c.mist}
                        autoCorrect={false}
                        autoCapitalize="none"
                        returnKeyType="done"
                        style={[
                          styles.searchInput,
                          { backgroundColor: c.paper, color: c.ink, borderColor: c.cloud },
                        ]}
                      />
                      {dislikeQuery.trim().length > 0 && (
                        <Pressable
                          onPress={() => addDislikeFromSearch(dislikeQuery)}
                          style={[styles.searchAddBtn, { backgroundColor: c.danger }]}
                          accessibilityLabel="Ajouter cet ingrédient"
                        >
                          <Text style={styles.searchAddPlus}>＋</Text>
                        </Pressable>
                      )}
                    </View>

                    {dislikeQuery.trim().length > 0 && (() => {
                      const results = searchFoods(dislikeQuery, 8);
                      if (results.length === 0) {
                        return (
                          <Text style={[styles.tasteHint, { marginTop: 10 }]}>
                            Aucune correspondance. Appuie sur ＋ pour l'ajouter quand même.
                          </Text>
                        );
                      }
                      return (
                        <View style={[styles.searchResults, { backgroundColor: c.paper }]}>
                          {results.map((f) => {
                            const already = [...selectedDislikes].some(
                              (x) => x.toLowerCase() === f.label.toLowerCase()
                            );
                            return (
                              <Pressable
                                key={f.label}
                                onPress={() => {
                                  if (already) return;
                                  addDislikeFromSearch(f.label);
                                }}
                                style={({ pressed }) => [
                                  styles.searchResultRow,
                                  pressed && { backgroundColor: c.cloud },
                                ]}
                              >
                                <Text style={styles.searchResultEmoji}>{f.emoji}</Text>
                                <Text style={[styles.searchResultLabel, { color: c.ink }]} numberOfLines={1}>
                                  {f.label}
                                </Text>
                                <Text style={{ color: already ? c.slate : c.danger, fontWeight: '800' }}>
                                  {already ? '✓' : '＋'}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      );
                    })()}

                    <Text style={styles.tasteHint}>
                      {selectedDislikes.size === 0
                        ? 'Optionnel. On peut tout ajouter depuis ton profil.'
                        : `${selectedDislikes.size} ingrédient${selectedDislikes.size > 1 ? 's' : ''} banni${selectedDislikes.size > 1 ? 's' : ''} 🚫`}
                    </Text>
                  </>
                )}

                {slide.kind === 'time' && (
                  <>
                    <Text style={styles.eyebrow}>{slide.eyebrow}</Text>
                    <Text style={styles.title}>{slide.title}</Text>
                    <Text style={styles.subtitle}>{slide.subtitle}</Text>

                    <View style={styles.timeList}>
                      {TIME_OPTIONS.map((opt) => {
                        const active = selectedTimes.has(opt.id);
                        return (
                          <Pressable
                            key={opt.id}
                            onPress={() => pickTime(opt.id)}
                            accessibilityRole="checkbox"
                            accessibilityState={{ checked: active }}
                            accessibilityLabel={`${opt.label}, ${opt.hint}`}
                            style={({ pressed }) => [
                              styles.timeCard,
                              {
                                borderColor: active ? opt.accent : c.cloud,
                                backgroundColor: active ? c.paper : c.white,
                              },
                              pressed && { opacity: 0.88 },
                            ]}
                          >
                            <View
                              style={[
                                styles.timeIconWrap,
                                { backgroundColor: active ? opt.accent : c.paper },
                              ]}
                            >
                              <opt.Icon
                                size={22}
                                color={active ? '#FFFFFF' : opt.accent}
                                strokeWidth={2.4}
                              />
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text style={[styles.timeLabel, { color: c.ink }]}>{opt.label}</Text>
                              <Text style={[styles.timeHint, { color: c.slate }]}>{opt.hint}</Text>
                            </View>
                            {active && (
                              <View style={[styles.timeCheck, { backgroundColor: opt.accent }]}>
                                <CheckIcon size={14} color="#FFFFFF" strokeWidth={3} />
                              </View>
                            )}
                          </Pressable>
                        );
                      })}
                    </View>

                    <Text style={styles.tasteHint}>
                      {selectedTimes.size === 0
                        ? 'Choisis une ou plusieurs options. Aucun choix : on te propose de tout.'
                        : `${selectedTimes.size} créneau${selectedTimes.size > 1 ? 'x' : ''} sélectionné${selectedTimes.size > 1 ? 's' : ''}.`}
                    </Text>
                  </>
                )}
              </Animated.ScrollView>
            </View>
          );
        })}
      </Animated.ScrollView>

      {/* Dots — tappable */}
      <View style={styles.dots}>
        {SLIDES.map((_, i) => {
          const active = i === index;
          return (
            <Pressable
              key={i}
              onPress={() => goTo(i)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={`Aller à l'écran ${i + 1}`}
            >
              <View style={[styles.dot, active && styles.dotActive]} />
            </Pressable>
          );
        })}
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <Button
          label={ctaLabel}
          size="lg"
          onPress={next}
          iconRight={<ChevronRightIcon size={20} color="#FFFFFF" strokeWidth={3} />}
        />
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (c: typeof baseColors) =>
  StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: c.snow,
    },
    skipTop: {
      position: 'absolute',
      top: 12,
      right: 16,
      zIndex: 10,
      paddingVertical: 8,
      paddingHorizontal: 12,
    },
    skipText: {
      ...typography.bodyBold,
      color: c.slate,
    },
    mascotWrap: {
      alignItems: 'center',
      paddingTop: 24,
      paddingBottom: 28,
    },
    mascotBg: {
      position: 'absolute',
      width: 200,
      height: 200,
      borderRadius: 100,
      backgroundColor: c.primaryLight,
      top: 14,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      alignItems: 'stretch',
    },
    slide: {
      flex: 1,
    },
    slideContent: {
      paddingHorizontal: 32,
      paddingTop: 8,
      paddingBottom: 24,
    },
    iconBadge: {
      width: 56,
      height: 56,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
    },
    eyebrow: {
      ...typography.tiny,
      color: c.primary,
      textTransform: 'uppercase',
      marginBottom: 8,
    },
    title: {
      ...typography.display,
      color: c.ink,
      marginBottom: 12,
    },
    subtitle: {
      ...typography.body,
      color: c.slate,
      lineHeight: 24,
    },
    features: {
      marginTop: 20,
      gap: 10,
    },
    feature: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    featureIcon: {
      width: 28,
      height: 28,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },
    featureLabel: {
      ...typography.bodyBold,
      color: c.ink,
      fontSize: 14,
    },
    // ── Taste picker ─────────────────────────────────────────────────────
    tasteGrid: {
      marginTop: 16,
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    tasteChip: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 12,
      paddingVertical: 9,
      borderRadius: 999,
      backgroundColor: c.paper,
      borderWidth: 1.5,
      borderColor: c.cloud,
      gap: 6,
    },
    tasteChipActive: {
      backgroundColor: c.primary,
      borderColor: c.primary,
    },
    tasteEmoji: {
      fontSize: 16,
    },
    tasteLabel: {
      fontSize: 13,
      fontWeight: '700',
      color: c.ink,
      letterSpacing: -0.1,
    },
    tasteLabelActive: {
      color: c.white,
    },
    tasteHint: {
      marginTop: 14,
      fontSize: 12,
      color: c.slate,
      fontStyle: 'italic',
    },
    // ── Dislikes (same grid as tastes, but danger-tinted active state) ───
    dislikeBadge: {
      backgroundColor: c.dangerLight,
    },
    dislikeChipActive: {
      backgroundColor: c.danger,
      borderColor: c.danger,
    },
    dislikeEmojiActive: {
      opacity: 0.92,
    },
    dislikeLabelActive: {
      color: c.white,
    },
    sectionLabel: {
      ...typography.tiny,
      textTransform: 'uppercase',
      letterSpacing: 0.6,
      fontWeight: '700',
      marginTop: 18,
      marginBottom: 8,
    },
    selectedDislikesRow: {
      marginTop: 14,
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
    },
    selectedDislikeChip: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingLeft: 10,
      paddingRight: 8,
      paddingVertical: 6,
      borderRadius: 999,
      gap: 4,
    },
    selectedDislikeLabel: {
      fontSize: 12,
      fontWeight: '700',
    },
    selectedDislikeX: {
      fontSize: 16,
      fontWeight: '800',
      lineHeight: 16,
    },
    searchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    searchInput: {
      flex: 1,
      borderWidth: 1.5,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 11,
      fontSize: 14,
      fontWeight: '600',
    },
    searchAddBtn: {
      width: 44,
      height: 44,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    searchAddPlus: {
      color: '#FFFFFF',
      fontSize: 22,
      fontWeight: '800',
      lineHeight: 24,
    },
    searchResults: {
      marginTop: 10,
      borderRadius: 14,
      overflow: 'hidden',
    },
    searchResultRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    searchResultEmoji: {
      fontSize: 18,
    },
    searchResultLabel: {
      flex: 1,
      fontSize: 14,
      fontWeight: '700',
    },
    // ── Cooking-time picker (vertical card list) ─────────────────────────
    timeList: {
      marginTop: 16,
      gap: 10,
    },
    timeCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 14,
      paddingVertical: 14,
      borderRadius: 18,
      borderWidth: 2,
    },
    timeIconWrap: {
      width: 44,
      height: 44,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    timeLabel: {
      fontSize: 15,
      fontWeight: '800',
      letterSpacing: -0.2,
    },
    timeHint: {
      fontSize: 12,
      fontWeight: '600',
      marginTop: 2,
    },
    timeCheck: {
      width: 24,
      height: 24,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    // ── Footer ───────────────────────────────────────────────────────────
    dots: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 8,
      paddingVertical: 20,
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: c.cloud,
    },
    dotActive: {
      width: 28,
      backgroundColor: c.primary,
    },
    actions: {
      paddingHorizontal: 24,
      paddingBottom: 16,
      marginTop: 'auto',
    },
  });
