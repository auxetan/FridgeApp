import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, SectionList, TouchableOpacity, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Header from '../../components/common/Header';
import Mascot from '../../components/mascot/Mascot';
import Button from '../../components/common/Button';
import { Colors } from '../../styles/colors';
import { Typography } from '../../styles/typography';
import { Spacing, BorderRadius } from '../../styles/spacing';
import { GenerationHistory } from '../../types/recipe';
import { getHistory } from '../../services/history';
import { useAuth } from '../../context/AuthContext';
import { useMascot } from '../../context/MascotContext';

type Props = {
  navigation: NativeStackNavigationProp<Record<string, object | undefined>>;
};

const MODE_ICONS: Record<string, string> = {
  no_shopping: '🏠',
  with_shopping: '🛒',
  surprise: '🎲',
};

function groupByDate(items: GenerationHistory[], t: (k: string) => string) {
  const map: Record<string, GenerationHistory[]> = {};
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86400000).toDateString();

  for (const item of items) {
    const d = new Date(item.generated_at).toDateString();
    const key = d === today ? t('history.today') : d === yesterday ? t('history.yesterday') : d;
    if (!map[key]) map[key] = [];
    map[key].push(item);
  }
  return Object.entries(map).map(([title, data]) => ({ title, data }));
}

export default function HistoryScreen({ navigation }: Props) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as 'fr' | 'en';
  const { user, guestMode, setGuestMode } = useAuth();
  const { setState } = useMascot();

  const [history, setHistory] = useState<GenerationHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);

  const load = useCallback(async (reset = false) => {
    if (!user?.id) return;
    const p = reset ? 0 : page;
    setLoading(true);
    try {
      const data = await getHistory(user.id, p);
      if (reset) setHistory(data);
      else setHistory(prev => [...prev, ...data]);
      setHasMore(data.length === 20);
      if (!reset) setPage(p + 1);
      if (data.length === 0 && reset) setState('sad', t('history.empty'));
      else setState('idle');
    } finally {
      setLoading(false);
    }
  }, [user?.id, page, setState, t]);

  useEffect(() => { load(true); }, []);

  const sections = groupByDate(history, t);

  if (guestMode && !user?.id) {
    return (
      <SafeAreaView style={styles.safe}>
        <Header title={t('history.title')} />
        <View style={styles.emptyContent}>
          <Mascot size="large" showBubble />
          <Text style={styles.emptyText}>{t('history.loginRequired')}</Text>
          <Button
            title={t('auth.signup')}
            onPress={() => setGuestMode(false)}
            fullWidth
          />
        </View>
      </SafeAreaView>
    );
  }

  if (!loading && history.length === 0) {
    return (
      <SafeAreaView style={styles.safe}>
        <Header title={t('history.title')} />
        <View style={styles.emptyContent}>
          <Mascot size="large" showBubble />
          <Text style={styles.emptyText}>{t('history.empty')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Header title={t('history.title')} />
      <SectionList
        sections={sections}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => load(true)} />}
        showsVerticalScrollIndicator={false}
        stickySectionHeadersEnabled
        onEndReached={() => hasMore && load()}
        onEndReachedThreshold={0.3}
        renderSectionHeader={({ section: { title } }) => (
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{title}</Text>
          </View>
        )}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => (navigation as any).navigate('RecipeGeneration', {
              ingredients: item.detected_ingredients,
              mode: item.mode,
            })}
            activeOpacity={0.85}
          >
            <View style={styles.cardLeft}>
              <View style={styles.modeIcon}>
                <Text style={styles.modeEmoji}>{MODE_ICONS[item.mode] ?? '🍽️'}</Text>
              </View>
              <View style={styles.cardContent}>
                <Text style={styles.cardTime}>
                  {new Date(item.generated_at).toLocaleTimeString(
                    lang === 'fr' ? 'fr-FR' : 'en-US',
                    { hour: '2-digit', minute: '2-digit' }
                  )}
                  {' — '}
                  <Text style={styles.cardMode}>{t(`mode.${item.mode}`)}</Text>
                </Text>
                <Text style={styles.cardIngredients} numberOfLines={1}>
                  {item.detected_ingredients.slice(0, 4).join(', ')}
                  {item.detected_ingredients.length > 4 ? '...' : ''}
                </Text>
                <Text style={styles.cardRecipes}>
                  {t('history.recipesGenerated', { count: item.recipes?.length ?? 3 })}
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textTertiary} />
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  emptyContent: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    padding: Spacing.xl, gap: Spacing.xl,
  },
  emptyText: { ...Typography.h3, color: Colors.textSecondary, textAlign: 'center' },
  list: { paddingBottom: Spacing['4xl'] },
  sectionHeader: {
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  sectionTitle: { ...Typography.captionMedium, color: Colors.textSecondary, fontWeight: '700' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.white,
    padding: Spacing.base,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  cardLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, flex: 1 },
  modeIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modeEmoji: { fontSize: 20 },
  cardContent: { flex: 1, gap: 2 },
  cardTime: { ...Typography.captionMedium, color: Colors.textSecondary },
  cardMode: { color: Colors.primary, fontWeight: '700' },
  cardIngredients: { ...Typography.body, color: Colors.textPrimary },
  cardRecipes: { ...Typography.caption, color: Colors.textTertiary },
});
