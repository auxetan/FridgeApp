import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Switch, TouchableOpacity, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import Header from '../../components/common/Header';
import Mascot from '../../components/mascot/Mascot';
import Button from '../../components/common/Button';
import Badge from '../../components/ui/Badge';
import { Colors } from '../../styles/colors';
import { Typography } from '../../styles/typography';
import { Spacing, BorderRadius } from '../../styles/spacing';
import { signOut } from '../../services/auth';
import { useAuth } from '../../context/AuthContext';
import { useMascot } from '../../context/MascotContext';
import { useToast } from '../../context/ToastContext';
import { APP_VERSION } from '../../config/constants';
import i18n from '../../i18n/config';

const DIET_OPTIONS = ['omnivore', 'vegetarian', 'vegan', 'gluten_free', 'dairy_free', 'halal', 'kosher'];
const CUISINE_OPTIONS = ['french', 'italian', 'japanese', 'mexican', 'indian', 'thai', 'lebanese', 'american'];
const SKILL_OPTIONS = ['beginner', 'intermediate', 'advanced'] as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={sStyles.section}>
      <Text style={sStyles.sectionTitle}>{title}</Text>
      <View style={sStyles.sectionCard}>{children}</View>
    </View>
  );
}

function Row({
  icon, label, value, onPress, rightEl, danger,
}: {
  icon: string; label: string; value?: string;
  onPress?: () => void; rightEl?: React.ReactNode; danger?: boolean;
}) {
  return (
    <TouchableOpacity style={sStyles.row} onPress={onPress} disabled={!onPress} activeOpacity={0.7}>
      <View style={sStyles.rowLeft}>
        <Ionicons name={icon as never} size={20} color={danger ? Colors.red : Colors.textSecondary} />
        <Text style={[sStyles.rowLabel, danger && { color: Colors.red }]}>{label}</Text>
      </View>
      <View style={sStyles.rowRight}>
        {value ? <Text style={sStyles.rowValue}>{value}</Text> : null}
        {rightEl}
        {onPress && !rightEl && <Ionicons name="chevron-forward" size={16} color={Colors.textTertiary} />}
      </View>
    </TouchableOpacity>
  );
}

