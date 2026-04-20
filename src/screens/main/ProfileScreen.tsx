import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable, Switch, Alert, Modal, TextInput,
} from 'react-native';
import { radius, typography, shadows } from '../../theme';
import { useColors } from '../../theme/useColors';
import ScreenHeader from '../../components/ui/ScreenHeader';
import Button from '../../components/ui/Button';
import Chip from '../../components/ui/Chip';
import DangerConfirm from '../../components/ui/DangerConfirm';
import {
  SettingsIcon, BellIcon, LeafIcon, BoltIcon, SparkleIcon,
  ChevronRightIcon, HeartIcon, BasketIcon, StarIcon, ChefHatIcon, CheckIcon,
  FlameIcon, PlusIcon, CloseIcon, ClockIcon,
  PotIcon, HourglassIcon, NoEntryIcon,
} from '../../components/icons';
import { TabKey } from '../../components/ui/TabBar';
import { useApp, SkillLevel, TasteId, CookingTimePref } from '../../context/AppContext';
import { searchFoods } from '../../config/commonFoods';
import FavoritesScreen from './FavoritesScreen';
import { useToast } from '../../components/ui/Toast';
import { haptic } from '../../utils/haptics';
import { streakLabel } from '../../utils/cookingStats';
import { requestNotificationPermission, rescheduleAll, cancelAllNotifications } from '../../services/notifications';

type Props = {
  onNavigate: (tab: TabKey) => void;
  onOpenAdd: (openCamera?: boolean) => void;
};

const DIET_OPTIONS = ['Végétarien', 'Vegan', 'Sans gluten', 'Sans lactose', 'Halal', 'Casher', 'Pescétarien', 'Flexitarien'];
const COMMON_ALLERGIES = ['Arachides', 'Fruits à coque', 'Gluten', 'Lactose', 'Œufs', 'Poisson', 'Crustacés', 'Soja', 'Sésame', 'Moutarde'];
const SKILL_LEVELS: { value: SkillLevel; label: string; sub: string }[] = [
  { value: 'beginner', label: 'Débutant', sub: 'Recettes simples, étapes claires' },
  { value: 'intermediate', label: 'Intermédiaire', sub: 'Techniques courantes' },
  { value: 'advanced', label: 'Avancé', sub: 'Techniques professionnelles bienvenues' },
];

