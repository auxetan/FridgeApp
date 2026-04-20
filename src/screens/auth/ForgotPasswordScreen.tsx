import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Button from '../../components/common/Button';
import TextInput from '../../components/common/TextInput';
import Header from '../../components/common/Header';
import Mascot from '../../components/mascot/Mascot';
import { Colors } from '../../styles/colors';
import { Typography } from '../../styles/typography';
import { Spacing } from '../../styles/spacing';
import { resetPassword } from '../../services/auth';
import { useToast } from '../../context/ToastContext';
import { useMascot } from '../../context/MascotContext';

type Props = {
  navigation: NativeStackNavigationProp<Record<string, object | undefined>>;
};

export default function ForgotPasswordScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { setState } = useMascot();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleReset = async () => {
    if (!email.includes('@')) return;
    setLoading(true);
    try {
      await resetPassword(email.trim().toLowerCase());
      setSent(true);
      setState('happy', t('auth.resetSent'), 3000);
      showToast(t('auth.resetSent'), 'success');
    } catch {
      setState('sad', undefined, 1500);
      showToast(t('errors.generic'), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Header title={t('auth.resetPassword')} onBack={() => navigation.goBack()} />
      <View style={styles.content}>
        <Mascot size="medium" showBubble />
        <Text style={styles.title}>{t('auth.resetPassword')}</Text>
        <Text style={styles.desc}>{t('auth.resetDesc')}</Text>
        {!sent ? (
          <>
            <TextInput
              placeholder={t('auth.emailPlaceholder')}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              leftIcon="mail-outline"
            />
            <Button
              title={t('auth.resetPassword')}
              onPress={handleReset}
              loading={loading}
              fullWidth
              size="lg"
            />
          </>
        ) : (
          <View style={styles.successBox}>
            <Text style={styles.successText}>✉️ {t('auth.resetSent')}</Text>
            <Button
              title={t('auth.login')}
              onPress={() => navigation.navigate('Login')}
              fullWidth
              style={{ marginTop: Spacing.md }}
            />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.white },
  content: {
    flex: 1,
    padding: Spacing.xl,
    gap: Spacing.lg,
    alignItems: 'center',
  },
  title: { ...Typography.h3, color: Colors.textPrimary, textAlign: 'center' },
  desc: { ...Typography.body, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22 },
  successBox: { width: '100%', alignItems: 'center' },
  successText: { ...Typography.bodyMedium, color: Colors.green, textAlign: 'center' },
});
