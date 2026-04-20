import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Mascot from '../../components/mascot/Mascot';
import Header from '../../components/common/Header';
import { Colors } from '../../styles/colors';
import { Typography } from '../../styles/typography';
import { Spacing, BorderRadius } from '../../styles/spacing';
import { useMascot } from '../../context/MascotContext';

const { width } = Dimensions.get('window');

type Props = {
  navigation: NativeStackNavigationProp<Record<string, object | undefined>>;
};

export default function AddIngredientsScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { setState } = useMascot();

  React.useEffect(() => {
    setState('curious', t('ingredients.howTo'));
  }, [setState, t]);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Header title={t('ingredients.title')} onBack={() => navigation.goBack()} />

      <View style={styles.content}>
        <View style={styles.mascotSection}>
          <Mascot size="medium" showBubble />
        </View>

        <Text style={styles.subtitle}>{t('ingredients.howTo')}</Text>

        <View style={styles.cards}>
          {/* Photo card */}
          <TouchableOpacity
            style={[styles.card, styles.cardPhoto]}
            onPress={() => {
              setState('loading', t('camera.analyzing'));
              navigation.navigate('Camera' as never);
            }}
            activeOpacity={0.85}
          >
            <Text style={styles.cardEmoji}>📷</Text>
            <Text style={styles.cardTitle}>{t('ingredients.photo')}</Text>
            <Text style={styles.cardSubtitle}>{t('ingredients.photoSubtitle')}</Text>
          </TouchableOpacity>

          {/* Manual card */}
          <TouchableOpacity
            style={[styles.card, styles.cardManual]}
            onPress={() => {
              setState('curious');
              navigation.navigate('ManualInput' as never);
            }}
            activeOpacity={0.85}
          >
            <Text style={styles.cardEmoji}>✍️</Text>
            <Text style={styles.cardTitle}>{t('ingredients.manual')}</Text>
            <Text style={styles.cardSubtitle}>{t('ingredients.manualSubtitle')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.white },
  content: {
    flex: 1,
    padding: Spacing.xl,
    gap: Spacing.xl,
  },
  mascotSection: { alignItems: 'center' },
  subtitle: {
    ...Typography.h3,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  cards: { gap: Spacing.lg },
  card: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    gap: Spacing.sm,
    alignItems: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  cardPhoto: { backgroundColor: '#DBEAFE' },
  cardManual: { backgroundColor: '#DCFCE7' },
  cardEmoji: { fontSize: 40 },
  cardTitle: {
    ...Typography.h3,
    color: Colors.textPrimary,
  },
  cardSubtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
});