// Same options as the onboarding taste picker — keep in sync.
const TASTE_OPTIONS: { id: TasteId; emoji: string; label: string }[] = [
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

// Mirrors the onboarding "Pas touche" slide — keep in sync.
const DISLIKE_COMMON: { emoji: string; label: string }[] = [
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

// Cooking-time presets — mirrored from onboarding. Multi-select: the user
// can tap any combination of these. Empty = no filter ("peu importe").
type TimeIconCmp = React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
const TIME_OPTIONS: { id: CookingTimePref; label: string; hint: string; Icon: TimeIconCmp }[] = [
  { id: 'express', label: 'Express',          hint: 'Moins de 15 min', Icon: BoltIcon       },
  { id: 'quick',   label: 'Rapide',           hint: '15 à 30 min',     Icon: ClockIcon      },
  { id: 'medium',  label: 'Posé',             hint: '30 à 60 min',     Icon: PotIcon        },
  { id: 'long',    label: 'Prends le temps',  hint: '1 h et +',        Icon: HourglassIcon  },
];

export default function ProfileScreen({ onNavigate }: Props) {
  const colors = useColors();
  const {
    user, logout, updateProfile, ingredients, favorites, recipes, clearAllData,
    cookedHistory, cookingStreak,
  } = useApp();
  const toast = useToast();
  const [dietModalVisible, setDietModalVisible] = useState(false);
  const [allergyModalVisible, setAllergyModalVisible] = useState(false);
  const [householdModalVisible, setHouseholdModalVisible] = useState(false);
  const [skillModalVisible, setSkillModalVisible] = useState(false);
  const [tasteModalVisible, setTasteModalVisible] = useState(false);
  const [dislikeModalVisible, setDislikeModalVisible] = useState(false);
  const [timeModalVisible, setTimeModalVisible] = useState(false);
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);
  const [shoppingModalVisible, setShoppingModalVisible] = useState(false);
  const [premiumModalVisible, setPremiumModalVisible] = useState(false);
  const [languageModalVisible, setLanguageModalVisible] = useState(false);
  const [favoritesModalVisible, setFavoritesModalVisible] = useState(false);
  const [clearConfirmVisible, setClearConfirmVisible] = useState(false);
  const [customAllergy, setCustomAllergy] = useState('');
  const [customDislike, setCustomDislike] = useState('');

  if (!user) return null;

  const totalFavs = favorites.size;
  const totalCooked = cookedHistory.length;

  const toggleDiet = (option: string) => {
    haptic('selection');
    const current = user.diet ?? [];
    const next = current.includes(option)
      ? current.filter((d) => d !== option)
      : [...current, option];
    updateProfile({ diet: next });
  };

  const toggleAllergy = (option: string) => {
    haptic('selection');
    const current = user.allergies ?? [];
    const next = current.includes(option)
      ? current.filter((a) => a !== option)
      : [...current, option];
    updateProfile({ allergies: next });
  };

  const addCustomAllergy = () => {
    const trimmed = customAllergy.trim();
    if (!trimmed) return;
    const current = user.allergies ?? [];
    if (current.some((a) => a.toLowerCase() === trimmed.toLowerCase())) {
      toast.warning('Déjà dans la liste');
      return;
    }
    haptic('success');
    updateProfile({ allergies: [...current, trimmed] });
    setCustomAllergy('');
  };

  const removeAllergy = (option: string) => {
    haptic('light');
    updateProfile({ allergies: (user.allergies ?? []).filter((a) => a !== option) });
  };

  const changeHousehold = (delta: number) => {
    haptic('selection');
    const next = Math.max(1, Math.min(20, (user.householdSize ?? 2) + delta));
    updateProfile({ householdSize: next });
  };

  const setSkill = (level: SkillLevel) => {
    haptic('selection');
    updateProfile({ skillLevel: level });
    setSkillModalVisible(false);
  };

  const toggleTaste = (id: TasteId) => {
    haptic('selection');
    const current = user.tastePreferences ?? [];
    const next = current.includes(id)
      ? current.filter((t) => t !== id)
      : [...current, id];
    updateProfile({ tastePreferences: next });
  };

  // Dislikes — stored as free-form string array (case-insensitive dedup).
  const toggleDislike = (label: string) => {
    haptic('selection');
    const current = user.dislikes ?? [];
    const next = current.some((d) => d.toLowerCase() === label.toLowerCase())
      ? current.filter((d) => d.toLowerCase() !== label.toLowerCase())
      : [...current, label];
    updateProfile({ dislikes: next });
  };

  const addCustomDislike = () => {
    const trimmed = customDislike.trim();
    if (!trimmed) return;
    const current = user.dislikes ?? [];
    if (current.some((d) => d.toLowerCase() === trimmed.toLowerCase())) {
      toast.warning('Déjà dans la liste');
      return;
    }
    haptic('success');
    updateProfile({ dislikes: [...current, trimmed] });
    setCustomDislike('');
  };

  const removeDislike = (label: string) => {
    haptic('light');
    updateProfile({ dislikes: (user.dislikes ?? []).filter((d) => d !== label) });
  };

  const toggleCookingTime = (id: CookingTimePref) => {
    haptic('selection');
    const current = user.cookingTimes ?? [];
    const next = current.includes(id)
      ? current.filter((t) => t !== id)
      : [...current, id];
    updateProfile({ cookingTimes: next });
  };

  const skillDisplay = SKILL_LEVELS.find((s) => s.value === user.skillLevel)?.label ?? 'Intermédiaire';

  // Human-readable summary for the Préférences row.
  const tastesCount = user.tastePreferences?.length ?? 0;
  const tastesDisplay = tastesCount === 0
    ? 'Aucun, ajoute tes envies'
    : TASTE_OPTIONS
        .filter((t) => user.tastePreferences?.includes(t.id))
        .map((t) => `${t.emoji} ${t.label}`)
        .join(' · ');

  const dislikesCount = user.dislikes?.length ?? 0;
  const dislikesDisplay = dislikesCount === 0
    ? 'Aucun, tout passe'
    : (user.dislikes ?? []).join(' · ');

  const timePrefs = user.cookingTimes ?? [];
  const timeDisplay = timePrefs.length === 0
    ? 'Peu importe, tout le spectre'
    : TIME_OPTIONS.filter((t) => timePrefs.includes(t.id)).map((t) => t.label).join(' · ');

  const handleLogout = () => {
    Alert.alert('Déconnexion', 'Tu veux vraiment te déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Déconnexion',
        style: 'destructive',
        onPress: async () => {
          await logout();
          toast.success('À bientôt !');
        },
      },
    ]);
  };

  const handleClearData = () => {
    setSettingsModalVisible(false);
    setTimeout(() => setClearConfirmVisible(true), 280);
  };

  const confirmClearData = async () => {
    await clearAllData();
    setClearConfirmVisible(false);
    toast.success('Données effacées');
  };

  const handleNotificationsToggle = async (v: boolean) => {
    if (v) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        toast.warning('Autorise les notifications dans les réglages système');
        return;
      }
      await updateProfile({ notifications: true });
      await rescheduleAll(ingredients);
      toast.success('Rappels d\'expiration activés');
    } else {
      await updateProfile({ notifications: false });
      await cancelAllNotifications();
    }
  };

  // Shopping list generation
  const missingIngredients = (() => {
    const favRecipes = recipes.filter((r) => favorites.has(r.id));
    if (favRecipes.length === 0) return null;
    const missing = favRecipes
      .flatMap((r) => r.matchIngredients)
      .filter((ing) => !ingredients.some((i) => i.name.toLowerCase().includes(ing.toLowerCase())));
    return [...new Set(missing)];
  })();

  const styles = React.useMemo(() => makeStyles(colors), [colors]);

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={{ paddingBottom: 160 }} showsVerticalScrollIndicator={false}>
      <ScreenHeader title="Profil" />

      {/* User card */}
      <View style={[styles.userCard, shadows.md]}>
        <View style={styles.userBg} />
        <View style={styles.userBg2} />
        <View style={styles.avatarBig}>
          <Text style={styles.avatarBigText}>{(user.name[0] ?? '?').toUpperCase()}</Text>
        </View>
        <Text style={styles.userName}>{user.name}</Text>
        {user.email ? <Text style={styles.userEmail}>{user.email}</Text> : null}
        <View style={styles.planRow}>
          <View style={styles.planBadge}>
            <SparkleIcon size={14} color={colors.warning} strokeWidth={2.8} />
            <Text style={styles.planText}>PLAN PRO</Text>
          </View>
          {cookingStreak > 0 && (
            <View style={[styles.streakBadge, { backgroundColor: colors.primaryLight }]}>
              <FlameIcon size={12} color={colors.primary} strokeWidth={2.8} />
              <Text style={[styles.streakText, { color: colors.primary }]}>
                {streakLabel(cookingStreak)} d'affilée
              </Text>
            </View>
          )}
        </View>
        {user.diet.length > 0 && (
          <Text style={styles.planSub}>{user.diet.join(' · ')}</Text>
        )}
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <StatBlock value={String(ingredients.length)} label="Frigo"
          icon={<ChefHatIcon size={18} color={colors.primary} strokeWidth={2.6} />}
          onPress={() => onNavigate('fridge')} colors={colors} />
        <StatBlock value={String(totalFavs)} label="Favoris"
          icon={<HeartIcon size={18} color={colors.danger} strokeWidth={2.6} filled />}
          onPress={() => setFavoritesModalVisible(true)} colors={colors} />
        <StatBlock value={String(totalCooked)} label="Cuisinés"
          icon={<FlameIcon size={18} color={colors.primary} strokeWidth={2.6} />}
          onPress={() => {}} colors={colors} />
      </View>

      {/* Préférences */}
      <Text style={styles.sectionTitle}>Préférences</Text>
      <View style={styles.group}>
        <RowItem colors={colors}
          icon={<BellIcon size={20} color={colors.ink} strokeWidth={2.4} />}
          title="Notifications"
          subtitle="Rappels et nouvelles recettes"
          right={
            <Switch
              value={user.notifications}
              onValueChange={handleNotificationsToggle}
              trackColor={{ false: colors.cloud, true: colors.primary }}
              thumbColor={colors.white}
              ios_backgroundColor={colors.cloud}
            />
          }
        />
        <RowSep colors={colors} />
        <RowItem colors={colors}
          icon={<HeartIcon size={20} color={colors.ink} strokeWidth={2.4} />}
          title="Mes goûts"
          subtitle={tastesDisplay}
          chevron
          onPress={() => setTasteModalVisible(true)}
        />
        <RowSep colors={colors} />
        <RowItem colors={colors}
          icon={<NoEntryIcon size={20} color={colors.ink} strokeWidth={2.4} />}
          title="Pas touche"
          subtitle={dislikesDisplay}
          chevron
          onPress={() => setDislikeModalVisible(true)}
        />
        <RowSep colors={colors} />
        <RowItem colors={colors}
          icon={<ClockIcon size={20} color={colors.ink} strokeWidth={2.4} />}
          title="Temps en cuisine"
          subtitle={timeDisplay}
          chevron
          onPress={() => setTimeModalVisible(true)}
        />
        <RowSep colors={colors} />
        <RowItem colors={colors}
          icon={<LeafIcon size={20} color={colors.ink} strokeWidth={2.4} />}
          title="Régime alimentaire"
          subtitle={user.diet.length > 0 ? user.diet.join(' · ') : 'Aucune restriction'}
          chevron
          onPress={() => setDietModalVisible(true)}
        />
        <RowSep colors={colors} />
        <RowItem colors={colors}
          icon={<CloseIcon size={20} color={colors.ink} strokeWidth={2.4} />}
          title="Allergies & intolérances"
          subtitle={user.allergies.length > 0 ? user.allergies.join(' · ') : 'Aucune'}
          chevron
          onPress={() => setAllergyModalVisible(true)}
        />
        <RowSep colors={colors} />
        <RowItem colors={colors}
          icon={<ChefHatIcon size={20} color={colors.ink} strokeWidth={2.4} />}
          title="Taille du foyer"
          subtitle={`${user.householdSize} personne${user.householdSize > 1 ? 's' : ''}`}
          chevron
          onPress={() => setHouseholdModalVisible(true)}
        />
        <RowSep colors={colors} />
        <RowItem colors={colors}
          icon={<FlameIcon size={20} color={colors.ink} strokeWidth={2.4} />}
          title="Niveau en cuisine"
          subtitle={skillDisplay}
          chevron
          onPress={() => setSkillModalVisible(true)}
        />
        <RowSep colors={colors} />
        <RowItem colors={colors}
          icon={<BoltIcon size={20} color={colors.ink} strokeWidth={2.4} />}
          title="Mode sombre"
          subtitle="Thème automatique"
          right={
            <Switch
              value={user.darkMode}
              onValueChange={(v) => updateProfile({ darkMode: v })}
              trackColor={{ false: colors.cloud, true: colors.ink }}
              thumbColor={colors.white}
              ios_backgroundColor={colors.cloud}
            />
          }
        />
      </View>

      {/* Premium */}
      <Text style={styles.sectionTitle}>Abonnement</Text>
      <View style={styles.group}>
        <RowItem colors={colors}
          icon={<SparkleIcon size={20} color={colors.warning} strokeWidth={2.8} />}
          title="Passer Premium"
          subtitle="Recettes IA illimitées · Scan sans limite"
          chevron
          onPress={() => setPremiumModalVisible(true)}
        />
      </View>

      {/* Compte */}
      <Text style={styles.sectionTitle}>Compte</Text>
      <View style={styles.group}>
        <RowItem colors={colors}
          icon={<HeartIcon size={20} color={colors.ink} strokeWidth={2.4} />}
          title="Mes favoris"
          subtitle={`${totalFavs} recette${totalFavs !== 1 ? 's' : ''} sauvegardée${totalFavs !== 1 ? 's' : ''}`}
          chevron
          onPress={() => setFavoritesModalVisible(true)}
        />
        <RowSep colors={colors} />
        <RowItem colors={colors}
          icon={<BasketIcon size={20} color={colors.ink} strokeWidth={2.4} />}
          title="Liste de courses"
          subtitle="Basée sur tes recettes favorites"
          chevron
          onPress={() => setShoppingModalVisible(true)}
        />
        <RowSep colors={colors} />
        <RowItem colors={colors}
          icon={<SettingsIcon size={20} color={colors.ink} strokeWidth={2.4} />}
          title="Paramètres avancés"
          subtitle="Données · Confidentialité"
          chevron
          onPress={() => setSettingsModalVisible(true)}
        />
      </View>

      <View style={{ paddingHorizontal: 20, marginTop: 24 }}>
        <Button label="Déconnexion" variant="ghost" onPress={handleLogout} />
      </View>

      <Text style={styles.version}>FridgeApp v1.0.0</Text>

      {/* ── Diet Modal ── */}
      <Modal visible={dietModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.sheet, { backgroundColor: colors.white }]}>
            <View style={[styles.sheetHandle, { backgroundColor: colors.cloud }]} />
            <Text style={[styles.sheetTitle, { color: colors.ink }]}>Régime alimentaire</Text>
            <Text style={[styles.sheetSubtitle, { color: colors.slate }]}>
              Sélectionne tes restrictions
            </Text>
            <View style={{ gap: 2 }}>
              {DIET_OPTIONS.map((opt) => {
                const active = user.diet.includes(opt);
                return (
                  <Pressable key={opt} onPress={() => toggleDiet(opt)}
                    style={({ pressed }) => [
                      styles.dietRow,
                      { backgroundColor: active ? colors.primaryLight : colors.paper },
                      pressed && { opacity: 0.8 },
                    ]}>
                    <Text style={[styles.dietLabel, { color: active ? colors.primary : colors.ink }]}>{opt}</Text>
                    {active && <CheckIcon size={18} color={colors.primary} strokeWidth={3} />}
                  </Pressable>
                );
              })}
            </View>
            <View style={{ marginTop: 16 }}>
              <Button label="Terminer" size="lg" onPress={() => setDietModalVisible(false)} />
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Allergies Modal ── */}
      <Modal visible={allergyModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.sheet, { backgroundColor: colors.white }]}>
            <View style={[styles.sheetHandle, { backgroundColor: colors.cloud }]} />
            <Text style={[styles.sheetTitle, { color: colors.ink }]}>Allergies & intolérances</Text>
            <Text style={[styles.sheetSubtitle, { color: colors.slate }]}>
              L'IA évitera ces ingrédients dans toutes les recettes.
            </Text>

            {/* Active allergies as removable chips */}
            {user.allergies.length > 0 && (
              <View style={styles.allergyChipsRow}>
                {user.allergies.map((a) => (
                  <Pressable key={a} onPress={() => removeAllergy(a)}
                    style={[styles.allergyChip, { backgroundColor: colors.dangerLight }]}>
                    <Text style={{ ...typography.caption, color: colors.danger, fontWeight: '800' }}>{a}</Text>
                    <CloseIcon size={12} color={colors.danger} strokeWidth={3} />
                  </Pressable>
                ))}
              </View>
            )}

            <Text style={[styles.label, { color: colors.graphite }]}>Fréquentes</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
              {COMMON_ALLERGIES.map((opt) => {
                const active = user.allergies.includes(opt);
                return (
                  <Chip key={opt} label={opt} selected={active}
                    tone={active ? 'danger' : 'default'}
                    onPress={() => toggleAllergy(opt)} />
                );
              })}
            </ScrollView>

            <Text style={[styles.label, { color: colors.graphite, marginTop: 16 }]}>Ajouter une allergie personnalisée</Text>
            <View style={styles.customAllergyRow}>
              <TextInput
                style={[styles.customAllergyInput, { backgroundColor: colors.paper, color: colors.ink }]}
                placeholder="ex: Kiwi, sulfite…"
                placeholderTextColor={colors.mist}
                value={customAllergy}
                onChangeText={setCustomAllergy}
                onSubmitEditing={addCustomAllergy}
                returnKeyType="done"
              />
              <Pressable onPress={addCustomAllergy}
                style={[styles.customAllergyBtn, { backgroundColor: colors.primary }]}>
                <PlusIcon size={20} color={colors.white} strokeWidth={3} />
              </Pressable>
            </View>

            <View style={{ marginTop: 20 }}>
              <Button label="Terminer" size="lg" onPress={() => setAllergyModalVisible(false)} />
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Household Size Modal ── */}
      <Modal visible={householdModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.sheet, { backgroundColor: colors.white }]}>
            <View style={[styles.sheetHandle, { backgroundColor: colors.cloud }]} />
            <Text style={[styles.sheetTitle, { color: colors.ink }]}>Taille du foyer</Text>
            <Text style={[styles.sheetSubtitle, { color: colors.slate }]}>
              Les quantités des recettes s'adaptent automatiquement.
            </Text>

            <View style={styles.stepperWrap}>
              <Pressable onPress={() => changeHousehold(-1)}
                style={[styles.stepperBtn, { backgroundColor: colors.paper }]}>
                <Text style={{ fontSize: 28, fontWeight: '900', color: colors.ink }}>−</Text>
              </Pressable>
              <View style={styles.stepperValue}>
                <Text style={[styles.stepperNumber, { color: colors.ink }]}>{user.householdSize}</Text>
                <Text style={[styles.stepperLabel, { color: colors.slate }]}>
                  personne{user.householdSize > 1 ? 's' : ''}
                </Text>
              </View>
              <Pressable onPress={() => changeHousehold(1)}
                style={[styles.stepperBtn, { backgroundColor: colors.primary }]}>
                <Text style={{ fontSize: 28, fontWeight: '900', color: colors.white }}>+</Text>
              </Pressable>
            </View>

            <View style={{ marginTop: 24 }}>
              <Button label="Terminer" size="lg" onPress={() => setHouseholdModalVisible(false)} />
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Skill Level Modal ── */}
      <Modal visible={skillModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.sheet, { backgroundColor: colors.white }]}>
            <View style={[styles.sheetHandle, { backgroundColor: colors.cloud }]} />
            <Text style={[styles.sheetTitle, { color: colors.ink }]}>Niveau en cuisine</Text>
            <Text style={[styles.sheetSubtitle, { color: colors.slate }]}>
              On adapte la complexité des recettes à ton niveau.
            </Text>

            <View style={{ gap: 10 }}>
              {SKILL_LEVELS.map((lvl) => {
                const active = user.skillLevel === lvl.value;
                return (
                  <Pressable key={lvl.value} onPress={() => setSkill(lvl.value)}
                    style={({ pressed }) => [
                      styles.skillOption,
                      {
                        backgroundColor: active ? colors.primaryLight : colors.paper,
                        borderColor: active ? colors.primary : 'transparent',
                      },
                      pressed && { opacity: 0.85 },
                    ]}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ ...typography.bodyBold, color: active ? colors.primary : colors.ink }}>
                        {lvl.label}
                      </Text>
                      <Text style={{ ...typography.caption, color: colors.slate, marginTop: 2 }}>
                        {lvl.sub}
                      </Text>
                    </View>
                    {active && <CheckIcon size={20} color={colors.primary} strokeWidth={3} />}
                  </Pressable>
                );
              })}
            </View>

            <View style={{ marginTop: 16 }}>
              <Button label="Fermer" variant="ghost" onPress={() => setSkillModalVisible(false)} />
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Tastes Modal ── */}
      <Modal visible={tasteModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.sheet, { backgroundColor: colors.white }]}>
            <View style={[styles.sheetHandle, { backgroundColor: colors.cloud }]} />
            <Text style={[styles.sheetTitle, { color: colors.ink }]}>Mes goûts</Text>
            <Text style={[styles.sheetSubtitle, { color: colors.slate }]}>
              Ce que tu aimes manger — l'IA s'en sert pour te proposer des recettes qui te ressemblent.
            </Text>

            <View style={styles.tasteGrid}>
              {TASTE_OPTIONS.map((t) => {
                const active = user.tastePreferences?.includes(t.id) ?? false;
                return (
                  <Pressable
                    key={t.id}
                    onPress={() => toggleTaste(t.id)}
                    hitSlop={4}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: active }}
                    style={[
                      styles.tasteChip,
                      {
                        backgroundColor: active ? colors.primary : colors.paper,
                        borderColor: active ? colors.primary : colors.cloud,
                      },
                    ]}
                  >
                    <Text style={styles.tasteEmoji}>{t.emoji}</Text>
                    <Text
                      style={[
                        styles.tasteLabel,
                        { color: active ? colors.white : colors.ink },
                      ]}
                      numberOfLines={1}
                    >
                      {t.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={{ fontSize: 12, color: colors.slate, marginTop: 14, fontStyle: 'italic' }}>
              {tastesCount === 0
                ? 'Tape autant que tu veux — ou laisse vide.'
                : `${tastesCount} sélection${tastesCount > 1 ? 's' : ''}.`}
            </Text>

            <View style={{ marginTop: 20 }}>
              <Button label="Terminer" size="lg" onPress={() => setTasteModalVisible(false)} />
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Dislikes Modal ── */}
      <Modal visible={dislikeModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.sheet, { backgroundColor: colors.white }]}>
            <View style={[styles.sheetHandle, { backgroundColor: colors.cloud }]} />
            <Text style={[styles.sheetTitle, { color: colors.ink }]}>Pas touche</Text>
            <Text style={[styles.sheetSubtitle, { color: colors.slate }]}>
              Ces ingrédients ne tomberont jamais dans tes recettes, même en accompagnement.
            </Text>

            {/* Active dislikes as removable chips */}
            {(user.dislikes?.length ?? 0) > 0 && (
              <View style={styles.allergyChipsRow}>
                {(user.dislikes ?? []).map((d) => (
                  <Pressable
                    key={d}
                    onPress={() => removeDislike(d)}
                    style={[styles.allergyChip, { backgroundColor: colors.dangerLight }]}
                  >
                    <Text style={{ ...typography.caption, color: colors.danger, fontWeight: '800' }}>{d}</Text>
                    <CloseIcon size={12} color={colors.danger} strokeWidth={3} />
                  </Pressable>
                ))}
              </View>
            )}

            <Text style={[styles.label, { color: colors.graphite }]}>Fréquents</Text>
            <View style={styles.tasteGrid}>
              {DISLIKE_COMMON.map((d) => {
                const active = (user.dislikes ?? []).some(
                  (x) => x.toLowerCase() === d.label.toLowerCase()
                );
                return (
                  <Pressable
                    key={d.label}
                    onPress={() => toggleDislike(d.label)}
                    hitSlop={4}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: active }}
                    style={[
                      styles.tasteChip,
                      {
                        backgroundColor: active ? colors.danger : colors.paper,
                        borderColor: active ? colors.danger : colors.cloud,
                      },
                    ]}
                  >
                    <Text style={styles.tasteEmoji}>{d.emoji}</Text>
                    <Text
                      style={[
                        styles.tasteLabel,
                        { color: active ? colors.white : colors.ink },
                      ]}
                      numberOfLines={1}
                    >
                      {d.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: colors.graphite, marginTop: 16 }]}>
              Cherche un ingrédient
            </Text>
            <View style={styles.customAllergyRow}>
              <TextInput
                style={[styles.customAllergyInput, { backgroundColor: colors.paper, color: colors.ink }]}
                placeholder="ex: câpres, fenouil, anchois…"
                placeholderTextColor={colors.mist}
                value={customDislike}
                onChangeText={setCustomDislike}
                onSubmitEditing={addCustomDislike}
                returnKeyType="done"
                autoCorrect={false}
                autoCapitalize="none"
              />
              <Pressable
                onPress={addCustomDislike}
                style={[styles.customAllergyBtn, { backgroundColor: colors.danger }]}
                accessibilityLabel="Ajouter cet ingrédient"
              >
                <PlusIcon size={20} color={colors.white} strokeWidth={3} />
              </Pressable>
            </View>

            {/* Live search suggestions — only appears when user is typing. */}
            {customDislike.trim().length > 0 && (() => {
              const results = searchFoods(customDislike, 10);
              if (results.length === 0) {
                return (
                  <Text style={{ ...typography.caption, color: colors.slate, marginTop: 10, fontStyle: 'italic' }}>
                    Aucune correspondance. Appuie sur + pour l'ajouter quand même.
                  </Text>
                );
              }
              return (
                <ScrollView
                  style={styles.searchResultsWrap}
                  contentContainerStyle={{ paddingVertical: 4 }}
                  keyboardShouldPersistTaps="handled"
                  nestedScrollEnabled
                  showsVerticalScrollIndicator={false}
                >
                  {results.map((f) => {
                    const already = (user.dislikes ?? []).some(
                      (x) => x.toLowerCase() === f.label.toLowerCase()
                    );
                    return (
                      <Pressable
                        key={f.label}
                        onPress={() => {
                          if (already) {
                            toast.warning('Déjà dans la liste');
                            return;
                          }
                          haptic('success');
                          updateProfile({ dislikes: [...(user.dislikes ?? []), f.label] });
                          setCustomDislike('');
                        }}
                        style={({ pressed }) => [
                          styles.searchRow,
                          { borderBottomColor: colors.paper },
                          pressed && { backgroundColor: colors.paper },
                        ]}
                      >
                        <Text style={styles.searchRowEmoji}>{f.emoji}</Text>
                        <Text style={[styles.searchRowLabel, { color: colors.ink }]} numberOfLines={1}>
                          {f.label}
                        </Text>
                        {already ? (
                          <Text style={{ ...typography.caption, color: colors.slate, fontStyle: 'italic' }}>
                            ajouté
                          </Text>
                        ) : (
                          <PlusIcon size={16} color={colors.danger} strokeWidth={3} />
                        )}
                      </Pressable>
                    );
                  })}
                </ScrollView>
              );
            })()}

            <View style={{ marginTop: 20 }}>
              <Button label="Terminer" size="lg" onPress={() => setDislikeModalVisible(false)} />
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Cooking time Modal (multi-select) ── */}
      <Modal visible={timeModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.sheet, { backgroundColor: colors.white }]}>
            <View style={[styles.sheetHandle, { backgroundColor: colors.cloud }]} />
            <Text style={[styles.sheetTitle, { color: colors.ink }]}>Temps en cuisine</Text>
            <Text style={[styles.sheetSubtitle, { color: colors.slate }]}>
              Coche les créneaux qui te conviennent. Laisse vide pour tout accepter.
            </Text>

            <View style={{ gap: 10 }}>
              {TIME_OPTIONS.map((opt) => {
                const active = timePrefs.includes(opt.id);
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => toggleCookingTime(opt.id)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: active }}
                    style={({ pressed }) => [
                      styles.timeRow,
                      {
                        borderColor: active ? colors.primary : colors.cloud,
                        backgroundColor: active ? colors.primaryLight : colors.paper,
                      },
                      pressed && { opacity: 0.85 },
                    ]}
                  >
                    <View
                      style={[
                        styles.timeRowIcon,
                        { backgroundColor: active ? colors.primary : colors.white },
                      ]}
                    >
                      <opt.Icon
                        size={20}
                        color={active ? colors.white : colors.primary}
                        strokeWidth={2.4}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ ...typography.bodyBold, color: active ? colors.primary : colors.ink }}>
                        {opt.label}
                      </Text>
                      <Text style={{ ...typography.caption, color: colors.slate, marginTop: 2 }}>
                        {opt.hint}
                      </Text>
                    </View>
                    {active && <CheckIcon size={18} color={colors.primary} strokeWidth={3} />}
                  </Pressable>
                );
              })}
            </View>

            <View style={{ marginTop: 16 }}>
              <Button label="Terminer" size="lg" onPress={() => setTimeModalVisible(false)} />
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Shopping Modal ── */}
      <Modal visible={shoppingModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.sheet, { backgroundColor: colors.white }]}>
            <View style={[styles.sheetHandle, { backgroundColor: colors.cloud }]} />
            <Text style={[styles.sheetTitle, { color: colors.ink }]}>Liste de courses</Text>
            {missingIngredients === null ? (
              <Text style={[styles.sheetSubtitle, { color: colors.slate, marginBottom: 20 }]}>
                Ajoute des recettes en favoris d'abord pour générer ta liste.
              </Text>
            ) : missingIngredients.length === 0 ? (
              <View style={[styles.shoppingAll, { backgroundColor: colors.accentLight }]}>
                <Text style={{ fontSize: 28 }}>✅</Text>
                <Text style={[styles.shoppingAllText, { color: colors.accentDark }]}>
                  Tu as tous les ingrédients pour tes recettes favorites !
                </Text>
              </View>
            ) : (
              <>
                <Text style={[styles.sheetSubtitle, { color: colors.slate }]}>
                  {missingIngredients.length} ingrédient{missingIngredients.length > 1 ? 's' : ''} manquant{missingIngredients.length > 1 ? 's' : ''}
                </Text>
                <ScrollView style={{ maxHeight: 300 }} showsVerticalScrollIndicator={false}>
                  {missingIngredients.map((item, idx) => (
                    <View key={idx} style={[styles.shoppingItem, { borderBottomColor: colors.paper }]}>
                      <View style={[styles.shoppingDot, { backgroundColor: colors.primary }]} />
                      <Text style={[styles.shoppingText, { color: colors.ink }]}>{item}</Text>
                    </View>
                  ))}
                </ScrollView>
              </>
            )}
            <View style={{ marginTop: 16 }}>
              <Button label="Fermer" variant="ghost" onPress={() => setShoppingModalVisible(false)} />
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Advanced Settings Modal ── */}
      <Modal visible={settingsModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.sheet, { backgroundColor: colors.white }]}>
            <View style={[styles.sheetHandle, { backgroundColor: colors.cloud }]} />
            <Text style={[styles.sheetTitle, { color: colors.ink }]}>Paramètres avancés</Text>

            {/* Language selector */}
            <Pressable
              onPress={() => { setSettingsModalVisible(false); setTimeout(() => setLanguageModalVisible(true), 280); }}
              style={({ pressed }) => [
                styles.langRow,
                { backgroundColor: colors.paper },
                pressed && { opacity: 0.8 },
              ]}
            >
              <Text style={{ fontSize: 22 }}>{user.language === 'en' ? '🇬🇧' : '🇫🇷'}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ ...typography.bodyBold, color: colors.ink }}>Langue</Text>
                <Text style={{ ...typography.caption, color: colors.slate, marginTop: 2 }}>
                  {user.language === 'en' ? 'English' : 'Français'}
                </Text>
              </View>
              <ChevronRightIcon size={18} color={colors.mist} strokeWidth={2.6} />
            </Pressable>

            <View style={[styles.infoCard, { backgroundColor: colors.paper, marginTop: 12 }]}>
              <Row label="Version" value="1.0.0" colors={colors} />
              <Row label="Stockage" value="Local (AsyncStorage)" colors={colors} />
              <Row label="Ingrédients" value={String(ingredients.length)} colors={colors} />
            </View>
            <View style={{ gap: 10, marginTop: 16 }}>
              <Button
                label="Effacer mes données"
                variant="ghost"
                onPress={handleClearData}
              />
              <Button label="Fermer" onPress={() => setSettingsModalVisible(false)} />
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Language Modal ── */}
      <Modal visible={languageModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.sheet, { backgroundColor: colors.white }]}>
            <View style={[styles.sheetHandle, { backgroundColor: colors.cloud }]} />
            <Text style={[styles.sheetTitle, { color: colors.ink }]}>Langue</Text>
            <Text style={[styles.sheetSubtitle, { color: colors.slate }]}>
              Choisis la langue de l'application
            </Text>
            <View style={{ gap: 8 }}>
              {([
                { code: 'fr' as const, label: 'Français', flag: '🇫🇷' },
                { code: 'en' as const, label: 'English', flag: '🇬🇧' },
              ]).map((lang) => {
                const active = user.language === lang.code;
                return (
                  <Pressable
                    key={lang.code}
                    onPress={async () => {
                      await updateProfile({ language: lang.code });
                      setLanguageModalVisible(false);
                    }}
                    style={({ pressed }) => [
                      styles.langOption,
                      { backgroundColor: active ? colors.primaryLight : colors.paper },
                      pressed && { opacity: 0.85 },
                    ]}
                  >
                    <Text style={{ fontSize: 26 }}>{lang.flag}</Text>
                    <Text style={[styles.langOptionLabel, { color: active ? colors.primary : colors.ink }]}>
                      {lang.label}
                    </Text>
                    {active && <CheckIcon size={20} color={colors.primary} strokeWidth={3} />}
                  </Pressable>
                );
              })}
            </View>
            <View style={{ marginTop: 16 }}>
              <Button label="Terminer" size="lg" onPress={() => setLanguageModalVisible(false)} />
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Favorites Modal ── */}
      <Modal
        visible={favoritesModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setFavoritesModalVisible(false)}
      >
        <FavoritesScreen onClose={() => setFavoritesModalVisible(false)} />
      </Modal>

      {/* ── Destructive data-wipe ── */}
      <DangerConfirm
        visible={clearConfirmVisible}
        title="Effacer toutes les données ?"
        message="Tes ingrédients, favoris et recettes seront supprimés définitivement."
        confirmWord="EFFACER"
        confirmLabel="Tout effacer"
        onConfirm={confirmClearData}
        onCancel={() => setClearConfirmVisible(false)}
      />

      {/* ── Premium Modal ── */}
      <Modal visible={premiumModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.sheet, { backgroundColor: colors.white }]}>
            <View style={[styles.sheetHandle, { backgroundColor: colors.cloud }]} />
            <View style={[styles.premiumHero, { backgroundColor: colors.ink }]}>
              <View style={[styles.premiumBadge, { backgroundColor: colors.warning }]}>
                <SparkleIcon size={14} color={colors.ink} strokeWidth={3} />
                <Text style={[styles.premiumBadgeText, { color: colors.ink }]}>PRO</Text>
              </View>
              <Text style={[styles.premiumTitle, { color: colors.white }]}>Passe en Premium</Text>
              <Text style={styles.premiumSub}>Débloque tout le potentiel de FridgeApp</Text>
            </View>

            <View style={{ gap: 10, marginTop: 16 }}>
              <PremiumPerk text="Recettes IA illimitées" colors={colors} />
              <PremiumPerk text="Scan du frigo sans limite" colors={colors} />
              <PremiumPerk text="Mode hors-ligne" colors={colors} />
              <PremiumPerk text="Aucune publicité" colors={colors} />
              <PremiumPerk text="Support prioritaire" colors={colors} />
            </View>

            <View style={styles.planBox}>
              <Pressable
                style={[styles.planOption, { borderColor: colors.primary, backgroundColor: colors.primaryLight }]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.planOptionTitle, { color: colors.ink }]}>Annuel</Text>
                  <Text style={[styles.planOptionSub, { color: colors.slate }]}>39,99 € / an · 2 mois offerts</Text>
                </View>
                <View style={[styles.planSaveBadge, { backgroundColor: colors.accent }]}>
                  <Text style={[styles.planSaveText, { color: colors.white }]}>-33%</Text>
                </View>
              </Pressable>
              <Pressable
                style={[styles.planOption, { borderColor: colors.cloud, backgroundColor: colors.paper }]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.planOptionTitle, { color: colors.ink }]}>Mensuel</Text>
                  <Text style={[styles.planOptionSub, { color: colors.slate }]}>4,99 € / mois · Sans engagement</Text>
                </View>
              </Pressable>
            </View>

            <View style={{ gap: 10, marginTop: 16 }}>
              <Button
                label="S'abonner — bientôt"
                size="lg"
                onPress={() => {
                  Alert.alert('Bientôt disponible', 'Le paiement Stripe sera branché prochainement.');
                }}
                icon={<SparkleIcon size={18} color={colors.white} strokeWidth={2.8} />}
              />
              <Button label="Plus tard" variant="ghost" onPress={() => setPremiumModalVisible(false)} />
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const PremiumPerk: React.FC<{ text: string; colors: ReturnType<typeof useColors> }> = ({ text, colors }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 }}>
    <View style={{
      width: 24, height: 24, borderRadius: 12, backgroundColor: colors.accentLight,
      alignItems: 'center', justifyContent: 'center',
    }}>
      <CheckIcon size={14} color={colors.accentDark} strokeWidth={3} />
    </View>
    <Text style={{ ...typography.body, color: colors.ink, flex: 1 }}>{text}</Text>
  </View>
);