const sStyles = StyleSheet.create({
  section: { gap: Spacing.sm },
  sectionTitle: { ...Typography.captionMedium, color: Colors.textSecondary, paddingLeft: Spacing.xs, fontWeight: '700', textTransform: 'uppercase', fontSize: 11 },
  sectionCard: { backgroundColor: Colors.white, borderRadius: BorderRadius.xl, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.base, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  rowLabel: { ...Typography.body, color: Colors.textPrimary },
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  rowValue: { ...Typography.caption, color: Colors.textSecondary },
});

export default function SettingsScreen() {
  const { t, i18n: i18nHook } = useTranslation();
  const { profile, refreshProfile, guestMode, setGuestMode } = useAuth();
  const { setState } = useMascot();
  const { showToast } = useToast();

  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const currentLang = i18nHook.language as 'fr' | 'en';

  const handleToggleLang = async () => {
    const newLang = currentLang === 'fr' ? 'en' : 'fr';
    await i18n.changeLanguage(newLang);
    showToast(`🌐 ${newLang === 'fr' ? 'Français' : 'English'}`, 'info');
  };

  if (guestMode && !profile) {
    return (
      <SafeAreaView style={styles.safe} edges={['bottom']}>
        <Header title={t('settings.title')} />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32, gap: 24 }}>
          <Mascot size="large" showBubble />
          <Button
            title={t('auth.signup')}
            onPress={() => setGuestMode(false)}
            fullWidth
            size="lg"
          />
          <TouchableOpacity onPress={handleToggleLang}>
            <Text style={{ color: Colors.primary }}>
              {currentLang === 'fr' ? '🇫🇷 Français' : '🇬🇧 English'}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const handleLogout = () => {
    Alert.alert(
      t('settings.logout'),
      '',
      [
        { text: t('settings.cancel'), style: 'cancel' },
        {
          text: t('settings.logout'),
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut();
              setState('idle');
            } catch {
              showToast(t('errors.generic'), 'error');
            }
          },
        },
      ]
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      t('settings.deleteAccount'),
      t('settings.deleteConfirm'),
      [
        { text: t('settings.cancel'), style: 'cancel' },
        { text: t('settings.confirm'), style: 'destructive', onPress: () => {} },
      ]
    );
  };

  const toggleLanguage = handleToggleLang;

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Header title={t('settings.title')} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile summary */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(profile?.username ?? 'U')[0].toUpperCase()}
            </Text>
          </View>
          <View>
            <Text style={styles.profileName}>{profile?.username ?? '—'}</Text>
            <Text style={styles.profileEmail}>{profile?.email ?? '—'}</Text>
            {profile?.is_premium && <Badge label="✨ Premium" color="purple" style={{ marginTop: 4 }} />}
          </View>
        </View>

        {/* Account */}
        <Section title={t('settings.account')}>
          <Row icon="person-outline" label={t('settings.editProfile')} onPress={() => {}} />
          <Row icon="shield-checkmark-outline" label={t('settings.security')} onPress={() => {}} />
        </Section>

        {/* Préférences alimentaires */}
        <Section title={t('settings.foodPreferences')}>
          <Row
            icon="leaf-outline"
            label={t('settings.diet')}
            value={(profile?.dietary_preferences ?? []).map(d => t(`diet.${d}`)).join(', ') || '—'}
            onPress={() => {}}
          />
          <Row
            icon="warning-outline"
            label={t('settings.allergies')}
            value={profile?.allergies?.join(', ') || '—'}
            onPress={() => {}}
          />
          <Row
            icon="globe-outline"
            label={t('settings.cuisines')}
            value={(profile?.preferred_cuisines ?? []).map(c => t(`cuisine.${c}`)).join(', ') || '—'}
            onPress={() => {}}
          />
          <Row
            icon="school-outline"
            label={t('settings.skillLevel')}
            value={t(`skill.${profile?.skill_level ?? 'intermediate'}`)}
            onPress={() => {}}
          />
        </Section>

        {/* App settings */}
        <Section title={t('settings.appSection')}>
          <Row
            icon="language-outline"
            label={t('settings.language')}
            value={currentLang === 'fr' ? '🇫🇷 Français' : '🇬🇧 English'}
            onPress={toggleLanguage}
          />
          <Row
            icon="notifications-outline"
            label={t('settings.notifications')}
            rightEl={
              <Switch
                value={notificationsEnabled}
                onValueChange={setNotificationsEnabled}
                trackColor={{ false: Colors.border, true: Colors.primary }}
                thumbColor={Colors.white}
              />
            }
          />
          <Row
            icon="moon-outline"
            label={t('settings.darkMode')}
            value={t('settings.darkModeSoon')}
          />
        </Section>

        {/* Subscription */}
        <Section title={t('settings.subscription')}>
          {profile?.is_premium ? (
            <Row icon="star-outline" label={t('settings.premiumPlan')} onPress={() => {}} />
          ) : (
            <TouchableOpacity style={styles.premiumBtn} onPress={() => {}}>
              <Text style={styles.premiumBtnText}>⭐ {t('settings.goPremium')}</Text>
              <Text style={styles.premiumPrice}>{t('premium.price')}</Text>
            </TouchableOpacity>
          )}
        </Section>

        {/* Data */}
        <Section title={t('settings.dataSection')}>
          <Row icon="download-outline" label={t('settings.exportData')} onPress={() => {}} />
          <Row icon="trash-outline" label={t('settings.deleteAccount')} onPress={handleDeleteAccount} danger />
        </Section>

        {/* Logout */}
        <Button
          title={t('settings.logout')}
          onPress={handleLogout}
          variant="danger"
          fullWidth
          style={styles.logoutBtn}
        />

        {/* Mascot + version */}
        <View style={styles.footer}>
          <Mascot size="small" overrideState="idle" showBubble={false} />
          <Text style={styles.version}>{t('settings.version', { version: APP_VERSION })}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: {
    padding: Spacing.base,
    gap: Spacing.xl,
    paddingBottom: Spacing['4xl'],
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xl,
    padding: Spacing.base,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { ...Typography.h3, color: Colors.white },
  profileName: { ...Typography.h4, color: Colors.textPrimary },
  profileEmail: { ...Typography.caption, color: Colors.textSecondary },
  premiumBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.base,
    backgroundColor: Colors.yellowLight,
    borderRadius: BorderRadius.xl,
    borderWidth: 1.5,
    borderColor: Colors.yellow,
  },
  premiumBtnText: { ...Typography.bodyMedium, color: '#92400E', fontWeight: '700' },
  premiumPrice: { ...Typography.captionMedium, color: '#92400E' },
  logoutBtn: { marginTop: Spacing.sm },
  footer: {
    alignItems: 'center',
    gap: Spacing.sm,
    paddingBottom: Spacing.lg,
  },
  version: { ...Typography.caption, color: Colors.textTertiary },
});
