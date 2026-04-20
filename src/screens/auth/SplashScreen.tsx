import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, StatusBar,
  Dimensions, SafeAreaView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Mascot from '../../components/mascot/Mascot';
import { Colors } from '../../styles/colors';
import { Typography } from '../../styles/typography';
import { Spacing, BorderRadius } from '../../styles/spacing';
import { useMascot } from '../../context/MascotContext';
import { useAuth } from '../../context/AuthContext';

const { width } = Dimensions.get('window');

type Props = {
  navigation: NativeStackNavigationProp<Record<string, object | undefined>>;
};

export default function SplashScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { setState } = useMascot();
  const { setGuestMode } = useAuth();

  React.useEffect(() => {
    setState('idle', t('mascot.firstLaunch'));
  }, [setState, t]);

  return (
    <LinearGradient
      colors={[Colors.primary, Colors.primaryDark]}
      style={styles.gradient}
    >
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.safe}>
        <View style={styles.content}>
          {/* Mascot */}
          <View style={styles.mascotContainer}>
            <Mascot size="large" showBubble />
          </View>

          {/* App name */}
          <Text style={styles.appName}>{t('app.name')}</Text>
          <Text style={styles.tagline}>{t('app.tagline')}</Text>

          {/* Actions */}
          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => navigation.navigate('Login')}
              activeOpacity={0.9}
            >
              <Text style={styles.primaryBtnText}>{t('auth.login')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.outlineBtn}
              onPress={() => navigation.navigate('SignUp')}
              activeOpacity={0.9}
            >
              <Text style={styles.outlineBtnText}>{t('auth.signup')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.ghostBtn}
              onPress={() => setGuestMode(true)}
              activeOpacity={0.7}
            >
              <Text style={styles.ghostBtnText}>{t('auth.continueWithout')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  safe: { flex: 1 },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    gap: Spacing.lg,
  },
  mascotContainer: {
    marginBottom: Spacing.sm,
  },
  appName: {
    ...Typography.h1,
    color: Colors.white,
    fontSize: 48,
    letterSpacing: -1,
  },
  tagline: {
    ...Typography.body,
    color: '#93C5FD',
    marginTop: -Spacing.md,
    marginBottom: Spacing.lg,
  },
  actions: {
    width: width * 0.85,
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  primaryBtn: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.base,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 5,
  },
  primaryBtnText: {
    ...Typography.h4,
    color: Colors.primary,
    fontSize: 16,
  },
  outlineBtn: {
    borderWidth: 2,
    borderColor: Colors.white,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.base,
    alignItems: 'center',
  },
  outlineBtnText: {
    ...Typography.h4,
    color: Colors.white,
    fontSize: 16,
  },
  ghostBtn: {
    paddingVertical: Spacing.sm,
    alignItems: 'center',
    marginTop: Spacing.xs,
  },
  ghostBtnText: {
    ...Typography.body,
    color: Colors.white,
    opacity: 0.75,
    textDecorationLine: 'underline',
  },
});