const StatBlock: React.FC<{
  value: string; label: string; icon: React.ReactNode;
  onPress: () => void; colors: ReturnType<typeof useColors>;
}> = ({ value, label, icon, onPress, colors }) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [
      { flex: 1, backgroundColor: colors.white, padding: 14, borderRadius: radius.lg, alignItems: 'flex-start' },
      shadows.sm,
      pressed && { opacity: 0.8 },
    ]}
  >
    <View style={{
      width: 32, height: 32, borderRadius: 10, backgroundColor: colors.paper,
      alignItems: 'center', justifyContent: 'center', marginBottom: 8,
    }}>{icon}</View>
    <Text style={{ fontSize: 22, fontWeight: '900', color: colors.ink, letterSpacing: -0.8 }}>{value}</Text>
    <Text style={{ fontSize: 12, fontWeight: '700', color: colors.slate, marginTop: 2 }}>{label}</Text>
  </Pressable>
);

const RowItem: React.FC<{
  icon: React.ReactNode; title: string; subtitle: string;
  right?: React.ReactNode; chevron?: boolean; onPress?: () => void;
  colors: ReturnType<typeof useColors>;
}> = ({ icon, title, subtitle, right, chevron, onPress, colors }) => (
  <Pressable
    style={({ pressed }) => [
      { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16 },
      pressed && onPress && { backgroundColor: colors.paper },
    ]}
    onPress={onPress}
    disabled={!onPress}
  >
    <View style={{
      width: 40, height: 40, borderRadius: 12, backgroundColor: colors.paper,
      alignItems: 'center', justifyContent: 'center', marginRight: 12,
    }}>{icon}</View>
    <View style={{ flex: 1 }}>
      <Text style={{ ...typography.bodyBold, color: colors.ink }}>{title}</Text>
      <Text style={{ fontSize: 12, color: colors.slate, fontWeight: '600', marginTop: 2 }}>{subtitle}</Text>
    </View>
    {right ?? (chevron ? <ChevronRightIcon size={18} color={colors.mist} strokeWidth={2.6} /> : null)}
  </Pressable>
);

