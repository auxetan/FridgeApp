import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  FlatList, Keyboard, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import IngredientChip from '../../components/ingredients/IngredientChip';
import Header from '../../components/common/Header';
import Button from '../../components/common/Button';
import TextInput from '../../components/common/TextInput';
import { Colors } from '../../styles/colors';
import { Typography } from '../../styles/typography';
import { Spacing, BorderRadius } from '../../styles/spacing';
import { MIN_INGREDIENTS_REQUIRED } from '../../config/constants';
import { CATEGORY_ICONS, IngredientCategory } from '../../types/ingredient';

// Common ingredients by category
const COMMON_INGREDIENTS: Record<IngredientCategory, string[]> = {
  vegetable: ['Tomate', 'Oignon', 'Ail', 'Carotte', 'Courgette', 'Poivron', 'Épinards', 'Brocoli', 'Pomme de terre'],
  meat: ['Poulet', 'Bœuf', 'Porc', 'Agneau', 'Lardons', 'Saucisse'],
  dairy: ['Œufs', 'Fromage', 'Beurre', 'Crème fraîche', 'Yaourt', 'Lait', 'Parmesan', 'Mozzarella'],
  fruit: ['Citron', 'Orange', 'Pomme', 'Banane', 'Tomates cerises', 'Fraises', 'Avocado'],
  grain: ['Riz', 'Pâtes', 'Pain', 'Farine', 'Quinoa', 'Couscous', 'Lentilles'],
  spice: ['Cumin', 'Paprika', 'Curry', 'Curcuma', 'Piment', 'Cannelle', 'Gingembre'],
  fish: ['Saumon', 'Thon', 'Crevettes', 'Sardines', 'Cabillaud'],
  herb: ['Basilic', 'Persil', 'Coriandre', 'Thym', 'Romarin', 'Menthe'],
  oil: ['Huile d\'olive', 'Beurre', 'Huile de tournesol'],
  condiment: ['Moutarde', 'Mayonnaise', 'Soja', 'Vinaigre', 'Ketchup', 'Tahini'],
  nut: ['Noix', 'Amandes', 'Noisettes', 'Pistaches', 'Cacahuètes'],
  legume: ['Lentilles', 'Pois chiches', 'Haricots', 'Fèves'],
  egg: ['Œufs'],
  beverage: ['Vin blanc', 'Vin rouge', 'Jus de citron'],
  other: ['Chocolat', 'Miel', 'Sucre', 'Sel', 'Poivre'],
};

const CATEGORIES: IngredientCategory[] = [
  'vegetable', 'meat', 'dairy', 'fruit', 'grain', 'spice', 'fish', 'herb',
];

type Props = {
  navigation: NativeStackNavigationProp<Record<string, object | undefined>>;
};

export default function ManualInputScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<IngredientCategory>('vegetable');

  const addIngredient = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed || ingredients.includes(trimmed)) return;
    setIngredients(prev => [...prev, trimmed]);
    setSearch('');
    Keyboard.dismiss();
  }, [ingredients]);

  const removeIngredient = useCallback((name: string) => {
    setIngredients(prev => prev.filter(i => i !== name));
  }, []);

  const handleContinue = () => {
    (navigation as any).navigate('ModeSelection', { ingredients });
  };

  const filtered = search.length > 0
    ? Object.values(COMMON_INGREDIENTS).flat().filter(i =>
        i.toLowerCase().includes(search.toLowerCase())
      )
    : COMMON_INGREDIENTS[activeCategory] ?? [];

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Header title={t('ingredients.title')} onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <View style={styles.content}>
          {/* Search bar */}
          <TextInput
            placeholder={t('ingredients.searchPlaceholder')}
            value={search}
            onChangeText={setSearch}
            leftIcon="search-outline"
            onSubmitEditing={() => search.trim() && addIngredient(search.trim())}
            returnKeyType="done"
          />

          {/* Selected chips */}
          {ingredients.length > 0 && (
            <View style={styles.selectedSection}>
              <Text style={styles.selectedCount}>
                {t('ingredients.selected', { count: ingredients.length })}
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipsRow}
              >
                {ingredients.map(ing => (
                  <IngredientChip
                    key={ing}
                    name={ing}
                    onRemove={() => removeIngredient(ing)}
                  />
                ))}
              </ScrollView>
            </View>
          )}

          {/* Category tabs */}
          {search.length === 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tabs}
            >
              {CATEGORIES.map(cat => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.tab, activeCategory === cat && styles.tabActive]}
                  onPress={() => setActiveCategory(cat)}
                >
                  <Text style={styles.tabEmoji}>{CATEGORY_ICONS[cat]}</Text>
                  <Text style={[styles.tabText, activeCategory === cat && styles.tabTextActive]}>
                    {t(`ingredients.categories.${cat}`)}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          {/* Suggestions grid */}
          <FlatList
            data={filtered}
            keyExtractor={item => item}
            numColumns={3}
            renderItem={({ item }) => {
              const isSelected = ingredients.includes(item);
              return (
                <TouchableOpacity
                  style={[styles.suggestionItem, isSelected && styles.suggestionSelected]}
                  onPress={() => isSelected ? removeIngredient(item) : addIngredient(item)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.suggestionText, isSelected && styles.suggestionTextSelected]}>
                    {isSelected && '✓ '}{item}
                  </Text>
                </TouchableOpacity>
              );
            }}
            columnWrapperStyle={styles.suggestionRow}
            showsVerticalScrollIndicator={false}
            style={styles.suggestionList}
          />

          {/* Continue button */}
          <Button
            title={t('ingredients.continue')}
            onPress={handleContinue}
            disabled={ingredients.length < MIN_INGREDIENTS_REQUIRED}
            fullWidth
            size="lg"
            style={styles.continueBtn}
          />
          {ingredients.length < MIN_INGREDIENTS_REQUIRED && (
            <Text style={styles.minHint}>{t('ingredients.minRequired')}</Text>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.white },
  flex: { flex: 1 },
  content: {
    flex: 1,
    padding: Spacing.base,
    gap: Spacing.md,
  },
  selectedSection: { gap: Spacing.xs },
  selectedCount: { ...Typography.captionMedium, color: Colors.textSecondary },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    gap: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  tabs: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.borderLight,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  tabEmoji: { fontSize: 14 },
  tabText: { ...Typography.caption, color: Colors.textSecondary },
  tabTextActive: { color: Colors.primary, fontWeight: '600' },
  suggestionList: { flex: 1 },
  suggestionRow: { gap: Spacing.sm, marginBottom: Spacing.sm },
  suggestionItem: {
    flex: 1,
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.background,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    minHeight: 48,
    justifyContent: 'center',
  },
  suggestionSelected: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  suggestionText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  suggestionTextSelected: {
    color: Colors.primary,
    fontWeight: '600',
  },
  continueBtn: { marginTop: Spacing.sm },
  minHint: {
    ...Typography.caption,
    color: Colors.textTertiary,
    textAlign: 'center',
    marginTop: -Spacing.sm,
  },
});
