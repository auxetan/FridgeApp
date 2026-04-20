import React, { useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Dimensions, Image, ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions, FlashMode } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Mascot from '../../components/mascot/Mascot';
import { Colors } from '../../styles/colors';
import { Typography } from '../../styles/typography';
import { Spacing, BorderRadius } from '../../styles/spacing';
import { analyzePhoto, visionResultToDisplayNames } from '../../services/vision';
import { useMascot } from '../../context/MascotContext';
import { useToast } from '../../context/ToastContext';
import { useTranslation as useI18n } from 'react-i18next';

const { width, height } = Dimensions.get('window');

type Props = {
  navigation: NativeStackNavigationProp<Record<string, object | undefined>>;
};

type Phase = 'camera' | 'preview' | 'analyzing' | 'results';

export default function CameraScreen({ navigation }: Props) {
  const { t, i18n } = useTranslation();
  const { setState } = useMascot();
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();
  const cameraRef = useRef<CameraView>(null);

  const [permission, requestPermission] = useCameraPermissions();
  const [flash, setFlash] = useState<FlashMode>('off');
  const [phase, setPhase] = useState<Phase>('camera');
  const [capturedUri, setCapturedUri] = useState<string>('');
  const [detectedIngredients, setDetectedIngredients] = useState<string[]>([]);

  const takePicture = async () => {
    const photo = await cameraRef.current?.takePictureAsync({ quality: 0.7 });
    if (photo?.uri) {
      setCapturedUri(photo.uri);
      setPhase('preview');
    }
  };

  const pickFromGallery = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]) {
      setCapturedUri(result.assets[0].uri);
      setPhase('preview');
    }
  };

  const analyzeImage = async () => {
    setPhase('analyzing');
    setState('loading', t('camera.analyzing'));
    try {
      const result = await analyzePhoto(capturedUri);
      const lang = i18n.language as 'fr' | 'en';
      const names = visionResultToDisplayNames(result, lang);

      if (names.length === 0) {
        setState('sad', t('errors.noIngredients'), 2500);
        showToast(t('errors.noIngredients'), 'error');
        setPhase('preview');
        return;
      }

      setDetectedIngredients(names);
      setState('happy', t('ingredients.detected', { count: names.length }), 3000);
      setPhase('results');
    } catch {
      setState('sad', t('errors.generic'), 2000);
      showToast(t('camera.permissionDenied'), 'error');
      setPhase('preview');
    }
  };

  const handleContinue = () => {
    (navigation as any).navigate('ModeSelection', { ingredients: detectedIngredients });
  };

  if (!permission?.granted) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.permissionContent}>
          <Mascot size="medium" overrideState="curious" />
          <Text style={styles.permissionText}>{t('camera.permissionRequest')}</Text>
          <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission}>
            <Text style={styles.permissionBtnText}>Autoriser</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (phase === 'results') {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.resultsContainer}>
          {/* Preview thumbnail */}
          <Image source={{ uri: capturedUri }} style={styles.thumbnail} />

          <View style={styles.resultsContent}>
            <Mascot size="small" showBubble />
            <Text style={styles.resultsTitle}>
              {t('ingredients.detected', { count: detectedIngredients.length })}
            </Text>

            <View style={styles.chipsWrap}>
              {detectedIngredients.map((ing, idx) => (
                <View key={idx} style={styles.resultChip}>
                  <Text style={styles.resultChipText}>✅ {ing}</Text>
                  <TouchableOpacity onPress={() =>
                    setDetectedIngredients(prev => prev.filter((_, i) => i !== idx))
                  }>
                    <Ionicons name="close" size={14} color={Colors.textSecondary} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>

            <TouchableOpacity style={styles.addBtn} onPress={() => {}}>
              <Ionicons name="add-circle-outline" size={18} color={Colors.primary} />
              <Text style={styles.addBtnText}>{t('ingredients.addForgotten')}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.continueBtn} onPress={handleContinue}>
              <Text style={styles.continueBtnText}>{t('ingredients.continue')}</Text>
              <Ionicons name="arrow-forward" size={20} color={Colors.white} />
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (phase === 'preview' || phase === 'analyzing') {
    return (
      <View style={styles.previewContainer}>
        <Image source={{ uri: capturedUri }} style={StyleSheet.absoluteFillObject} />
        {phase === 'analyzing' ? (
          <View style={styles.analyzingOverlay}>
            <Mascot size="medium" overrideState="loading" />
            <Text style={styles.analyzingText}>{t('camera.analyzing')}</Text>
            <ActivityIndicator size="large" color={Colors.white} style={{ marginTop: Spacing.md }} />
          </View>
        ) : (
          <View style={[styles.previewControls, { paddingBottom: insets.bottom + Spacing.base }]}>
            <TouchableOpacity style={styles.retakeBtn} onPress={() => setPhase('camera')}>
              <Text style={styles.retakeBtnText}>{t('camera.retake')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.analyzeBtn} onPress={analyzeImage}>
              <Text style={styles.analyzeBtnText}>{t('camera.analyze')}</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  }

  // Camera phase
  return (
    <View style={styles.cameraContainer}>
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFillObject} flash={flash}>
        {/* Overlay guide */}
        <View style={styles.overlay}>
          <Text style={styles.guideText}>{t('camera.openFridge')}</Text>
          <View style={styles.frameGuide}>
            <Text style={styles.frameText}>{t('camera.frameGuide')}</Text>
          </View>
        </View>

        {/* Controls */}
        <View style={[styles.controls, { paddingBottom: insets.bottom + Spacing.base }]}>
          <TouchableOpacity style={styles.controlBtn} onPress={pickFromGallery}>
            <Ionicons name="images-outline" size={26} color={Colors.white} />
            <Text style={styles.controlLabel}>{t('camera.gallery')}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.shutterBtn} onPress={takePicture}>
            <View style={styles.shutterInner} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.controlBtn}
            onPress={() => setFlash(f => f === 'off' ? 'on' : 'off')}
          >
            <Ionicons
              name={flash === 'off' ? 'flash-off-outline' : 'flash-outline'}
              size={26}
              color={Colors.white}
            />
            <Text style={styles.controlLabel}>{t('camera.flash')}</Text>
          </TouchableOpacity>
        </View>
      </CameraView>

      {/* Back button */}
      <TouchableOpacity
        style={[styles.backBtn, { top: insets.top + Spacing.sm }]}
        onPress={() => navigation.goBack()}
      >
        <Ionicons name="close" size={26} color={Colors.white} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.textPrimary },
  cameraContainer: { flex: 1, backgroundColor: '#000' },
  previewContainer: { flex: 1, backgroundColor: '#000' },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
    padding: Spacing.xl,
    paddingTop: Spacing['4xl'],
  },
  guideText: {
    ...Typography.bodyMedium,
    color: Colors.white,
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    alignSelf: 'center',
  },
  frameGuide: {
    width: width * 0.8,
    height: height * 0.4,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.7)',
    borderStyle: 'dashed',
    borderRadius: BorderRadius.xl,
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
  },
  frameText: { ...Typography.caption, color: 'rgba(255,255,255,0.7)', textAlign: 'center' },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    padding: Spacing.xl,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  controlBtn: { alignItems: 'center', gap: Spacing.xs },
  controlLabel: { ...Typography.caption, color: Colors.white },
  shutterBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shutterInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: Colors.white,
  },
  backBtn: {
    position: 'absolute',
    left: Spacing.base,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewControls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: Spacing.lg,
    padding: Spacing.xl,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'space-around',
  },
  retakeBtn: {
    flex: 1,
    borderWidth: 2,
    borderColor: Colors.white,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.md,
    alignItems: 'center',
  },
  retakeBtnText: { ...Typography.bodyMedium, color: Colors.white },
  analyzeBtn: {
    flex: 2,
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.md,
    alignItems: 'center',
  },
  analyzeBtnText: { ...Typography.bodyMedium, color: Colors.white, fontWeight: '700' },
  analyzingOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.md,
  },
  analyzingText: { ...Typography.h4, color: Colors.white },
  permissionContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.lg,
    padding: Spacing.xl,
  },
  permissionText: { ...Typography.body, color: Colors.textSecondary, textAlign: 'center' },
  permissionBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
  },
  permissionBtnText: { ...Typography.bodyMedium, color: Colors.white },
  // Results styles
  resultsContainer: { flex: 1, backgroundColor: Colors.white },
  thumbnail: { width: '100%', height: height * 0.25, resizeMode: 'cover' },
  resultsContent: {
    flex: 1,
    padding: Spacing.base,
    gap: Spacing.md,
  },
  resultsTitle: { ...Typography.h3, color: Colors.textPrimary, textAlign: 'center' },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    flex: 1,
  },
  resultChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.greenLight,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.green,
  },
  resultChipText: { ...Typography.captionMedium, color: Colors.green },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    alignSelf: 'center',
    padding: Spacing.sm,
  },
  addBtnText: { ...Typography.captionMedium, color: Colors.primary },
  continueBtn: {
    flexDirection: 'row',
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.base,
    paddingHorizontal: Spacing.xl,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.sm,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  continueBtnText: { ...Typography.h4, color: Colors.white, fontSize: 16 },
});
