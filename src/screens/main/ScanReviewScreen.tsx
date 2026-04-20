import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Image,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { radius, typography, shadows } from '../../theme';
import { useColors } from '../../theme/useColors';
import Button from '../../components/ui/Button';
import Chip from '../../components/ui/Chip';
import { CloseIcon, CheckIcon, TrashIcon, PlusIcon } from '../../components/icons';
import { useApp, IngredientCategory } from '../../context/AppContext';

// Map OpenAI category strings → our IngredientCategory
const CAT_MAP: Record<string, IngredientCategory> = {
  vegetable: 'légumes',
  fruit: 'fruits',
  dairy: 'laitier',
  meat: 'protéines',
  fish: 'protéines',
  egg: 'protéines',
  grain: 'féculents',
  legume: 'féculents',
  spice: 'condiments',
  oil: 'condiments',
  condiment: 'condiments',
  herb: 'condiments',
  nut: 'autre',
  beverage: 'autre',
  leftover: 'autre',
  other: 'autre',
};

export type DetectedItem = {
  id: string;
  name: string;        // name_fr from OpenAI
  qty: string;
  category: IngredientCategory;
  expiresIn: number;
  selected: boolean;
  uncertain: boolean;
};

type Props = {
  photoUri: string;
  detected: DetectedItem[];
  onClose: () => void;
};

const EXPIRY_OPTIONS = [
  { label: 'Auj.', days: 0 },
  { label: '1j', days: 1 },
  { label: '3j', days: 3 },
  { label: '1 sem.', days: 7 },
  { label: '2 sem.', days: 14 },
  { label: '1 mois', days: 30 },
];

export default function ScanReviewScreen({ photoUri, detected, onClose }: Props) {
  const colors = useColors();
  const styles = React.useMemo(() => makeStyles(colors), [colors]);
  const { addIngredients } = useApp();
  const [items, setItems] = useState<DetectedItem[]>(detected);
  const [saving, setSaving] = useState(false);

  const toggle = (id: string) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, selected: !i.selected } : i)));

  const remove = (id: string) =>
    setItems((prev) => prev.filter((i) => i.id !== id));

  const updateName = (id: string, name: string) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, name } : i)));

  const updateQty = (id: string, qty: string) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, qty } : i)));

  const updateExpiry = (id: string, days: number) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, expiresIn: days } : i)));

  const addManual = () => {
    const newItem: DetectedItem = {
      id: Date.now().toString(),
      name: '',
      qty: '1',
      category: 'autre',
      expiresIn: 7,
      selected: true,
      uncertain: false,
    };
    setItems((prev) => [...prev, newItem]);
  };

  const handleConfirm = async () => {
    const toAdd = items.filter((i) => i.selected && i.name.trim().length > 0);
    if (toAdd.length === 0) {
      Alert.alert('Aucun ingrédient sélectionné', 'Sélectionne au moins un ingrédient à ajouter.');
      return;
    }
    setSaving(true);
    await addIngredients(
      toAdd.map((item) => ({
        name: item.name.trim(),
        qty: item.qty,
        category: item.category,
        expiresIn: item.expiresIn,
        photoUri,
      }))
    );
    setSaving(false);
    onClose();
  };

  const selectedCount = items.filter((i) => i.selected).length;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.snow }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={onClose} style={styles.closeBtn}>
          <CloseIcon size={22} color={colors.ink} strokeWidth={2.6} />
        </Pressable>
        <View style={{ flex: 1, marginHorizontal: 12 }}>
          <Text style={styles.headerTitle}>Ingrédients détectés</Text>
          <Text style={styles.headerSub}>{selectedCount} sélectionné{selectedCount !== 1 ? 's' : ''}</Text>
        </View>
        <Pressable onPress={handleConfirm} style={[styles.saveBtn, saving && { opacity: 0.6 }]} disabled={saving}>
          <CheckIcon size={22} color={colors.white} strokeWidth={3} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Photo preview */}
        <Image source={{ uri: photoUri }} style={styles.photo} resizeMode="cover" />

        {/* Legend */}
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.accent }]} />
            <Text style={styles.legendText}>Certain</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.warning }]} />
            <Text style={styles.legendText}>Incertain</Text>
          </View>
        </View>

        {/* Ingredient cards */}
        {items.map((item) => (
          <IngredientCard
            key={item.id}
            item={item}
            onToggle={() => toggle(item.id)}
            onRemove={() => remove(item.id)}
            onChangeName={(t) => updateName(item.id, t)}
            onChangeQty={(t) => updateQty(item.id, t)}
            onChangeExpiry={(d) => updateExpiry(item.id, d)}
          />
        ))}

        {/* Add manual */}
        <Pressable style={styles.addRow} onPress={addManual}>
          <View style={styles.addIcon}>
            <PlusIcon size={20} color={colors.primary} strokeWidth={2.8} />
          </View>
          <Text style={styles.addText}>Ajouter manuellement</Text>
        </Pressable>

        {/* Confirm button */}
        <View style={{ marginTop: 16 }}>
          <Button
            label={saving ? 'Ajout en cours...' : `Ajouter ${selectedCount} ingrédient${selectedCount !== 1 ? 's' : ''}`}
            size="lg"
            onPress={handleConfirm}
          />
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const IngredientCard: React.FC<{
  item: DetectedItem;
  onToggle: () => void;
  onRemove: () => void;
  onChangeName: (t: string) => void;
  onChangeQty: (t: string) => void;
  onChangeExpiry: (d: number) => void;
}> = ({ item, onToggle, onRemove, onChangeName, onChangeQty, onChangeExpiry }) => {
  const colors = useColors();
  const styles = makeStyles(colors);
  const borderColor = item.selected
    ? item.uncertain ? colors.warning : colors.accent
    : colors.cloud;

  return (
    <View style={[styles.card, { borderColor }, !item.selected && styles.cardUnselected]}>
      {/* Top row: checkbox + name + delete */}
      <View style={styles.cardTop}>
        <Pressable onPress={onToggle} style={[styles.checkbox, item.selected && styles.checkboxSelected]}>
          {item.selected && <CheckIcon size={14} color={colors.white} strokeWidth={3} />}
        </Pressable>

        <TextInput
          style={[styles.nameInput, !item.selected && { color: colors.mist }]}
          value={item.name}
          onChangeText={onChangeName}
          placeholder="Nom de l'ingrédient"
          placeholderTextColor={colors.mist}
          editable={item.selected}
        />

        {item.uncertain && (
          <View style={styles.uncertainBadge}>
            <Text style={styles.uncertainText}>?</Text>
          </View>
        )}

        <Pressable onPress={onRemove} style={styles.removeBtn}>
          <TrashIcon size={16} color={colors.mist} strokeWidth={2.4} />
        </Pressable>
      </View>

      {item.selected && (
        <>
          {/* Qty */}
          <View style={styles.qtyRow}>
            <Text style={styles.fieldLabel}>Quantité</Text>
            <TextInput
              style={styles.qtyInput}
              value={item.qty}
              onChangeText={onChangeQty}
              placeholder="ex: 250 g"
              placeholderTextColor={colors.mist}
            />
          </View>

          {/* Expiry */}
          <View>
            <Text style={styles.fieldLabel}>Expire dans</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.expiryRow}
            >
              {EXPIRY_OPTIONS.map((e) => (
                <Chip
                  key={e.days}
                  label={e.label}
                  selected={item.expiresIn === e.days}
                  onPress={() => onChangeExpiry(e.days)}
                  style={{ marginRight: 6 }}
                />
              ))}
            </ScrollView>
          </View>
        </>
      )}
    </View>
  );
};

