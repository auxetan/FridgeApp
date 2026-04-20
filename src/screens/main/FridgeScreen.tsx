import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable, TextInput, Alert, RefreshControl,
} from 'react-native';
import { radius, typography, shadows } from '../../theme';
import { useColors } from '../../theme/useColors';
import ScreenHeader from '../../components/ui/ScreenHeader';
import Chip from '../../components/ui/Chip';
import IconButton from '../../components/ui/IconButton';
import Button from '../../components/ui/Button';
import {
  SearchIcon, FilterIcon, CameraIcon, PlusIcon, ClockIcon, TrashIcon,
} from '../../components/icons';
import { TabKey } from '../../components/ui/TabBar';
import { useApp, Ingredient } from '../../context/AppContext';
import { getIngredientEmoji } from '../../utils/ingredientIcon';
import { useToast } from '../../components/ui/Toast';
import { haptic } from '../../utils/haptics';

type Props = {
  onNavigate: (tab: TabKey) => void;
  onOpenAdd: (openCamera?: boolean) => void;
};

const CATEGORIES = ['Tout', 'Légumes', 'Fruits', 'Laitier', 'Protéines', 'Féculents', 'Condiments', 'Autre'];
type SortBy = 'expiry' | 'name' | 'date';

export default function FridgeScreen({ onNavigate: _, onOpenAdd }: Props) {
  const colors = useColors();
  const { ingredients, removeIngredient } = useApp();
  const toast = useToast();
  const [activeCategory, setActiveCategory] = useState('Tout');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortBy>('expiry');
  const [refreshing, setRefreshing] = useState(false);

  const expiringSoon = React.useMemo(
    () => ingredients.filter((i) => i.expiresIn <= 2),
    [ingredients],
  );

  const sorted = React.useMemo(() => {
    const copy = [...ingredients];
    copy.sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'date') return b.addedAt - a.addedAt;
      return a.expiresIn - b.expiresIn;
    });
    return copy;
  }, [ingredients, sortBy]);

  const filtered = React.useMemo(
    () =>
      sorted.filter((i) => {
        const matchCat = activeCategory === 'Tout' || i.category === activeCategory.toLowerCase();
        const matchQ = !query || i.name.toLowerCase().includes(query.toLowerCase());
        return matchCat && matchQ;
      }),
    [sorted, activeCategory, query],
  );

  const cycleSort = useCallback(() => {
    haptic('selection');
    setSortBy((current) => {
      const opts: SortBy[] = ['expiry', 'name', 'date'];
      return opts[(opts.indexOf(current) + 1) % opts.length];
    });
  }, []);

  const sortLabel = { expiry: 'Expiration', name: 'Nom', date: 'Récent' }[sortBy];

  const handleDelete = useCallback((id: string, name: string) => {
    Alert.alert('Supprimer', `Retirer "${name}" du frigo ?`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          await removeIngredient(id);
          toast.success(`${name} supprimé`);
        },
      },
    ]);
  }, [removeIngredient, toast]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    haptic('light');
    // Data is context-driven; just simulate a small refresh window for UX.
    await new Promise((r) => setTimeout(r, 400));
    setRefreshing(false);
  }, []);

  const styles = React.useMemo(() => makeStyles(colors), [colors]);

  return (
    <ScrollView
      style={styles.wrap}
      contentContainerStyle={{ paddingBottom: 160 }}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }
    >
      <ScreenHeader
        eyebrow="TON INVENTAIRE"
        title="Mon frigo"
        subtitle={`${ingredients.length} ingrédient${ingredients.length !== 1 ? 's' : ''}`}
        right={
          <IconButton tone="dark" onPress={() => onOpenAdd(true)}>
            <CameraIcon size={20} color={colors.white} strokeWidth={2.4} />
          </IconButton>
        }
      />

      {/* Search + sort */}
      <View style={styles.searchRow}>
        <View style={[styles.searchBox, shadows.sm]}>
          <SearchIcon size={20} color={colors.slate} strokeWidth={2.4} />
          <TextInput
            placeholder="Rechercher..."
            placeholderTextColor={colors.mist}
            value={query}
            onChangeText={setQuery}
            style={styles.searchInput}
          />
        </View>
        <Pressable onPress={cycleSort} style={[styles.sortBtn, shadows.sm]}>
          <FilterIcon size={18} color={colors.primary} strokeWidth={2.4} />
          <Text style={styles.sortLabel}>{sortLabel}</Text>
        </Pressable>
      </View>

      {/* Expiry alert */}
      {expiringSoon.length > 0 && (
        <View style={styles.alertCard}>
          <View style={styles.alertIcon}>
            <ClockIcon size={20} color={colors.danger} strokeWidth={2.6} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.alertTitle}>
              {expiringSoon.length} ingrédient{expiringSoon.length > 1 ? 's' : ''} à consommer vite
            </Text>
            <Text style={styles.alertSub}>{expiringSoon.map((i) => i.name).join(' · ')}</Text>
          </View>
        </View>
      )}

      {/* Categories */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catRow}>
        {CATEGORIES.map((c) => (
          <Chip key={c} label={c} selected={activeCategory === c}
            onPress={() => setActiveCategory(c)} style={{ marginRight: 8 }} />
        ))}
      </ScrollView>

      {filtered.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>{ingredients.length === 0 ? 'Frigo vide' : 'Aucun résultat'}</Text>
          <Text style={styles.emptySubtitle}>
            {ingredients.length === 0
              ? 'Ajoute tes ingrédients pour commencer'
              : 'Essaie une autre recherche ou catégorie'}
          </Text>
          {ingredients.length === 0 && (
            <View style={{ marginTop: 16 }}>
              <Button label="Ajouter" size="md" onPress={() => onOpenAdd()} />
            </View>
          )}
        </View>
      ) : (
        <View style={styles.list}>
          {filtered.map((ing) => (
            <IngredientRow key={ing.id} ingredient={ing} onDelete={handleDelete} colors={colors} />
          ))}
        </View>
      )}

      <Pressable style={styles.addRow} onPress={() => onOpenAdd()}>
        <View style={styles.addIcon}>
          <PlusIcon size={22} color={colors.primary} strokeWidth={2.8} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.addTitle}>Ajouter un ingrédient</Text>
          <Text style={styles.addSub}>Manuellement ou via la caméra</Text>
        </View>
      </Pressable>
    </ScrollView>
  );
}

