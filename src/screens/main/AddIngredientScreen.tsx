import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput, Pressable,
  Image, Alert, KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { radius, typography, shadows } from '../../theme';
import { useColors } from '../../theme/useColors';
import Button from '../../components/ui/Button';
import Chip from '../../components/ui/Chip';
import {
  CameraIcon, CloseIcon, CheckIcon, PlusIcon, SparkleIcon,
} from '../../components/icons';
import { useApp, IngredientCategory } from '../../context/AppContext';
import { analyzePhoto } from '../../services/vision';
import ScanReviewScreen, { DetectedItem } from './ScanReviewScreen';
import { useToast } from '../../components/ui/Toast';
import { haptic } from '../../utils/haptics';

const CAT_MAP: Record<string, IngredientCategory> = {
  vegetable: 'légumes', fruit: 'fruits', dairy: 'laitier',
  meat: 'protéines', fish: 'protéines', egg: 'protéines',
  grain: 'féculents', legume: 'féculents',
  spice: 'condiments', oil: 'condiments', condiment: 'condiments', herb: 'condiments',
  nut: 'autre', beverage: 'autre', leftover: 'autre', other: 'autre',
};

const CATEGORIES: { label: string; value: IngredientCategory }[] = [
  { label: 'Légumes', value: 'légumes' }, { label: 'Fruits', value: 'fruits' },
  { label: 'Laitier', value: 'laitier' }, { label: 'Protéines', value: 'protéines' },
  { label: 'Féculents', value: 'féculents' }, { label: 'Condiments', value: 'condiments' },
  { label: 'Autre', value: 'autre' },
];

const EXPIRY_OPTIONS = [
  { label: "Aujourd'hui", days: 0 }, { label: 'Demain', days: 1 },
  { label: '3 jours', days: 3 }, { label: '1 semaine', days: 7 },
  { label: '2 semaines', days: 14 }, { label: '1 mois', days: 30 },
];

type Step = 'idle' | 'preview' | 'scanning' | 'review' | 'manual';

type Props = {
  onClose: () => void;
  autoOpenCamera?: boolean;
};

