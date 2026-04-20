import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, SectionList, TouchableOpacity, Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Header from '../../components/common/Header';
import Mascot from '../../components/mascot/Mascot';
import Button from '../../components/common/Button';
import ProgressBar from '../../components/ui/ProgressBar';
import { Colors } from '../../styles/colors';
import { Typography } from '../../styles/typography';
import { Spacing, BorderRadius } from '../../styles/spacing';
import { ShoppingListItem } from '../../types/recipe';
import { useMascot } from '../../context/MascotContext';

type Params = { items: ShoppingListItem[]; generationId?: string };
type Props = {
  navigation: NativeStackNavigationProp<Record<string, object | undefined>>;
  route: RouteProp<{ ShoppingList: Params }, 'ShoppingList'>;
};

const CATEGORY_EMOJIS: Record<string, string> = {
  vegetable: '🥬', dairy: '🧀', meat: '🥩',
  spice: '🌿', grain: '🌾', other: '🛒',
};

function groupByCategory(items: ShoppingListItem[]) {
  const map: Record<string, ShoppingListItem[]> = {};
  for (const item of items) {
    const cat = item.category ?? 'other';
    if (!map[cat]) map[cat] = [];
    map[cat].push(item);
  }
  return Object.entries(map).map(([title, data]) => ({ title, data }));
}

export default function ShoppingListScreen({ navigation, route }: Props) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as 'fr' | 'en';
  const { setState } = useMascot();
  const rawItems: ShoppingListItem[] = route.params?.items ?? [];

  const [items, setItems] = useState(rawItems.map(i => ({ ...i, checked: false })));

  const checkedCount = items.filter(i => i.checked).length;
  const total = items.length;
  const progress = total > 0 ? checkedCount / total : 0;

  useEffect(() => {
    if (total === 0) {
      setState('happy', t('shopping.allDone'));
    } else if (progress >= 1) {
      setState('celebration', t('shopping.complete'), 3000);
    } else if (progress >= 0.5) {
      setState('happy', t('shopping.halfway'));
    } else {
      setState('idle');
    }
  }, [progress, total, setState, t]);

  const toggle = (id: string) => {
    setItems(prev =>
      prev.map(item => item.id === id ? { ...item, checked: !item.checked } : item)
    );
  };

  const checkAll = () => setItems(prev => prev.map(i => ({ ...i, checked: true })));

  const handleShare = async () => {
    const lines = items.map(i => `${i.checked ? '✓' : '○'} ${lang === 'fr' ? i.ingredient_name_fr : (i.ingredient_name_en ?? i.ingredient_name_fr)}${i.quantity ? ` — ${i.quantity}` : ''}`);
    await Share.share({ message: lines.join('\n') }).catch(() => {});
  };

  const sections = groupByCategory(items);

  if (total === 0) {
    return (
      <SafeAreaView style={styles.safe}>
        <Header title={t('shopping.title')} onBack={() => navigation.goBack()} />
        <View style={styles.emptyContent}>
          <Mascot size="large" showBubble />
          <Text style={styles.emptyText}>{t('shopping.allDone')}</Text>
          <Button
            title={t('shopping.goBack')}
            onPress={() => navigation.goBack()}
            fullWidth
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Header title={t('shopping.title')} onBack={() => navigation.goBack()} />

      {/* Progress bar */}
      <View style={styles.progressSection}>
        <View style={styles.progressRow}>
          <Mascot size="small" showBubble={progress > 0.4} />
          <View style={styles.progressInfo}>
            <Text style={styles.progressText}>
              {t('shopping.progress', { done: checkedCount, total })}
            </Text>
            <ProgressBar progress={progress} color={Colors.green} height={6} />
          </View>
        </View>
      </View>

      <SectionList
        sections={sections}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        renderSectionHeader={({ section: { title } }) => (
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {`${CATEGORY_EMOJIS[title] ?? '🛒'} ${t(`shopping.categories.${title}`, { defaultValue: title })}`}
            </Text>
          </View>
        )}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.itemRow, item.checked && styles.itemChecked]}
            onPress={() => toggle(item.id)}
            activeOpacity={0.7}
          >
            <View style={[styles.checkbox, item.checked && styles.checkboxChecked]}>
              {item.checked && <Ionicons name="checkmark" size={14} color={Colors.white} />}
            </View>
            <View style={styles.itemContent}>
              <Text style={[styles.itemName, item.checked && styles.itemNameChecked]}>
                {lang === 'fr' ? item.ingredient_name_fr : (item.ingredient_name_en ?? item.ingredient_name_fr)}
              </Text>
              {item.quantity && (
                <Text style={styles.itemQty}>{item.quantity}</Text>
              )}
            </View>
          </TouchableOpacity>
        )}
        showsVerticalScrollIndicator={false}
        stickySectionHeadersEnabled={false}
      />

      {/* Bottom bar */}
      <View style={styles.bottomBar}>
        <Button
          title={t('shopping.shareList')}
          onPress={handleShare}
          variant="outline"
          style={styles.shareBtn}
        />
        <Button
          title={t('shopping.checkAll')}
          onPress={checkAll}
          style={styles.checkAllBtn}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  emptyContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
    gap: Spacing.xl,
  },
  emptyText: { ...Typography.h3, color: Colors.textSecondary, textAlign: 'center' },
  progressSection: {
    backgroundColor: Colors.white,
    padding: Spacing.base,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  progressInfo: { flex: 1, gap: Spacing.sm },
  progressText: { ...Typography.captionMedium, color: Colors.textSecondary },
  list: { padding: Spacing.base, paddingBottom: 100, gap: Spacing.xs },
  sectionHeader: {
    paddingVertical: Spacing.sm,
    paddingTop: Spacing.lg,
  },
  sectionTitle: { ...Typography.captionMedium, color: Colors.textSecondary, fontWeight: '700' },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    gap: Spacing.md,
    marginBottom: Spacing.xs,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  itemChecked: { opacity: 0.5 },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: Colors.green,
    borderColor: Colors.green,
  },
  itemContent: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemName: { ...Typography.body, color: Colors.textPrimary },
  itemNameChecked: { textDecorationLine: 'line-through', color: Colors.textTertiary },
  itemQty: { ...Typography.caption, color: Colors.textTertiary },
  bottomBar: {
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.base,
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  shareBtn: { flex: 1 },
  checkAllBtn: { flex: 1 },
});