const makeStyles = (colors: ReturnType<typeof useColors>) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.snow },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 12,
  },
  closeBtn: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { ...typography.h3, color: colors.ink },
  headerSub: { ...typography.caption, color: colors.slate, marginTop: 1 },
  saveBtn: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center',
  },
  scroll: { padding: 20, gap: 12 },
  photo: { width: '100%', height: 180, borderRadius: radius.xl, marginBottom: 4 },
  legendRow: { flexDirection: 'row', gap: 16, marginBottom: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { ...typography.caption, color: colors.slate },
  card: {
    backgroundColor: colors.white, borderRadius: radius.xl,
    padding: 14, gap: 10, borderWidth: 2, ...shadows.sm,
  },
  cardUnselected: { opacity: 0.5 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkbox: {
    width: 26, height: 26, borderRadius: 8,
    borderWidth: 2, borderColor: colors.cloud,
    alignItems: 'center', justifyContent: 'center',
  },
  checkboxSelected: { backgroundColor: colors.accent, borderColor: colors.accent },
  nameInput: {
    flex: 1, ...typography.title, color: colors.ink,
    paddingVertical: 0,
  },
  uncertainBadge: {
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: colors.warningLight, alignItems: 'center', justifyContent: 'center',
  },
  uncertainText: { fontSize: 12, fontWeight: '900', color: colors.warningInk },
  removeBtn: { padding: 4 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  fieldLabel: { ...typography.caption, color: colors.slate, minWidth: 60 },
  qtyInput: {
    flex: 1, ...typography.body, color: colors.ink,
    backgroundColor: colors.paper, borderRadius: radius.sm,
    paddingHorizontal: 10, paddingVertical: 6,
  },
  expiryRow: { paddingVertical: 4 },
  addRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 14, borderRadius: radius.xl,
    borderWidth: 2, borderColor: colors.primaryLight, borderStyle: 'dashed',
  },
  addIcon: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center',
  },
  addText: { ...typography.bodyBold, color: colors.primary },
});