const IngredientRow: React.FC<{
  ingredient: Ingredient;
  onDelete: (id: string, name: string) => void;
  colors: ReturnType<typeof useColors>;
}> = ({ ingredient, onDelete, colors }) => {
  const { id, name, qty, expiresIn, category } = ingredient;
  const tone = expiresIn <= 1 ? 'danger' : expiresIn <= 3 ? 'warning' : 'accent';
  const toneColor = { danger: colors.danger, warning: colors.warning, accent: colors.accent }[tone];
  const toneBg = { danger: colors.dangerLight, warning: colors.warningLight, accent: colors.accentLight }[tone];
  const toneLabel = expiresIn <= 0 ? "Aujourd'hui" : expiresIn === 1 ? 'Demain' : `${expiresIn}j`;

  return (
    <Pressable
      style={({ pressed }) => [
        { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.lg, padding: 14, gap: 12 },
        shadows.sm,
        pressed && { opacity: 0.85 },
      ]}
      onLongPress={() => onDelete(id, name)}
      onPress={() =>
        Alert.alert(name, `${qty} · ${category}\nExpire : ${toneLabel}`, [
          { text: 'Supprimer', style: 'destructive', onPress: () => onDelete(id, name) },
          { text: 'Fermer', style: 'cancel' },
        ])
      }
    >
      <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 26 }}>{getIngredientEmoji(name, category)}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ ...typography.title, color: colors.ink }}>{name}</Text>
        <Text style={{ fontSize: 12, color: colors.slate, fontWeight: '700', marginTop: 2 }}>{qty}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: toneBg, paddingHorizontal: 10, paddingVertical: 7, borderRadius: radius.pill, gap: 6 }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: toneColor }} />
        <Text style={{ fontSize: 11, fontWeight: '800', letterSpacing: -0.1, color: toneColor }}>
          {toneLabel}
        </Text>
      </View>
    </Pressable>
  );
};

const makeStyles = (colors: ReturnType<typeof useColors>) => StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.snow },
  searchRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginTop: 8, gap: 10 },
  searchBox: {
    flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white,
    borderRadius: radius.lg, paddingHorizontal: 14, height: 48, gap: 10,
  },
  searchInput: { flex: 1, ...typography.bodyBold, color: colors.ink },
  sortBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.white,
    borderRadius: radius.lg, paddingHorizontal: 12, height: 48,
  },
  sortLabel: { ...typography.caption, color: colors.primary, fontWeight: '800' },
  alertCard: {
    flexDirection: 'row', alignItems: 'center', marginHorizontal: 20, marginTop: 16,
    padding: 14, backgroundColor: colors.dangerLight, borderRadius: radius.lg,
  },
  alertIcon: {
    width: 40, height: 40, borderRadius: 14, backgroundColor: colors.white,
    alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  alertTitle: { ...typography.bodyBold, color: colors.ink },
  alertSub: { fontSize: 12, color: colors.graphite, marginTop: 2, fontWeight: '600' },
  catRow: { paddingHorizontal: 20, paddingVertical: 16 },
  list: { paddingHorizontal: 20, gap: 10 },
  emptyState: { alignItems: 'center', padding: 40, paddingHorizontal: 32 },
  emptyTitle: { ...typography.h2, color: colors.ink, marginBottom: 8 },
  emptySubtitle: { ...typography.body, color: colors.slate, textAlign: 'center' },
  addRow: {
    flexDirection: 'row', alignItems: 'center', margin: 20, marginTop: 24, padding: 16,
    borderRadius: radius.lg, borderWidth: 2, borderColor: colors.primaryLight, borderStyle: 'dashed', gap: 14,
  },
  addIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  addTitle: { ...typography.title, color: colors.ink },
  addSub: { fontSize: 12, fontWeight: '600', color: colors.slate, marginTop: 2 },
});