export default function AddIngredientScreen({ onClose, autoOpenCamera }: Props) {
  const colors = useColors();
  const { addIngredient } = useApp();
  const toast = useToast();
  const [step, setStep] = useState<Step>('idle');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanData, setScanData] = useState<DetectedItem[] | null>(null);

  // Manual form state
  const [name, setName] = useState('');
  const [qty, setQty] = useState('');
  const [category, setCategory] = useState<IngredientCategory>('autre');
  const [expiresIn, setExpiresIn] = useState(7);

  const pickFromCamera = useCallback(async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission requise', "Autorise l'accès à la caméra dans les réglages.");
      return null;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsEditing: false,
    });
    if (!result.canceled && result.assets[0]) return result.assets[0].uri;
    return null;
  }, []);

  const pickFromGallery = useCallback(async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission requise', "Autorise l'accès à la galerie dans les réglages.");
      return null;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsEditing: false,
    });
    if (!result.canceled && result.assets[0]) return result.assets[0].uri;
    return null;
  }, []);

  const handleCameraPress = useCallback(async () => {
    const uri = await pickFromCamera();
    if (uri) { setPhotoUri(uri); setStep('preview'); setScanError(null); }
  }, [pickFromCamera]);

  const handleGalleryPress = useCallback(async () => {
    const uri = await pickFromGallery();
    if (uri) { setPhotoUri(uri); setStep('preview'); setScanError(null); }
  }, [pickFromGallery]);

  const handleAnalyze = useCallback(async () => {
    if (!photoUri) return;
    setStep('scanning');
    setScanError(null);
    try {
      const result = await analyzePhoto(photoUri);
      if (!result.ingredients || result.ingredients.length === 0) {
        throw new Error('Aucun ingrédient détecté.');
      }
      const detected: DetectedItem[] = result.ingredients.map((ing, idx) => ({
        id: `${Date.now()}_${idx}`,
        name: ing.name_fr || ing.name_en,
        qty: ing.quantity || '1',
        category: CAT_MAP[ing.category] ?? 'autre',
        expiresIn: 7,
        selected: true,
        uncertain: ing.uncertain ?? false,
      }));
      setScanData(detected);
      setStep('review');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Erreur inconnue';
      setScanError(msg);
      setStep('preview');
    }
  }, [photoUri]);

  const handleManualSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      haptic('warning');
      toast.warning('Donne un nom à ton ingrédient');
      return;
    }
    haptic('success');
    await addIngredient({
      name: trimmed, qty: qty.trim() || '1',
      category, expiresIn, photoUri: photoUri ?? undefined,
    });
    toast.success(`${trimmed} ajouté au frigo`);
    onClose();
  };

  // Auto-open camera when launched from FAB
  useEffect(() => {
    if (autoOpenCamera) {
      (async () => {
        const uri = await pickFromCamera();
        if (uri) { setPhotoUri(uri); setStep('preview'); }
      })();
    }
  }, []);

  // ── Review screen ──
  if (step === 'review' && photoUri && scanData) {
    return (
      <ScanReviewScreen
        photoUri={photoUri}
        detected={scanData}
        onClose={onClose}
      />
    );
  }

  // ── Loading screen ──
  if (step === 'scanning') {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.snow }}>
        <View style={styles.scanningWrap}>
          <View style={[styles.scanningIcon, { backgroundColor: colors.primaryLight }]}>
            <SparkleIcon size={36} color={colors.primary} strokeWidth={2.6} />
          </View>
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 28 }} />
          <Text style={[styles.scanningTitle, { color: colors.ink }]}>Analyse en cours…</Text>
          <Text style={[styles.scanningSubtitle, { color: colors.slate }]}>
            L'IA détecte tes ingrédients
          </Text>
          {photoUri && (
            <Image source={{ uri: photoUri }} style={styles.scanningPhoto} resizeMode="cover" />
          )}
        </View>
      </SafeAreaView>
    );
  }

  // ── Preview screen (photo taken, waiting for user to confirm analysis) ──
  if ((step === 'preview') && photoUri) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.snow }}>
        <View style={[styles.previewHeader, { backgroundColor: colors.snow }]}>
          <Pressable onPress={() => { setStep('idle'); setPhotoUri(null); setScanError(null); }}
            style={[styles.iconBtn, { backgroundColor: colors.paper }]}>
            <CloseIcon size={22} color={colors.ink} strokeWidth={2.6} />
          </Pressable>
          <Text style={[styles.previewTitle, { color: colors.ink }]}>Photo prise</Text>
          <View style={{ width: 44 }} />
        </View>

        <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
          <Image source={{ uri: photoUri }} style={styles.previewPhoto} resizeMode="cover" />

          {scanError && (
            <View style={[styles.errorBanner, { backgroundColor: colors.dangerLight }]}>
              <Text style={[styles.errorText, { color: colors.danger }]}>
                {scanError}. Réessaie ou ajoute manuellement.
              </Text>
            </View>
          )}

          <Button
            label="Analyser avec l'IA"
            size="lg"
            icon={<SparkleIcon size={20} color={colors.white} strokeWidth={2.8} />}
            onPress={handleAnalyze}
          />
          <Pressable onPress={() => setStep('manual')} style={styles.manualLink}>
            <Text style={[styles.manualLinkText, { color: colors.slate }]}>
              Préférer l'ajout manuel
            </Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ── Manual form ──
  if (step === 'manual') {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.snow }}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <View style={[styles.previewHeader, { backgroundColor: colors.snow }]}>
            <Pressable onPress={() => setStep('idle')} style={[styles.iconBtn, { backgroundColor: colors.paper }]}>
              <CloseIcon size={22} color={colors.ink} strokeWidth={2.6} />
            </Pressable>
            <Text style={[styles.previewTitle, { color: colors.ink }]}>Ajouter</Text>
            <Pressable onPress={handleManualSave} style={[styles.iconBtn, { backgroundColor: colors.primary }]}>
              <CheckIcon size={22} color={colors.white} strokeWidth={3} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={{ padding: 20, gap: 20 }} keyboardShouldPersistTaps="handled">
            {/* Photo picker */}
            {photoUri ? (
              <Pressable onPress={handleCameraPress}>
                <Image source={{ uri: photoUri }} style={styles.photo} />
                <View style={styles.photoOverlay}>
                  <CameraIcon size={24} color={colors.white} strokeWidth={2.4} />
                </View>
              </Pressable>
            ) : (
              <View style={styles.photoButtons}>
                <Pressable onPress={handleCameraPress}
                  style={[styles.photoBtnBox, { backgroundColor: colors.primaryLight }]}>
                  <CameraIcon size={28} color={colors.primary} strokeWidth={2.4} />
                  <Text style={[styles.photoBtnLabel, { color: colors.primary }]}>Photo</Text>
                </Pressable>
                <Pressable onPress={handleGalleryPress}
                  style={[styles.photoBtnBox, { backgroundColor: colors.accentLight }]}>
                  <PlusIcon size={28} color={colors.accent} strokeWidth={2.4} />
                  <Text style={[styles.photoBtnLabel, { color: colors.accentDark }]}>Galerie</Text>
                </Pressable>
              </View>
            )}

            <View>
              <Text style={[styles.label, { color: colors.graphite }]}>Nom de l'ingrédient</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.white, borderColor: colors.paper, color: colors.ink }]}
                placeholder="ex: Tomates cerises"
                placeholderTextColor={colors.mist}
                value={name}
                onChangeText={setName}
                autoFocus
              />
            </View>
            <View>
              <Text style={[styles.label, { color: colors.graphite }]}>Quantité</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.white, borderColor: colors.paper, color: colors.ink }]}
                placeholder="ex: 250 g, 6 pièces, 1 L"
                placeholderTextColor={colors.mist}
                value={qty}
                onChangeText={setQty}
              />
            </View>
            <View>
              <Text style={[styles.label, { color: colors.graphite }]}>Catégorie</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 4 }}>
                {CATEGORIES.map((c) => (
                  <Chip key={c.value} label={c.label} selected={category === c.value}
                    onPress={() => setCategory(c.value)} style={{ marginRight: 8 }} />
                ))}
              </ScrollView>
            </View>
            <View>
              <Text style={[styles.label, { color: colors.graphite }]}>Expire dans</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 4 }}>
                {EXPIRY_OPTIONS.map((e) => (
                  <Chip key={e.days} label={e.label} selected={expiresIn === e.days}
                    onPress={() => setExpiresIn(e.days)} style={{ marginRight: 8 }} />
                ))}
              </ScrollView>
            </View>
            <Button label="Ajouter au frigo" size="lg" onPress={handleManualSave}
              icon={<PlusIcon size={20} color={colors.white} strokeWidth={3} />} />
            <View style={{ height: 40 }} />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // ── Idle: choose scan or manual ──
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.snow }}>
      <View style={[styles.previewHeader, { backgroundColor: colors.snow }]}>
        <Pressable onPress={onClose} style={[styles.iconBtn, { backgroundColor: colors.paper }]}>
          <CloseIcon size={22} color={colors.ink} strokeWidth={2.6} />
        </Pressable>
        <Text style={[styles.previewTitle, { color: colors.ink }]}>Ajouter</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, gap: 20 }}>
        {/* AI scan card */}
        <Pressable style={[styles.scanCard, { backgroundColor: colors.ink }, shadows.md]}
          onPress={handleCameraPress}>
          <View style={[styles.scanIconWrap, { backgroundColor: colors.primary }]}>
            <SparkleIcon size={26} color={colors.white} strokeWidth={2.8} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.scanTitle, { color: colors.white }]}>Scanner le frigo avec IA</Text>
            <Text style={styles.scanSub}>Prends une photo — l'IA détecte tout</Text>
          </View>
          <CameraIcon size={22} color="rgba(255,255,255,0.6)" strokeWidth={2.4} />
        </Pressable>

        <Pressable style={[styles.scanCardSecondary, { backgroundColor: colors.white, borderColor: colors.cloud }]}
          onPress={handleGalleryPress}>
          <View style={[styles.scanIconWrap, { backgroundColor: colors.accentLight }]}>
            <PlusIcon size={22} color={colors.accent} strokeWidth={2.8} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.scanTitle, { color: colors.ink }]}>Depuis la galerie</Text>
            <Text style={[styles.scanSub, { color: colors.slate }]}>Sélectionne une photo existante</Text>
          </View>
        </Pressable>

        <View style={styles.dividerRow}>
          <View style={[styles.divider, { backgroundColor: colors.cloud }]} />
          <Text style={[styles.dividerText, { color: colors.mist }]}>ou</Text>
          <View style={[styles.divider, { backgroundColor: colors.cloud }]} />
        </View>

        <Pressable
          style={[styles.manualCard, { backgroundColor: colors.paper, borderColor: colors.primaryLight }]}
          onPress={() => setStep('manual')}
        >
          <View style={[styles.scanIconWrap, { backgroundColor: colors.primaryLight }]}>
            <PlusIcon size={22} color={colors.primary} strokeWidth={2.8} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.scanTitle, { color: colors.ink }]}>Ajouter manuellement</Text>
            <Text style={[styles.scanSub, { color: colors.slate }]}>Saisir le nom, la quantité…</Text>
          </View>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  iconBtn: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  previewHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 12,
  },
  previewTitle: { ...typography.h3 },
  previewPhoto: { width: '100%', height: 260, borderRadius: radius.xl },
  errorBanner: { padding: 14, borderRadius: radius.lg },
  errorText: { ...typography.caption },
  manualLink: { alignItems: 'center', paddingVertical: 8 },
  manualLinkText: { ...typography.caption, fontWeight: '700' },
  // Scanning
  scanningWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  scanningIcon: { width: 88, height: 88, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  scanningTitle: { ...typography.h2, marginTop: 16 },
  scanningSubtitle: { ...typography.body, textAlign: 'center', marginTop: 6 },
  scanningPhoto: { width: '100%', height: 180, borderRadius: radius.xl, marginTop: 28, opacity: 0.55 },
  // Cards
  scanCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    borderRadius: radius.xl, padding: 18,
  },
  scanCardSecondary: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    borderRadius: radius.xl, padding: 18, borderWidth: 1.5,
  },
  manualCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    borderRadius: radius.xl, padding: 18,
    borderWidth: 2, borderStyle: 'dashed',
  },
  scanIconWrap: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  scanTitle: { ...typography.bodyBold },
  scanSub: { fontSize: 12, color: 'rgba(255,255,255,0.6)', fontWeight: '600', marginTop: 2 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  divider: { flex: 1, height: 1 },
  dividerText: { ...typography.caption },
  // Manual form
  photo: { width: '100%', height: 200, borderRadius: radius.xl },
  photoOverlay: {
    position: 'absolute', bottom: 12, right: 12, width: 44, height: 44, borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center',
  },
  photoButtons: { flexDirection: 'row', gap: 12 },
  photoBtnBox: { flex: 1, height: 120, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center', gap: 8 },
  photoBtnLabel: { ...typography.caption, fontWeight: '800' },
  label: { ...typography.caption, marginBottom: 8 },
  input: {
    borderRadius: radius.lg, paddingHorizontal: 16, paddingVertical: 14,
    ...typography.body, borderWidth: 2, ...shadows.sm,
  },
});