const RowSep: React.FC<{ colors: ReturnType<typeof useColors> }> = ({ colors }) => (
  <View style={{ height: 1, backgroundColor: colors.paper, marginLeft: 68 }} />
);

const Row: React.FC<{ label: string; value: string; colors: ReturnType<typeof useColors> }> = ({ label, value, colors }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10 }}>
    <Text style={{ ...typography.caption, color: colors.slate }}>{label}</Text>
    <Text style={{ ...typography.caption, color: colors.ink, fontWeight: '700' }}>{value}</Text>
  </View>
);

const makeStyles = (colors: ReturnType<typeof useColors>) => StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.snow },
  userCard: {
    marginHorizontal: 20, backgroundColor: colors.white, borderRadius: radius.xxl,
    padding: 24, alignItems: 'center', overflow: 'hidden', marginBottom: 16,
  },
  userBg: {
    position: 'absolute', top: -100, right: -60, width: 220, height: 220,
    borderRadius: 200, backgroundColor: colors.primaryLight,
  },
  userBg2: {
    position: 'absolute', bottom: -80, left: -60, width: 180, height: 180,
    borderRadius: 160, backgroundColor: colors.accentLight,
  },
  avatarBig: {
    width: 82, height: 82, borderRadius: 28, backgroundColor: colors.ink,
    alignItems: 'center', justifyContent: 'center', marginBottom: 14, ...shadows.md,
  },
  avatarBigText: { color: colors.white, fontSize: 34, fontWeight: '900' },
  userName: { ...typography.h2, color: colors.ink },
  userEmail: { ...typography.body, color: colors.slate, marginTop: 2 },
  planRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14, gap: 10, flexWrap: 'wrap', justifyContent: 'center' },
  planBadge: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.charcoal,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, gap: 5,
  },
  planText: { fontSize: 10, fontWeight: '900', color: colors.warning, letterSpacing: 1 },
  planSub: { fontSize: 12, fontWeight: '700', color: colors.slate, marginTop: 8, textAlign: 'center' },
  streakBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill,
  },
  streakText: { fontSize: 11, fontWeight: '900' },
  label: { ...typography.caption, color: colors.graphite, marginBottom: 8 },
  allergyChipsRow: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 16,
  },
  allergyChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill,
  },
  customAllergyRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  customAllergyInput: {
    flex: 1, ...typography.body, color: colors.ink,
    paddingHorizontal: 14, paddingVertical: 12, borderRadius: radius.lg,
  },
  customAllergyBtn: {
    width: 48, height: 48, borderRadius: radius.lg,
    alignItems: 'center', justifyContent: 'center',
  },
  searchResultsWrap: {
    marginTop: 10,
    maxHeight: 240,
    borderRadius: radius.lg,
    backgroundColor: colors.paper,
    paddingHorizontal: 4,
  },
  searchRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 12, paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchRowEmoji: { fontSize: 18 },
  searchRowLabel: { flex: 1, ...typography.bodyBold, fontSize: 14 },
  stepperWrap: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 18, paddingVertical: 12,
  },
  stepperBtn: {
    width: 60, height: 60, borderRadius: radius.lg,
    alignItems: 'center', justifyContent: 'center',
  },
  stepperValue: { alignItems: 'center', minWidth: 100 },
  stepperNumber: { fontSize: 48, fontWeight: '900', letterSpacing: -2 },
  stepperLabel: { fontSize: 13, fontWeight: '700', marginTop: 2 },
  skillOption: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 16, borderRadius: radius.lg, borderWidth: 2,
  },
  timeRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 14, paddingVertical: 14,
    borderRadius: radius.lg, borderWidth: 2,
  },
  timeRowIcon: {
    width: 40, height: 40, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
  },
  tasteGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4,
  },
  tasteChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 9,
    borderRadius: radius.pill, borderWidth: 1.5,
  },
  tasteEmoji: { fontSize: 16 },
  tasteLabel: { fontSize: 13, fontWeight: '700', letterSpacing: -0.1 },
  statsRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 10 },
  sectionTitle: {
    ...typography.tiny, color: colors.slate, textTransform: 'uppercase',
    paddingHorizontal: 20, marginTop: 28, marginBottom: 12,
  },
  group: {
    marginHorizontal: 20, backgroundColor: colors.white,
    borderRadius: radius.xl, overflow: 'hidden', ...shadows.sm,
  },
  version: { textAlign: 'center', fontSize: 12, color: colors.mist, fontWeight: '600', marginTop: 24 },
  // Modals
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: radius.xxl, borderTopRightRadius: radius.xxl,
    padding: 24, paddingBottom: 40,
  },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  sheetTitle: { ...typography.h2, marginBottom: 4 },
  sheetSubtitle: { ...typography.body, marginBottom: 16 },
  dietRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: 16, borderRadius: radius.lg, marginBottom: 4,
  },
  dietLabel: { ...typography.bodyBold },
  infoCard: { borderRadius: radius.lg, paddingHorizontal: 16, paddingVertical: 4 },
  // Shopping
  shoppingAll: { borderRadius: radius.lg, padding: 20, alignItems: 'center', gap: 10, marginBottom: 8 },
  shoppingAllText: { ...typography.bodyBold, textAlign: 'center' },
  shoppingItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1 },
  shoppingDot: { width: 8, height: 8, borderRadius: 4 },
  shoppingText: { ...typography.body },
  // Language
  langRow: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    padding: 16, borderRadius: radius.lg,
  },
  langOption: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    padding: 16, borderRadius: radius.lg,
  },
  langOptionLabel: { ...typography.bodyBold, flex: 1 },
  // Premium
  premiumHero: {
    borderRadius: radius.xl, padding: 24, alignItems: 'center', gap: 6,
  },
  premiumBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, marginBottom: 6,
  },
  premiumBadgeText: { fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  premiumTitle: { ...typography.h2 },
  premiumSub: { fontSize: 13, color: 'rgba(255,255,255,0.7)', fontWeight: '600', textAlign: 'center' },
  planBox: { gap: 10, marginTop: 18 },
  planOption: {
    flexDirection: 'row', alignItems: 'center',
    padding: 16, borderRadius: radius.lg, borderWidth: 2,
  },
  planOptionTitle: { ...typography.bodyBold },
  planOptionSub: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  planSaveBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  planSaveText: { fontSize: 11, fontWeight: '900' },
});
