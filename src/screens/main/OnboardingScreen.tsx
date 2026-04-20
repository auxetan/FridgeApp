import React, { useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Dimensions, FlatList, NativeScrollEvent, NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Mascot from '../../components/mascot/Mascot';
import Button from '../../components/common/Button';
import { Colors } from '../../styles/colors';
import { Typography } from '../../styles/typography';
import { Spacing, BorderRadius } from '../../styles/spacing';
import { completeOnboarding } from '../../services/auth';
import { useAuth } from '../../context/AuthContext';
import { useMascot } from '../../context/MascotContext';
import { DietaryPreference } from '../../types/preferences';

const { width } = Dimensions.get('window');

type Props = {
  navigation: NativeStackNavigationProp<Record<string, object | undefined>>;
};

const DIET_OPTIONS: DietaryPreference[] = [
  'omnivore', 'vegetarian', 'vegan', 'gluten_free', 'dairy_free', 'halal', 'kosher',
];

const CUISINE_OPTIONS = [
  'french', 'italian', 'japanese', 'mexican', 'indian', 'thai', 'lebanese', 'american', 'all',
];

const SKILL_OPTIONS = ['beginner', 'intermediate', 'advanced'] as const;

function Chip({
  label, selected, onPress,
}: {
  label: string; selected: boolean; onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.chip, selected && styles.chipSelected]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function OnboardingScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { user, refreshProfile } = useAuth();
  const { setState } = useMascot();

  const [currentSlide, setCurrentSlide] = useState(0);
  const [selectedDiet, setSelectedDiet] = useState<DietaryPreference[]>(['omnivore']);
  const [selectedCuisines, setSelectedCuisines] = useState<string[]>([]);
  const [selectedSkill, setSelectedSkill] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [loading, setLoading] = useState(false);

  const flatRef = useRef<FlatList>(null);

  const mascotStates: Array<'celebration' | 'idle' | 'happy' | 'curious'> =
    ['celebration', 'curious', 'happy', 'idle'];

  const goToSlide = (idx: number) => {
    flatRef.current?.scrollToIndex({ index: idx, animated: true });
    setCurrentSlide(idx);
    setState(mascotStates[idx]);
  };

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / width);
    setCurrentSlide(idx);
    setState(mascotStates[idx]);
  };

  const toggleDiet = (d: DietaryPreference) => {
    setSelectedDiet(prev =>
      prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d]
    );
  };

  const toggleCuisine = (c: string) => {
    if (c === 'all') { setSelectedCuisines([]); return; }
    setSelectedCuisines(prev =>
      prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c]
    );
  };

  const handleFinish = async () => {
    if (!user?.id) {
      (navigation as any).replace('Tabs');
      return;
    }
    setLoading(true);
    try {
      await completeOnboarding(user.id, selectedDiet, selectedCuisines, selectedSkill);
      await refreshProfile();
    } finally {
      setLoading(false);
      (navigation as any).replace('Tabs');
    }
  };

  const slides = [
    // Slide 0: Welcome
    <View key={0} style={styles.slide}>
      <Mascot size="large" showBubble bubbleText={t('onboarding.mascotIntro')} overrideState="celebration" />
      <Text style={styles.slideTitle}>{t('onboarding.welcome')}</Text>
      <Text style={styles.slideSubtitle}>{t('onboarding.mascotIntro')}</Text>
      <Button
        title={t('onboarding.next')}
        onPress={() => goToSlide(1)}
        fullWidth
        size="lg"
        style={styles.slideBtn}
      />
    </View>,

    // Slide 1: Diet
    <ScrollView key={1} style={styles.slide} contentContainerStyle={styles.scrollSlide} showsVerticalScrollIndicator={false}>
      <Mascot size="small" overrideState="curious" />
      <Text style={styles.slideTitle}>{t('onboarding.dietQuestion')}</Text>
      <View style={styles.chipGrid}>
        {DIET_OPTIONS.map(d => (
          <Chip
            key={d}
            label={t(`diet.${d}`)}
            selected={selectedDiet.includes(d)}
            onPress={() => toggleDiet(d)}
          />
        ))}
      </View>
      <Button
        title={t('onboarding.next')}
        onPress={() => goToSlide(2)}
        fullWidth
        size="lg"
        style={styles.slideBtn}
      />
    </ScrollView>,

    // Slide 2: Cuisines
    <ScrollView key={2} style={styles.slide} contentContainerStyle={styles.scrollSlide} showsVerticalScrollIndicator={false}>
      <Mascot size="small" overrideState="happy" />
      <Text style={styles.slideTitle}>{t('onboarding.cuisineQuestion')}</Text>
      <View style={styles.chipGrid}>
        {CUISINE_OPTIONS.map(c => (
          <Chip
            key={c}
            label={t(`cuisine.${c}`)}
            selected={selectedCuisines.includes(c) || (c === 'all' && selectedCuisines.length === 0)}
            onPress={() => toggleCuisine(c)}
          />
        ))}
      </View>
      <Button
        title={t('onboarding.next')}
        onPress={() => goToSlide(3)}
        fullWidth
        size="lg"
        style={styles.slideBtn}
      />
    </ScrollView>,

    // Slide 3: Skill
    <View key={3} style={styles.slide}>
      <Mascot size="small" overrideState="idle" />
      <Text style={styles.slideTitle}>{t('onboarding.skillQuestion')}</Text>
      <View style={styles.skillCards}>
        {SKILL_OPTIONS.map(s => (
          <TouchableOpacity
            key={s}
            style={[styles.skillCard, selectedSkill === s && styles.skillCardSelected]}
            onPress={() => setSelectedSkill(s)}
            activeOpacity={0.8}
          >
            <Text style={styles.skillEmoji}>{t(`skill.${s}Emoji`)}</Text>
            <Text style={[styles.skillName, selectedSkill === s && styles.skillNameSelected]}>
              {t(`skill.${s}`)}
            </Text>
            <Text style={styles.skillDesc}>{t(`skill.${s}Desc`)}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Button
        title={t('onboarding.start')}
        onPress={handleFinish}
        loading={loading}
        fullWidth
        size="lg"
        style={styles.slideBtn}
      />
    </View>,
  ];

  return (
    <SafeAreaView style={styles.safe}>
      {/* Skip button */}
      <TouchableOpacity style={styles.skipBtn} onPress={() => handleFinish()}>
        <Text style={styles.skipText}>{t('onboarding.skip')}</Text>
      </TouchableOpacity>

      <FlatList
        ref={flatRef}
        data={slides}
        keyExtractor={(_, i) => String(i)}
        renderItem={({ item }) => item}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEnabled={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
      />

      {/* Page dots */}
      <View style={styles.dots}>
        {slides.map((_, i) => (
          <View key={i} style={[styles.dot, i === currentSlide && styles.dotActive]} />
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.white },
  skipBtn: {
    position: 'absolute',
    top: Spacing.xl,
    right: Spacing.xl,
    zIndex: 10,
    padding: Spacing.sm,
  },
  skipText: { ...Typography.body, color: Colors.textTertiary },
  slide: {
    width,
    padding: Spacing.xl,
    paddingTop: Spacing['3xl'],
  },
  scrollSlide: {
    padding: Spacing.xl,
    paddingTop: Spacing['3xl'],
    alignItems: 'center',
  },
  slideTitle: {
    ...Typography.h2,
    color: Colors.textPrimary,
    textAlign: 'center',
    marginTop: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  slideSubtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: Spacing.xl,
  },
  slideBtn: { marginTop: Spacing.xl },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    justifyContent: 'center',
    marginBottom: Spacing.xl,
    width: '100%',
  },
  chip: {
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.borderLight,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  chipSelected: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  chipText: { ...Typography.captionMedium, color: Colors.textSecondary },
  chipTextSelected: { color: Colors.primary, fontWeight: '700' },
  skillCards: { gap: Spacing.md, marginBottom: Spacing.xl },
  skillCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.base,
    borderRadius: BorderRadius.xl,
    backgroundColor: Colors.borderLight,
    borderWidth: 2,
    borderColor: Colors.border,
    gap: Spacing.md,
  },
  skillCardSelected: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  skillEmoji: { fontSize: 28 },
  skillName: { ...Typography.h4, color: Colors.textPrimary, flex: 1 },
  skillNameSelected: { color: Colors.primary },
  skillDesc: { ...Typography.caption, color: Colors.textSecondary, flex: 2 },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingBottom: Spacing.xl,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.border,
  },
  dotActive: {
    width: 24,
    backgroundColor: Colors.primary,
  },
});
